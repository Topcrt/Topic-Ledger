import { Readable } from 'node:stream'
import { describe, expect, it } from 'vitest'
import { apply } from '../src/host.ts'
import type { SessionEventLike } from '../src/core.ts'

function userTurn(start: number, turn: number, prompt: string, answer: string): SessionEventLike[] {
  return [
    { seq: start, type: 'turn/start', data: { turn } },
    { seq: start + 1, type: 'step/start', data: { turn, step: 1 } },
    { seq: start + 2, type: 'user/message', data: { id: `u-${start}`, role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: prompt }] } },
    { seq: start + 3, type: 'assistant/message', data: { turn, step: 1, message: { id: `a-${turn}`, role: 'assistant', source: { kind: 'model', provider: 'fake', model: 'fake-model' }, content: [{ type: 'text', text: answer }] } } },
    { seq: start + 4, type: 'step/end', data: { turn, step: 1 } },
    { seq: start + 5, type: 'turn/end', data: { turn, reason: { kind: 'completed' } } },
  ]
}

function boundaryMessages(events: readonly SessionEventLike[]) {
  const messages: any[] = [{ id: 'system-prompt', role: 'system', content: [{ type: 'text', text: 'SYSTEM' }] }]
  for (const event of events) {
    if (event.type === 'user/message') messages.push({ id: event.data.id, role: 'user', content: event.data.content })
    if (event.type === 'assistant/message') messages.push({ id: event.data.message.id, role: 'assistant', content: event.data.message.content })
    if (event.type === 'tool/result') messages.push({ id: event.data.message.id, role: 'tool', content: event.data.message.content })
  }
  return messages
}

type StreamHook = (options: any, next: () => AsyncIterable<any>) => AsyncIterable<any>

async function harness() {
  const sourceEvents: SessionEventLike[] = [
    ...userTurn(1, 1, 'Alpha parser work SECRET-ALPHA', 'Alpha answer SECRET-ALPHA'),
    ...userTurn(10, 2, 'Hidden plan SECRET-HIDDEN', 'Hidden answer SECRET-HIDDEN'),
    ...userTurn(20, 3, 'Release checklist CHK-RELEASE', 'Checklist answer CHK-RELEASE'),
  ]
  const eventsBySession = new Map<string, SessionEventLike[]>([['source', sourceEvents]])
  const finalRequests: any[] = []
  const modelCalls: { sessionId?: string; prompt: string; messages: any[] }[] = []
  let streamHook: StreamHook | undefined

  const sourceSession = {
    header: { cwd: 'D:\\demo', agentPreset: 'standard' },
    status: 'idle',
    snapshotEvents: () => eventsBySession.get('source')!,
  }
  const tables = {
    lineages: new Map<string, any>(),
    links: new Map<string, any>(),
  }
  const table = (name: keyof typeof tables) => ({
    get: (key: string) => tables[name].get(key),
    put: async (key: string, value: unknown) => { tables[name].set(key, value) },
    entries: () => tables[name].entries(),
  })
  const cleanups: Array<() => any> = []
  let route: any
  const inner = (options: any): AsyncIterable<any> => {
    finalRequests.push(options)
    const prompt = options.messages?.find((message: any) => message.role === 'user' && typeof message.id !== 'string')?.content?.[0]?.text ?? ''
    modelCalls.push({ sessionId: options.sessionId, prompt, messages: options.messages })
    return (async function* () {
      if (options.sessionId === undefined) {
        // Classification request. Content is deliberately synthetic and never
        // leaves this test. All three initial turns produce distinct groups.
        const input = options.messages[0].content[0].text as string
        const ids = [...input.matchAll(/TURN_ID: ([^\n]+)/g)].map(match => match[1]!.trim())
        const firstBatch = ids.length === 3
        const titles = firstBatch ? ['Parser alpha', 'Hidden plan', 'Release planning'] : ['New continuation']
        const assignments = ids.map((turnId, index) => ({
          turnId, groupId: null, newGroupKey: `n${index}`,
          gist: firstBatch && index === 1 ? `Gist for ${turnId} SECRET-HIDDEN` : `Gist for ${turnId}`,
        }))
        yield { type: 'text-delta', index: 0, text: JSON.stringify({ assignments, newGroups: assignments.map((_item, index) => ({ key: `n${index}`, title: titles[index]! })) }) }
        yield { type: 'finish', reason: { kind: 'stop' } }
        return
      }
      yield { type: 'text-delta', index: 0, text: 'synthetic reply' }
      yield { type: 'finish', reason: { kind: 'stop' } }
    })()
  }
  const llm = {
    stream(options: any) {
      return streamHook ? streamHook(options, () => inner(options)) : inner(options)
    },
  }
  const ctx = {
    effect(fn: () => any) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
    },
    on(name: string, callback: StreamHook) {
      if (name === 'llm/stream') streamHook = callback
      return () => { if (streamHook === callback) streamHook = undefined }
    },
    webServer: { register(value: any) { route = value; return () => {} } },
    storageDomain: { async open() { return { table, close() {} } } },
    sessions: { get: (id: string) => id === 'source' ? sourceSession : undefined },
    agents: { get: () => ({ status: 'idle' }) },
    get(name: string) {
      if (name === 'llm') return llm
      if (name === 'agentDefaultModel') return { currentSelection: () => ({ provider: 'fake', model: 'fake-model' }) }
      return undefined
    },
  }
  await apply(ctx, { maxBatchTokens: 10000, maxCarryTokens: 10000, classificationMaxTokens: 1000 })

  async function api(payload: any) {
    let status = 0
    let raw = ''
    const req = Readable.from([Buffer.from(JSON.stringify(payload))]) as any
    req.method = 'POST'
    const res = {
      statusCode: 200,
      setHeader() {},
      end(chunk: any) { status = this.statusCode; raw += String(chunk) },
    } as any
    await route.handler(req, res)
    return { status, body: JSON.parse(raw) }
  }
  async function waitForIdle() {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const response = await api({ action: 'state', sessionId: 'source' })
      if (response.body.ok && response.body.value.job && !response.body.value.job.running) return response.body.value
      await new Promise(resolve => setTimeout(resolve, 0))
    }
    throw new Error('Background indexing did not settle.')
  }
  async function askModel() {
    const messages = boundaryMessages(eventsBySession.get('source')!)
    for await (const _chunk of llm.stream({ provider: 'fake', model: 'fake-model', sessionId: 'source', messages })) { /* consume */ }
    return finalRequests[finalRequests.length - 1]!
  }
  return { api, waitForIdle, tables, eventsBySession, finalRequests, modelCalls, askModel, cleanups, llm }
}

describe('same-session hidden-group request filtering', () => {
  it('indexes completed turns once, then hides their messages only at the model boundary', async () => {
    const h = await harness()
    const first = await h.api({ action: 'state', sessionId: 'source' })
    expect(first.body.value.pendingCount).toBe(3)
    expect(first.body.value.skippedMessageCount).toBe(0)

    const started = await h.api({ action: 'organize', sessionId: 'source' })
    expect(started.body.value.started).toBe(true)
    const indexed = await h.waitForIdle()
    expect(indexed.job).toMatchObject({ phase: 'completed', done: 3, total: 3 })
    expect(indexed.groups.map((group: any) => group.number)).toEqual([1, 2, 3])

    // With nothing hidden, the loop-built message view reaches the adapter unchanged.
    const full = await h.askModel()
    expect(full.messages.map((message: any) => message.id)).toEqual(['system-prompt', 'u-1', 'a-1', 'u-10', 'a-2', 'u-20', 'a-3'])

    const hidden = indexed.groups.find((group: any) => group.title === 'Hidden plan')
    const beforeHide = h.eventsBySession.get('source')!.map(event => JSON.stringify(event))
    const hide = await h.api({ action: 'setHidden', sessionId: 'source', groupId: hidden.id, hidden: true, expectedRevision: indexed.revision })
    expect(hide.body.ok).toBe(true)
    expect(hide.body.value.revision).toBe(indexed.revision + 1)
    expect(hide.body.value.skippedMessageCount).toBe(2)

    // The very next model request omits both messages of the hidden turn, plus the secret text.
    const filtered = await h.askModel()
    expect(filtered.messages.map((message: any) => message.id)).toEqual(['system-prompt', 'u-1', 'a-1', 'u-20', 'a-3'])
    expect(JSON.stringify(filtered.messages)).not.toContain('SECRET-HIDDEN')
    expect(JSON.stringify(filtered.messages)).toContain('CHK-RELEASE')
    expect(filtered.sessionId).toBe('source')
    expect(filtered.messages).not.toBe(full.messages)

    // Hiding is read-only: every committed source event, including hidden content, remains.
    expect(h.eventsBySession.get('source')!.map(event => JSON.stringify(event))).toEqual(beforeHide)
    expect(JSON.stringify(h.eventsBySession.get('source'))).toContain('SECRET-HIDDEN')

    // No new session or copied context was created; the ledger only holds references and gists.
    expect([...h.tables.links.keys()]).toEqual(['source'])
    expect(JSON.stringify([...h.tables.lineages.values()])).toContain('Hidden plan')

    // Restoring the group makes its messages available again on the next request.
    const unhide = await h.api({ action: 'setHidden', sessionId: 'source', groupId: hidden.id, hidden: false, expectedRevision: hide.body.value.revision })
    expect(unhide.body.ok).toBe(true)
    expect(unhide.body.value.skippedMessageCount).toBe(0)
    const restored = await h.askModel()
    expect(restored.messages.map((message: any) => message.id)).toContain('u-10')
    expect(restored.messages.map((message: any) => message.id)).toContain('a-2')
    for (const cleanup of h.cleanups) cleanup()
  })

  it('does not re-index old turns, and excludes hidden names from the later classifier directory', async () => {
    const h = await harness()
    await h.api({ action: 'organize', sessionId: 'source' })
    const indexed = await h.waitForIdle()
    const hidden = indexed.groups.find((group: any) => group.title === 'Hidden plan')
    const hiddenState = await h.api({ action: 'setHidden', sessionId: 'source', groupId: hidden.id, hidden: true, expectedRevision: indexed.revision })

    h.eventsBySession.get('source')!.push(...userTurn(30, 4, 'Fresh question after hiding SECRET-NEW', 'Fresh answer'))
    const started = await h.api({ action: 'organize', sessionId: 'source' })
    expect(started.body.value.job.total).toBe(1)
    const next = await h.waitForIdle()
    expect(next.groups).toHaveLength(4)
    expect(next.groups.slice(0, 3).map((group: any) => group.number)).toEqual([1, 2, 3])

    const classification = h.finalRequests.filter((request: any) => request.sessionId === undefined)
    expect(classification).toHaveLength(2)
    const secondPrompt = classification[1]!.messages[0].content[0].text as string
    expect(secondPrompt).toContain('Fresh question after hiding')
    expect(secondPrompt).not.toContain('Alpha parser work')
    expect(secondPrompt).not.toContain('SECRET-HIDDEN')
    expect(secondPrompt).not.toContain('Hidden plan')
    expect(secondPrompt).not.toContain('Gist for source:10')
    expect(hiddenState.body.value.skippedMessageCount).toBe(2)
    for (const cleanup of h.cleanups) cleanup()
  })

  it('invalidates stale mutations and makes repeated organize a no-op', async () => {
    const h = await harness()
    await h.api({ action: 'organize', sessionId: 'source' })
    const indexed = await h.waitForIdle()
    const group = indexed.groups[0]
    const hide = await h.api({ action: 'setHidden', sessionId: 'source', groupId: group.id, hidden: true, expectedRevision: indexed.revision })
    expect(hide.body.ok).toBe(true)
    const stale = await h.api({ action: 'setHidden', sessionId: 'source', groupId: group.id, hidden: false, expectedRevision: indexed.revision })
    expect(stale.body.ok).toBe(false)
    expect(stale.body.error).toMatch(/changed in another window/)

    const callsBefore = h.modelCalls.length
    const noNew = await h.api({ action: 'organize', sessionId: 'source' })
    expect(noNew.body.ok).toBe(true)
    expect(noNew.body.value.started).toBe(false)
    expect(h.modelCalls).toHaveLength(callsBefore)
    for (const cleanup of h.cleanups) cleanup()
  })

  it('one-click hide toggles the whole visible batch and never restores groups hidden manually', async () => {
    const h = await harness()
    await h.api({ action: 'organize', sessionId: 'source' })
    const indexed = await h.waitForIdle()
    const [manual, second, third] = indexed.groups

    // A group hidden before the batch stays outside the batch's restore set.
    const manualHide = await h.api({ action: 'setHidden', sessionId: 'source', groupId: manual.id, hidden: true, expectedRevision: indexed.revision })
    expect(manualHide.body.value.bulkHideActive).toBe(false)
    const bulkHide = await h.api({ action: 'toggleAllHidden', sessionId: 'source', expectedRevision: manualHide.body.value.revision })
    expect(bulkHide.body.ok).toBe(true)
    expect(bulkHide.body.value).toMatchObject({ bulkAction: 'hidden', bulkAffected: 2, bulkHideActive: true, bulkHiddenCount: 2, visibleGroupCount: 0 })
    expect(bulkHide.body.value.groups.every((group: any) => group.hidden)).toBe(true)
    expect(bulkHide.body.value.skippedMessageCount).toBe(6)

    // Every turn is hidden at the request boundary; only the system message remains.
    const everythingHiddenRequest = await h.askModel()
    expect(everythingHiddenRequest.messages.map((message: any) => message.id)).toEqual(['system-prompt'])

    // Second click cancels only the batch. The manually hidden group stays hidden.
    const cancel = await h.api({ action: 'toggleAllHidden', sessionId: 'source', expectedRevision: bulkHide.body.value.revision })
    expect(cancel.body.ok).toBe(true)
    expect(cancel.body.value).toMatchObject({ bulkAction: 'restored', bulkAffected: 2, bulkHideActive: false, bulkHiddenCount: 0 })
    expect(cancel.body.value.groups.find((group: any) => group.id === manual.id).hidden).toBe(true)
    expect(cancel.body.value.groups.find((group: any) => group.id === second.id).hidden).toBe(false)
    expect(cancel.body.value.groups.find((group: any) => group.id === third.id).hidden).toBe(false)
    const restoredRequest = await h.askModel()
    expect(restoredRequest.messages.map((message: any) => message.id)).toContain('u-10')
    expect(restoredRequest.messages.map((message: any) => message.id)).not.toContain('u-1')

    // A manual override inside a later batch removes just that group from the batch.
    const nextBatch = await h.api({ action: 'toggleAllHidden', sessionId: 'source', expectedRevision: cancel.body.value.revision })
    expect(nextBatch.body.value).toMatchObject({ bulkAction: 'hidden', bulkAffected: 2, bulkHideActive: true })
    const override = await h.api({ action: 'setHidden', sessionId: 'source', groupId: second.id, hidden: false, expectedRevision: nextBatch.body.value.revision })
    expect(override.body.value).toMatchObject({ bulkHideActive: true, bulkHiddenCount: 1 })
    const finalCancel = await h.api({ action: 'toggleAllHidden', sessionId: 'source', expectedRevision: override.body.value.revision })
    expect(finalCancel.body.value).toMatchObject({ bulkAction: 'restored', bulkAffected: 1, bulkHideActive: false })
    expect(finalCancel.body.value.groups.find((group: any) => group.id === manual.id).hidden).toBe(true)
    expect(finalCancel.body.value.groups.find((group: any) => group.id === second.id).hidden).toBe(false)
    expect(finalCancel.body.value.groups.find((group: any) => group.id === third.id).hidden).toBe(false)
    for (const cleanup of h.cleanups) cleanup()
  })
})
