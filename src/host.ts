import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import z from '@deepseek-ai/schemastery'
import { z as zod } from 'zod'
import {
  CLASSIFIER_SYSTEM_PROMPT,
  classifierUserMessage,
  composeCarryPack,
  estimateTokens,
  excludedMessageIds,
  extractCompletedTurns,
  groupDirectory,
  parseClassification,
  shortHash,
  type CarryMode,
  type CarryRecord,
  type ClassificationResult,
  type GroupRecord,
  type LineageRecord,
  type SessionEventLike,
  type SessionLink,
  type SourceTurn,
} from './core.ts'

export const name = 'topic-ledger'
export const inject = [
  'storageDomain',
  'webServer',
  'sessions',
  'agents',
  'sessionQuery',
  'workspaceRegistry',
  'sessionController',
]

export const Config = z.object({
  classificationProvider: z.string().description('Optional provider for a dedicated indexing model. Leave empty to use the current session model.').default(''),
  classificationModel: z.string().description('Optional model for indexing. Set it together with classificationProvider.').default(''),
  maxBatchTokens: z.number().min(1000).max(200000).default(12000).description('Approximate input budget for one indexing request.'),
  classificationMaxTokens: z.number().min(256).max(30000).default(4096).description('Maximum output tokens requested from the indexing model.'),
})

const groupSchema = zod.object({
  id: zod.string(),
  number: zod.number().int().positive(),
  title: zod.string(),
  hidden: zod.boolean(),
  createdAt: zod.number(),
})
const turnSchema = zod.object({
  id: zod.string(),
  sessionId: zod.string(),
  startSeq: zod.number().int().nonnegative(),
  endSeq: zod.number().int().nonnegative(),
  fingerprint: zod.string(),
  groupId: zod.string(),
  gist: zod.string(),
  createdAt: zod.number(),
})
const carrySchema = zod.object({
  id: zod.string(),
  sourceSessionId: zod.string(),
  targetSessionId: zod.string(),
  mode: zod.enum(['summary', 'original']),
  groups: zod.array(zod.object({ id: zod.string(), number: zod.number(), title: zod.string() })),
  packHash: zod.string(),
  targetSeq: zod.number().nullable(),
  createdAt: zod.number(),
})
const lineageSchema = zod.object({
  schemaVersion: zod.literal(1),
  id: zod.string(),
  revision: zod.number().int().nonnegative(),
  nextNumber: zod.number().int().positive(),
  groups: zod.array(groupSchema),
  turns: zod.array(turnSchema),
  carries: zod.array(carrySchema),
  bulkHiddenGroupIds: zod.array(zod.string()).optional(),
  createdAt: zod.number(),
  updatedAt: zod.number(),
})
const linkSchema = zod.object({
  sessionId: zod.string(),
  lineageId: zod.string(),
  kind: zod.enum(['origin', 'carry']),
  generatedSeqs: zod.array(zod.number().int().nonnegative()),
  createdAt: zod.number(),
})

// The storage facility takes a plain DomainSpec. Declaring it here avoids
// depending on DSH internals beyond the public storageDomain service.
const domainSpec = {
  name: 'topic_ledger',
  version: 1,
  tables: {
    lineages: { valueSchema: lineageSchema },
    links: { valueSchema: linkSchema },
  },
} as any

type Ctx = any
type LlmSelection = { provider: string; model: string; reasoningEffort?: string }

interface PendingPreview {
  id: string
  lineageId: string
  sourceSessionId: string
  revision: number
  mode: CarryMode
  pack: string
  packHash: string
  included: { id: string; number: number; title: string }[]
  hiddenCount: number
  pendingCount: number
  createdAt: number
}

interface Job {
  id: string
  lineageId: string
  sessionId: string
  phase: 'classifying' | 'completed' | 'cancelled' | 'error'
  done: number
  total: number
  error: string | null
  skipped: number
  controller: AbortController
}

interface RuntimeConfig {
  classificationProvider: string
  classificationModel: string
  maxBatchTokens: number
  maxCarryTokens: number
  classificationMaxTokens: number
}

export async function apply(ctx: Ctx, rawConfig: Partial<RuntimeConfig> = {}) {
  if (!ctx.storageDomain || !ctx.webServer) return
  const config: RuntimeConfig = {
    classificationProvider: rawConfig.classificationProvider ?? '',
    classificationModel: rawConfig.classificationModel ?? '',
    maxBatchTokens: rawConfig.maxBatchTokens ?? 12000,
    maxCarryTokens: rawConfig.maxCarryTokens ?? 12000,
    classificationMaxTokens: rawConfig.classificationMaxTokens ?? 4096,
  }
  const domain = await ctx.storageDomain.open(domainSpec)
  ctx.effect(() => () => domain.close())

  const lineages = domain.table('lineages')
  const links = domain.table('links')
  const jobs = new Map<string, Job>()
  const lastJobs = new Map<string, Job>()
  const previews = new Map<string, PendingPreview>()
  const creatingLinks = new Map<string, Promise<SessionLink>>()
  const rewrittenRequests = new WeakSet<object>()

  const lineageLocks = new Map<string, Promise<void>>()
  async function serialized<T>(lineageId: string, task: () => Promise<T> | T): Promise<T> {
    const prior = lineageLocks.get(lineageId) ?? Promise.resolve()
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    lineageLocks.set(lineageId, prior.then(() => gate))
    await prior
    try {
      return await task()
    } finally {
      release()
      if (lineageLocks.get(lineageId) === gate) lineageLocks.delete(lineageId)
    }
  }

  function now() { return Date.now() }
  function getLineage(id: string): LineageRecord | undefined {
    return lineages.get(id) as LineageRecord | undefined
  }
  function getLink(sessionId: string): SessionLink | undefined {
    return links.get(sessionId) as SessionLink | undefined
  }
  function saveLineage(lineage: LineageRecord) {
    lineage.revision += 1
    lineage.updatedAt = now()
    return lineages.put(lineage.id, lineage)
  }
  function ensureLink(sessionId: string): Promise<SessionLink> {
    let link = getLink(sessionId)
    if (link) return Promise.resolve(link)
    const pending = creatingLinks.get(sessionId)
    if (pending) return pending
    const creation = (async () => {
      if (!ctx.sessions.get(sessionId)) throw new Error('This conversation is not open. Open it before organizing.')
      const timestamp = now()
      const lineage: LineageRecord = {
        schemaVersion: 1,
        id: `lineage-${randomUUID()}`,
        revision: 1,
        nextNumber: 1,
        groups: [],
        turns: [],
        carries: [],
        bulkHiddenGroupIds: [],
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      await lineages.put(lineage.id, lineage)
      const created: SessionLink = { sessionId, lineageId: lineage.id, kind: 'origin', generatedSeqs: [], createdAt: timestamp }
      await links.put(sessionId, created)
      return created
    })()
    creatingLinks.set(sessionId, creation)
    void creation.finally(() => {
      if (creatingLinks.get(sessionId) === creation) creatingLinks.delete(sessionId)
    }).catch(() => {})
    return creation
  }
  function jobActive(lineageId: string): Job | undefined {
    for (const job of jobs.values()) {
      if (job.lineageId === lineageId && (job.phase === 'classifying')) return job
    }
    return undefined
  }
  function assertNoJob(lineageId: string) {
    if (jobActive(lineageId)) throw new Error('An indexing job is running for this conversation group. Wait or cancel it first.')
  }
  function activeBulkIds(lineage: LineageRecord): string[] {
    const marked = new Set(lineage.bulkHiddenGroupIds ?? [])
    return lineage.groups.filter(group => group.hidden && marked.has(group.id)).map(group => group.id)
  }

  async function readEvents(sessionId: string): Promise<readonly SessionEventLike[]> {
    const live = ctx.sessions.get(sessionId)
    if (live) return live.snapshotEvents()
    const snapshot = await ctx.sessionQuery.readSession(sessionId)
    return snapshot.events
  }
  async function pendingTurns(link: SessionLink, lineage: LineageRecord): Promise<SourceTurn[]> {
    const events = await readEvents(link.sessionId)
    const known = new Set(lineage.turns.filter(turn => turn.sessionId === link.sessionId).map(turn => turn.startSeq))
    return extractCompletedTurns(link.sessionId, events, link.generatedSeqs)
      .filter(turn => !known.has(turn.startSeq))
  }

  /**
   * Compute messages to omit for one request. This is read-only: the session
   * log, its surface, and the ledger are not changed to hide a group.
   */
  function excludedIdsForSession(sessionId: string): string[] {
    const link = getLink(sessionId)
    if (!link) return []
    const lineage = getLineage(link.lineageId)
    if (!lineage) return []
    const hiddenGroups = new Set(lineage.groups.filter(group => group.hidden).map(group => group.id))
    if (hiddenGroups.size === 0) return []
    const hiddenTurns = lineage.turns
      .filter(turn => turn.sessionId === sessionId && hiddenGroups.has(turn.groupId))
      .map(turn => ({ startSeq: turn.startSeq, endSeq: turn.endSeq }))
    if (hiddenTurns.length === 0) return []
    const session = ctx.sessions.get(sessionId)
    if (!session) return []
    return excludedMessageIds(session.snapshotEvents(), hiddenTurns)
  }

  function dedicatedSelection(): LlmSelection | null {
    if (config.classificationProvider === '' && config.classificationModel === '') return null
    if (config.classificationProvider === '' || config.classificationModel === '') {
      throw new Error('Set both classificationProvider and classificationModel, or leave both empty.')
    }
    return { provider: config.classificationProvider, model: config.classificationModel }
  }
  function selectionForSession(sessionId: string, allowDedicated = true): LlmSelection | null {
    const dedicated = allowDedicated ? dedicatedSelection() : null
    if (dedicated) return dedicated
    const live = ctx.sessions.get(sessionId)
    const events: readonly SessionEventLike[] = live ? live.snapshotEvents() : []
    for (let index = events.length - 1; index >= 0; index -= 1) {
      const event = events[index]!
      const selection = event.type === 'request/header'
        ? event.data?.header?.config
        : event.type === 'request/context' ? event.data : undefined
      if (selection && typeof selection.provider === 'string' && typeof selection.model === 'string') {
        return { provider: selection.provider, model: selection.model }
      }
    }
    const fallback = ctx.get('agentDefaultModel')?.currentSelection?.()
    if (fallback && typeof fallback.provider === 'string' && typeof fallback.model === 'string') {
      return { provider: fallback.provider, model: fallback.model }
    }
    return null
  }

  async function classifyBatch(
    selection: LlmSelection,
    directory: ReturnType<typeof groupDirectory>,
    turns: SourceTurn[],
    signal: AbortSignal,
  ): Promise<ClassificationResult> {
    const llm = ctx.get('llm')
    if (!llm) throw new Error('No language model service is available for indexing.')
    const input = classifierUserMessage(directory, turns)
    let lastError: unknown
    for (let attempt = 0; attempt < 2; attempt += 1) {
      let text = ''
      let finished: any
      try {
        for await (const chunk of llm.stream({
          provider: selection.provider,
          model: selection.model,
          system: CLASSIFIER_SYSTEM_PROMPT,
          messages: [{ role: 'user', content: [{ type: 'text', text: input }] }],
          maxTokens: config.classificationMaxTokens,
          signal,
        })) {
          if (chunk.type === 'text-delta') text += chunk.text
          else if (chunk.type === 'finish') finished = chunk.reason
        }
        if (signal.aborted) throw new Error('Indexing was cancelled.')
        if (finished?.kind === 'error' || finished?.kind === 'aborted') {
          throw new Error(finished.failure?.message ?? `The indexing model ended with ${finished.kind}.`)
        }
        return parseClassification(text, turns.map(turn => turn.id), directory)
      } catch (error) {
        if (signal.aborted) throw error
        lastError = error
        if (attempt === 0) continue
      }
    }
    throw lastError instanceof Error ? lastError : new Error(String(lastError))
  }

  function tooLargeCount(turns: SourceTurn[], directories: ReturnType<typeof groupDirectory>): number {
    const limitChars = config.maxBatchTokens * 4
    let count = 0
    for (const turn of turns) {
      if (classifierUserMessage(directories, [turn]).length > limitChars) count += 1
    }
    return count
  }

  async function runJob(job: Job, initial: SourceTurn[]) {
    const link = getLink(job.sessionId)!
    try {
      let lineage = getLineage(job.lineageId)!
      const selection = selectionForSession(job.sessionId)
      if (!selection) throw new Error('Choose a model for this conversation, or configure an indexing model in Topic Ledger.')
      const oversized = tooLargeCount(initial, groupDirectory(lineage.groups))
      if (oversized > 0) {
        job.error = `${oversized} complete turn(s) exceed the indexing input budget and were left unclassified. Raise maxBatchTokens or choose a larger-context model; content was not truncated silently.`
        job.phase = 'error'
        return
      }
      const batches: SourceTurn[][] = []
      let batch: SourceTurn[] = []
      let batchChars = 0
      for (const turn of initial) {
        const turnChars = classifierUserMessage(groupDirectory(lineage.groups), [turn]).length
        if (batch.length > 0 && batchChars + turnChars > config.maxBatchTokens * 4) {
          batches.push(batch)
          batch = []
          batchChars = 0
        }
        batch.push(turn)
        batchChars += turnChars
      }
      if (batch.length > 0) batches.push(batch)

      for (const currentBatch of batches) {
        if (job.controller.signal.aborted) throw new Error('Indexing was cancelled.')
        const currentLineage = getLineage(job.lineageId)!
        const currentLink = getLink(job.sessionId)!
        const directory = groupDirectory(currentLineage.groups)
        const result = await classifyBatch(selection, directory, currentBatch, job.controller.signal)
        if (job.controller.signal.aborted) throw new Error('Indexing was cancelled.')
        await serialized(job.lineageId, async () => {
          const fresh = getLineage(job.lineageId)!
          // New groups are committed as visible. Existing hidden groups were
          // never offered to the classifier and are rejected here as a guard.
          const visibleIds = new Set(groupDirectory(fresh.groups).map(group => group.id))
          const idByKey = new Map<string, string>()
          const timestamp = now()
          for (const proposed of result.newGroups) {
            if (fresh.groups.some(group => group.number >= fresh.nextNumber)) throw new Error('The ledger number counter is inconsistent.')
            const group: GroupRecord = {
              id: `group-${randomUUID()}`,
              number: fresh.nextNumber,
              title: proposed.title,
              hidden: false,
              createdAt: timestamp,
            }
            fresh.nextNumber += 1
            fresh.groups.push(group)
            idByKey.set(proposed.key, group.id)
          }
          for (const assignment of result.assignments) {
            const turn = currentBatch.find(candidate => candidate.id === assignment.turnId)
            if (!turn) throw new Error('A classified turn disappeared from the frozen batch.')
            const groupId = assignment.groupId ?? idByKey.get(assignment.newGroupKey ?? '')
            if (!groupId) throw new Error('A classified turn has no destination group.')
            if (assignment.groupId && !visibleIds.has(assignment.groupId)) throw new Error('A hidden group was referenced during indexing.')
            if (fresh.turns.some(existing => existing.sessionId === turn.sessionId && existing.startSeq === turn.startSeq)) continue
            fresh.turns.push({
              id: `${turn.sessionId}:${turn.startSeq}`,
              sessionId: turn.sessionId,
              startSeq: turn.startSeq,
              endSeq: turn.endSeq,
              fingerprint: turn.fingerprint,
              groupId,
              gist: assignment.gist,
              createdAt: timestamp,
            })
          }
          await saveLineage(fresh)
        })
        job.done += currentBatch.length
      }
      job.phase = job.controller.signal.aborted ? 'cancelled' : 'completed'
      job.error = null
    } catch (error) {
      job.phase = job.controller.signal.aborted ? 'cancelled' : 'error'
      job.error = error instanceof Error ? error.message : String(error)
    } finally {
      if (jobs.get(job.sessionId) === job) jobs.delete(job.sessionId)
      lastJobs.set(job.sessionId, job)
    }
  }

  function publicJob(job: Job | undefined) {
    if (!job) return null
    return {
      id: job.id,
      phase: job.phase,
      done: job.done,
      total: job.total,
      error: job.error,
      skipped: job.skipped,
      running: job.phase === 'classifying',
    }
  }

  async function stateFor(sessionId: string) {
    const live = ctx.sessions.get(sessionId)
    if (!live) throw new Error('This conversation is not open. Open it first.')
    const link = await ensureLink(sessionId)
    const lineage = getLineage(link.lineageId)!
    const pending = await pendingTurns(link, lineage)
    let selection: LlmSelection | null = null
    let selectionError: string | null = null
    try { selection = selectionForSession(sessionId) } catch (error) { selectionError = error instanceof Error ? error.message : String(error) }
    const active = jobs.get(sessionId)
    const skippedMessageIds = excludedIdsForSession(sessionId)
    const bulkIds = activeBulkIds(lineage)
    return {
      sessionId,
      lineageId: lineage.id,
      revision: lineage.revision,
      groups: [...lineage.groups].sort((a, b) => a.number - b.number).map(group => ({
        id: group.id,
        number: group.number,
        title: group.title,
        hidden: group.hidden,
        turns: lineage.turns
          .filter(turn => turn.groupId === group.id)
          .sort((a, b) => a.createdAt - b.createdAt)
          .map(turn => ({ id: turn.id, gist: turn.gist, sessionId: turn.sessionId, startSeq: turn.startSeq })),
      })),
      pendingCount: pending.length,
      pendingHint: pending.slice(0, 3).map(turn => turn.userText.replace(/\s+/g, ' ').slice(0, 90)),
      skippedMessageCount: skippedMessageIds.length,
      bulkHideActive: bulkIds.length > 0,
      bulkHiddenCount: bulkIds.length,
      visibleGroupCount: lineage.groups.filter(group => !group.hidden).length,
      model: selection,
      modelError: selectionError,
      job: publicJob(active ?? lastJobs.get(sessionId)),
      running: ctx.agents.get(sessionId)?.status === 'running',
      lastCarry: [...lineage.carries].sort((a, b) => b.createdAt - a.createdAt)[0] ?? null,
      maxCarryTokens: config.maxCarryTokens,
    }
  }

  function startOrganize(sessionId: string): Job {
    // This function is called under the per-lineage serialization lock only
    // long enough to reserve the job. Classification itself runs unlocked.
    const link = getLink(sessionId)
    if (!link) throw new Error('No grouping ledger exists yet.')
    if (jobs.get(sessionId)) throw new Error('An indexing job is already running in this conversation.')
    const lineage = getLineage(link.lineageId)!
    if (jobActive(lineage.id)) throw new Error('An indexing job is already running for this conversation group.')
    const job: Job = {
      id: `job-${randomUUID()}`,
      lineageId: lineage.id,
      sessionId,
      phase: 'classifying',
      done: 0,
      total: 0,
      error: null,
      skipped: 0,
      controller: new AbortController(),
    }
    return job
  }

  async function originalTurn(turnId: string): Promise<{ userText: string; assistantText: string }> {
    const record = [...lineages.entries()].flatMap(([, value]) => (value as LineageRecord).turns).find(turn => turn.id === turnId)
    if (!record) throw new Error('The source turn is no longer in the ledger.')
    const link = getLink(record.sessionId)
    if (!link) throw new Error('The source conversation is not linked to a ledger.')
    const events = await readEvents(record.sessionId)
    const extracted = extractCompletedTurns(record.sessionId, events, link.generatedSeqs)
      .find(turn => turn.startSeq === record.startSeq)
    if (!extracted || extracted.endSeq !== record.endSeq || extracted.fingerprint !== record.fingerprint) {
      throw new Error('A source turn changed or is unavailable, so original mode cannot be verified. Use summary mode or re-index only if you accept resending that turn.')
    }
    return { userText: extracted.userText, assistantText: extracted.assistantText }
  }

  async function previewCarry(sessionId: string, mode: CarryMode) {
    if (mode !== 'summary' && mode !== 'original') throw new Error('Unknown carry mode.')
    const live = ctx.sessions.get(sessionId)
    if (!live) throw new Error('This conversation is not open.')
    if (ctx.agents.get(sessionId)?.status === 'running') throw new Error('Wait for the current answer to finish before starting a new conversation.')
    const link = await ensureLink(sessionId)
    const lineage = getLineage(link.lineageId)!
    assertNoJob(lineage.id)
    const pending = await pendingTurns(link, lineage)
    const visible = lineage.groups.filter(group => !group.hidden).sort((a, b) => a.number - b.number)
    const packGroups = []
    for (const group of visible) {
      const groupTurns = lineage.turns.filter(turn => turn.groupId === group.id)
      if (mode === 'summary') {
        packGroups.push({ number: group.number, title: group.title, gists: groupTurns.map(turn => turn.gist) })
      } else {
        const turns = []
        for (const turn of groupTurns) {
          try {
            turns.push(await originalTurn(turn.id))
          } catch (error) {
            throw new Error(`Group #${String(group.number).padStart(3, '0')} cannot be carried as original text: ${error instanceof Error ? error.message : String(error)}`)
          }
        }
        packGroups.push({ number: group.number, title: group.title, gists: [], turns })
      }
    }
    const pack = composeCarryPack(mode, packGroups)
    const tokens = estimateTokens(pack)
    if (tokens > config.maxCarryTokens) {
      throw new Error(`The carry pack is about ${tokens} tokens, over the ${config.maxCarryTokens}-token limit. Hide more groups or use summary mode; the plugin will not silently truncate it.`)
    }
    const preview: PendingPreview = {
      id: `preview-${randomUUID()}`,
      lineageId: lineage.id,
      sourceSessionId: sessionId,
      revision: lineage.revision,
      mode,
      pack,
      packHash: shortHash(pack),
      included: visible.map(group => ({ id: group.id, number: group.number, title: group.title })),
      hiddenCount: lineage.groups.length - visible.length,
      pendingCount: pending.length,
      createdAt: now(),
    }
    previews.set(preview.id, preview)
    return {
      id: preview.id,
      mode,
      included: preview.included,
      hiddenCount: preview.hiddenCount,
      pendingCount: preview.pendingCount,
      estimatedTokens: tokens,
      maxCarryTokens: config.maxCarryTokens,
      packHash: preview.packHash,
    }
  }

  function workspaceIdFor(sessionId: string): string | undefined {
    try {
      for (const workspace of ctx.workspaceRegistry?.list?.() ?? []) {
        if (Array.isArray(workspace.sessionIds) && workspace.sessionIds.includes(sessionId)) return workspace.id
      }
    } catch {}
    return undefined
  }

  async function startCarry(sessionId: string, previewId: string, acknowledgeUnclassified: boolean) {
    const preview = previews.get(previewId)
    if (!preview || preview.sourceSessionId !== sessionId) throw new Error('This carry preview is missing or belongs to another conversation. Create a new preview.')
    if (now() - preview.createdAt > 10 * 60 * 1000) {
      previews.delete(previewId)
      throw new Error('The carry preview expired. Review the current selection again.')
    }
    const live = ctx.sessions.get(sessionId)
    if (!live) throw new Error('This conversation is not open.')
    if (ctx.agents.get(sessionId)?.status === 'running') throw new Error('Wait for the current answer to finish before starting a new conversation.')
    const sourceLink = getLink(sessionId)
    const lineage = getLineage(preview.lineageId)
    if (!sourceLink || !lineage || sourceLink.lineageId !== preview.lineageId) throw new Error('The grouping ledger changed.')
    assertNoJob(lineage.id)
    if (lineage.revision !== preview.revision) {
      previews.delete(previewId)
      throw new Error('The grouping ledger changed after this preview. Review the carry selection again.')
    }
    const pendingNow = await pendingTurns(sourceLink, lineage)
    if (pendingNow.length !== preview.pendingCount) {
      previews.delete(previewId)
      throw new Error('New unclassified turns appeared after this preview. Review it again.')
    }
    if (pendingNow.length > 0 && !acknowledgeUnclassified) throw new Error('Unclassified turns will be left out. Confirm that explicitly before starting.')

    const targetSessionId = `topic-ledger-${randomUUID()}`
    const sourceHeader = live.header ?? live.session?.header
    const workspaceId = workspaceIdFor(sessionId)
    try {
      const created = await ctx.sessionController.create({
        sessionId: targetSessionId,
        ...(workspaceId === undefined ? { cwd: sourceHeader?.cwd } : { workspaceId }),
        ...(sourceHeader?.agentPreset === undefined ? {} : { agentPreset: sourceHeader.agentPreset }),
      })
      if (created?.sessionId !== targetSessionId) throw new Error('DSH did not create the expected new conversation.')
      const agent = ctx.agents.get(targetSessionId) ?? (await ctx.sessionController.resolveAgent(targetSessionId)).agent
      if (!agent?.session) throw new Error('The new conversation did not become available for seeding.')
      try {
        const selection = selectionForSession(sessionId, false)
        if (selection && typeof agent.model?.select === 'function') {
          agent.model.select(selection)
        }
      } catch {}
      const message = {
        id: `topic-ledger-context-${randomUUID()}`,
        role: 'user' as const,
        content: [{ type: 'text' as const, text: preview.pack }],
        source: { kind: 'user' as const },
      }
      const seeded = agent.session.append('user/message', message)
      const seededSeq = seeded.seq as number
      const targetLink: SessionLink = {
        sessionId: targetSessionId,
        lineageId: lineage.id,
        kind: 'carry',
        generatedSeqs: [seededSeq],
        createdAt: now(),
      }
      await links.put(targetSessionId, targetLink)
      await serialized(lineage.id, async () => {
        const fresh = getLineage(lineage.id)!
        if (fresh.revision !== preview.revision) {
          // The seeded session is a real immutable record. Do not pretend it
          // did not happen; surface the conflict and leave it unreferenced by a carry.
          throw new Error('The ledger changed while the new conversation was being created. The conversation contains the previously previewed pack, but this carry was not recorded. Review before continuing.')
        }
        const carry: CarryRecord = {
          id: `carry-${randomUUID()}`,
          sourceSessionId: sessionId,
          targetSessionId,
          mode: preview.mode,
          groups: preview.included,
          packHash: preview.packHash,
          targetSeq: seededSeq,
          createdAt: now(),
        }
        fresh.carries.push(carry)
        await saveLineage(fresh)
      })
      previews.delete(previewId)
      return { targetSessionId, packHash: preview.packHash, included: preview.included }
    } catch (error) {
      previews.delete(previewId)
      throw error
    }
  }

  async function handle(request: any): Promise<any> {
    const sessionId = typeof request?.sessionId === 'string' ? request.sessionId : ''
    if (sessionId === '') throw new Error('sessionId is required.')
    const revision = Number(request?.expectedRevision)
    switch (request?.action) {
      case 'state':
        return stateFor(sessionId)
      case 'organize': {
        const link = await ensureLink(sessionId)
        return serialized(link.lineageId, async () => {
          const job = startOrganize(sessionId)
          const lineage = getLineage(link.lineageId)!
          const pending = await pendingTurns(link, lineage)
          job.total = pending.length
          if (pending.length === 0) {
            job.phase = 'completed'
            lastJobs.set(sessionId, job)
            return { started: false, job: publicJob(job), reason: 'There are no new completed turns to index.' }
          }
          jobs.set(sessionId, job)
          void runJob(job, pending)
          return { started: true, job: publicJob(job) }
        })
      }
      case 'cancelOrganize': {
        const job = jobs.get(sessionId)
        if (!job) return { cancelled: false }
        job.controller.abort()
        return { cancelled: true }
      }
      case 'setHidden': {
        const link = await ensureLink(sessionId)
        return serialized(link.lineageId, async () => {
          const lineage = getLineage(link.lineageId)!
          assertNoJob(lineage.id)
          if (!Number.isInteger(revision)) throw new Error('expectedRevision is required.')
          if (lineage.revision !== revision) throw new Error('The ledger changed in another window. Refresh and try again.')
          const group = lineage.groups.find(candidate => candidate.id === request.groupId)
          if (!group) throw new Error('Group not found in this conversation group.')
          group.hidden = request.hidden === true
          // A manual override takes this group out of the one-click batch.
          // Restoring the batch later must never expose a manually hidden group.
          lineage.bulkHiddenGroupIds = (lineage.bulkHiddenGroupIds ?? []).filter(id => id !== group.id)
          await saveLineage(lineage)
          previews.clear()
          return stateFor(sessionId)
        })
      }
      case 'toggleAllHidden': {
        const link = await ensureLink(sessionId)
        return serialized(link.lineageId, async () => {
          const lineage = getLineage(link.lineageId)!
          assertNoJob(lineage.id)
          if (!Number.isInteger(revision)) throw new Error('expectedRevision is required.')
          if (lineage.revision !== revision) throw new Error('The ledger changed in another window. Refresh and try again.')
          const activeIds = activeBulkIds(lineage)
          if (activeIds.length > 0) {
            const ids = new Set(activeIds)
            for (const group of lineage.groups) if (ids.has(group.id)) group.hidden = false
            lineage.bulkHiddenGroupIds = []
            await saveLineage(lineage)
            previews.clear()
            return { ...(await stateFor(sessionId)), bulkAction: 'restored', bulkAffected: activeIds.length }
          }
          const newlyHidden: string[] = []
          for (const group of lineage.groups) {
            if (group.hidden) continue
            group.hidden = true
            newlyHidden.push(group.id)
          }
          lineage.bulkHiddenGroupIds = newlyHidden
          await saveLineage(lineage)
          previews.clear()
          return { ...(await stateFor(sessionId)), bulkAction: 'hidden', bulkAffected: newlyHidden.length }
        })
      }
      case 'renameGroup': {
        const link = await ensureLink(sessionId)
        return serialized(link.lineageId, async () => {
          const lineage = getLineage(link.lineageId)!
          assertNoJob(lineage.id)
          if (lineage.revision !== revision) throw new Error('The ledger changed in another window. Refresh and try again.')
          const title = typeof request.title === 'string' ? request.title.replace(/\s+/g, ' ').trim() : ''
          if (title === '' || title.length > 80) throw new Error('A group title must contain 1–80 characters.')
          const group = lineage.groups.find(candidate => candidate.id === request.groupId)
          if (!group) throw new Error('Group not found in this conversation group.')
          group.title = title
          await saveLineage(lineage)
          previews.clear()
          return stateFor(sessionId)
        })
      }
      case 'moveTurn': {
        const link = await ensureLink(sessionId)
        return serialized(link.lineageId, async () => {
          const lineage = getLineage(link.lineageId)!
          assertNoJob(lineage.id)
          if (lineage.revision !== revision) throw new Error('The ledger changed in another window. Refresh and try again.')
          const turn = lineage.turns.find(candidate => candidate.id === request.turnId)
          const group = lineage.groups.find(candidate => candidate.id === request.groupId)
          if (!turn || !group) throw new Error('Turn or destination group not found in this conversation group.')
          turn.groupId = group.id
          await saveLineage(lineage)
          previews.clear()
          return stateFor(sessionId)
        })
      }
      case 'preview':
        throw new Error('New-conversation carry was removed. Hiding now filters this conversation at the model-request boundary.')
      case 'startCarry':
        throw new Error('New-conversation carry was removed. Hiding now filters this conversation at the model-request boundary.')
      default:
        throw new Error('Unknown Topic Ledger action.')
    }
  }

  // DSH freezes the loop-built request and treats it as read-only. To exclude
  // hidden groups without touching the session, short-circuit this waterfall
  // and dispatch the same call with an unmarked copy carrying filtered messages.
  // The WeakSet makes the re-entrant dispatch bypass only this listener, never
  // other middleware. The ledger + this filter remain the reconstruction key.
  function onLlmStream(options: any, next: () => AsyncIterable<any>): AsyncIterable<any> {
    if (rewrittenRequests.has(options) || typeof options?.sessionId !== 'string' || !Array.isArray(options.messages)) {
      return next()
    }
    let omitted: string[]
    try {
      omitted = excludedIdsForSession(options.sessionId)
    } catch (error) {
      throw new Error(`Topic Ledger could not apply the hidden-group filter: ${error instanceof Error ? error.message : String(error)}`)
    }
    if (omitted.length === 0) return next()
    const excluded = new Set(omitted)
    const messages = options.messages.filter((message: any) =>
      !(message !== null && typeof message === 'object' && typeof message.id === 'string' && excluded.has(message.id)))
    if (messages.length === options.messages.length) return next()
    const llm = ctx.get('llm')
    if (!llm || typeof llm.stream !== 'function') throw new Error('Topic Ledger cannot filter the request because the language model service is unavailable.')
    const rewritten = { ...options, messages }
    rewrittenRequests.add(rewritten)
    return llm.stream(rewritten)
  }

  ctx.on('llm/stream', onLlmStream, { global: true, prepend: true })

  const route = {
    kind: 'exact' as const,
    path: '/topic-ledger/api',
    async handler(req: IncomingMessage, res: ServerResponse) {
      const reply = (status: number, body: unknown) => {
        res.statusCode = status
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(body))
      }
      if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST')
        return reply(405, { ok: false, error: 'POST only.' })
      }
      try {
        let body = ''
        for await (const chunk of req) {
          body += chunk
          if (body.length > 64 * 1024) throw new Error('Request is too large.')
        }
        const parsed = JSON.parse(body || '{}')
        const value = await handle(parsed)
        return reply(200, { ok: true, value })
      } catch (error) {
        return reply(400, { ok: false, error: error instanceof Error ? error.message : String(error) })
      }
    },
  }
  ctx.effect(() => ctx.webServer.register(route))
  ctx.effect(() => () => {
    for (const job of jobs.values()) job.controller.abort()
    jobs.clear()
    previews.clear()
  })
}
