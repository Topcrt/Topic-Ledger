# Topic Ledger

[中文说明](README.md) · English

Topic Ledger is an open-source DeepSeek Harness plugin that organizes the completed turns of **one conversation** into stable, numbered topic groups. The user can hide a group. In later model requests for that same session, the group's messages are skipped while the original conversation, its files on disk, and its stored token occupancy remain intact.

The plugin is written in TypeScript. Its Host half owns the ledger and the request-boundary filter; its React Client half is a searchable index drawer on the DSH right sidebar. A compact **分组 / Topics** button in the conversation header opens the drawer on demand, and the panel can be resized, docked, or collapsed using DSH's native sidebar controls.

## What happens when a group is hidden

1. The conversation is indexed into whole-turn groups with permanent numbers.
2. The user hides a group in the right-side panel. Nothing is removed or rewritten in the session log.
3. At the next model request for that session, the Host reads the current hidden state. It resolves the hidden turns to their durable message IDs and sends the provider only a filtered copy of the request messages.
4. Messages from visible groups, current ungrouped turns, system instructions, and runtime context are kept. Every user, assistant, and tool-result message in a hidden turn is omitted together, so a tool call cannot remain without its result.
5. If the group is unhidden, its messages are available to the model again on the next request, provided DSH has not replaced them with a compaction summary in the meantime.

This is filtering, not summarization. The plugin does not build a shorter replacement history for the same session.

### What stays unchanged

- The session log, its rendered conversation, and the database retain all messages and their token occupancy.
- DSH's context-pressure meter measures the stored/session context and may still show the hidden content as occupied.
- The plugin's ledger still contains the group title, its hidden flag, source references, and previously saved gists. That metadata remains on this machine.
- Hiding does not undo files, tool side effects, or permissions created by earlier turns.

Hiding affects **model requests started after the change**. A request already in flight or a reply already generating cannot be recalled. The UI disables hiding while the agent is running; a user who edits the ledger by another route should expect the next request boundary, not the current provider call, to be the cutoff.

## Use

1. Click **分组 / Topics** in the conversation header. It opens the Topic Ledger tab in DSH's native right sidebar; the tab can also be reached from the right-sidebar guide. Drag the native sidebar edge to change its width, or collapse it without losing the panel state.
2. Choose **整理新增 / Index new turns**. The first run indexes every completed user-initiated turn. This is the only action that sends conversation text to the indexing model.
3. Browse the numbered groups. The drawer has a search field, **全部 / 可见 / 已隐藏** filters, a headline count, and single-open accordion cards so only the group being read takes up space. Each card previews its latest gist while collapsed and shows spaced, numbered gist rows when expanded.
4. Switch **对模型隐藏 / Hide from the model** for any group that should no longer be read during replies in this same conversation. The panel reports how many stored messages the next model request will skip. Turn the switch off to restore that group.
5. For a single action over everything currently visible, click **一键隐藏 / Hide all** beside Index new turns. The button then changes to **取消一键隐藏 / Cancel hide all**. The second click restores only the groups hidden by that one-click batch. Groups hidden individually before the batch stay hidden; if a group is shown or hidden manually while a batch is active, that group leaves the batch. The batch membership is stored in the ledger, so it survives closing and reopening the panel.
6. Continue chatting normally in the same conversation. No new conversation is created.

Rename a group or move a whole turn to another group when automatic grouping is wrong. These corrections do not call a model and do not re-index old text. The model has no tool for indexing, hiding, or restoring groups.

## Indexing and numbering

- The unit is a complete turn: its user input, assistant messages, tool calls, and tool results. An in-progress turn is not indexed. One turn belongs to exactly one group, so hiding never removes only half a turn.
- A group number is allocated by the Host at the first successful commit. It never changes and is not reused. Later turns may join an existing group; a group can contain turns from only its own session.
- An indexing request contains only not-yet-indexed turns and the fixed number/title directory of **visible** groups. It does not send the bodies of already indexed turns again. Hidden groups' numbers, titles, and gists are absent from that input.
- The indexing model proposes a title, a group assignment, and one gist per new turn. It never chooses numbers. The Host validates that every new turn appears exactly once and that no hidden group is referenced.
- A rejected, invalid, or cancelled batch is not committed. Successful earlier batches remain. Retrying indexes only what is still unclassified. A single turn over the configured input budget is left pending with an explanation; prose is not silently truncated to force a classification.

The model prompt asks for one faithful gist for each new turn, not a fresh summary of the entire group. Appending therefore reuses old gists without reading old bodies again.

## Boundaries and known limits

Hiding is not deletion, access control, or a security boundary.

- **Compaction summaries merge topics.** DSH compaction can replace many old messages with one checkpoint message. The filter applies to compaction and title-generation requests that carry this session ID, so a summary generated while a group is hidden does not read that group. However, a checkpoint whose `sourceEventSeqs` refer to any hidden event is conservatively omitted from later requests as a whole, because a merged summary cannot be split reliably. Some visible information may therefore disappear from the request after compaction. Unhiding the group can make the checkpoint available again.
- **Other stored state is not the transcript.** Plan, goal, memory, skill, or tool state injected outside the normal message list is not grouped by this plugin. Files or tools that can independently read the session database are outside this filter.
- **Derived text can still imply hidden facts.** A visible answer may mention something from a hidden turn. The filter excludes the hidden messages themselves; it does not unlearn facts from answers that remain visible.
- **Indexing necessarily reads new content once.** Hiding an existing group prevents later indexing requests from receiving its metadata or bodies. Content in a newly submitted turn is new input and will be read for classification when the user clicks Index new turns.
- **The ledger is local metadata.** Losing plugin storage loses hide flags and associations. Source text is still in the session log. There is no telemetry, cloud service, or credential storage in this plugin.

### Request-filter implementation note

DSH `0.3.0-rc.4` freezes a loop-built request because it is normally derived solely from the session log. The installed public `llm/stream` waterfall is therefore read-only. To implement in-session hiding without editing that log, Topic Ledger prepends a listener to `llm/stream`, short-circuits only requests for sessions with hidden messages, and re-dispatches an unmarked copy with the same provider, model, tools, system context, and signal but filtered messages. A process-local `WeakSet` bypasses only this listener on the re-dispatch, so other middleware still runs. It does not mutate the frozen DSH request or any session event.

This deliberately makes the provider request differ from the unfiltered session-derived request. It is reproducible from the session plus this plugin's durable hide state, but stock session replay and audit tools that do not know the ledger will show the full history. The approach depends on the current DSH `llm/stream` and compaction event contracts and must be reverified when upgrading DSH. It does not use a model tool or patch DSH files.

## Install and build

The current target is DSH `0.3.0-rc.4`; the package declares `>=0.3.0-rc.4 <0.4.0`. Re-test the filter against the newer runtime before widening that range.

```sh
pnpm install
pnpm build
```

Install this directory with the DSH **Plugins** page, or install a packed archive. A local install links the checkout, so build before enabling it. `index.js` bundles its runtime libraries. The Client keeps `react` external because DSH supplies it. It registers one right-sidebar tab type (`sidebarRightTabs`), its body in `sidebar.right.pane.tab`, a guide entry, and one compact launcher in `conversation.session.header.utilities`. It requires the standard DSH right-sidebar services and removes the old composer-dock registration.

## Configuration

| Field | Default | Meaning |
|---|---:|---|
| `classificationProvider` | empty | Optional provider used only for indexing. |
| `classificationModel` | empty | Optional model id used only for indexing. Set both, or leave both empty to use the session's current model. |
| `maxBatchTokens` | `12000` | Approximate input budget for one indexing request. Splits only at complete turns. |
| `classificationMaxTokens` | `4096` | Output-token request cap for the indexing model. |

Token estimates are approximate (four characters per token) and are not a provider billing guarantee. There is no carry-size budget because no content is copied or summarized into a new request; hiding is driven by message identity.

## Data

The ledger is a versioned local DSH storage domain named `topic_ledger`. It holds:

- groups: immutable number, mutable title, hidden flag, plus the IDs in the current one-click hide batch;
- turns: session ID, start/end sequence, complete-turn fingerprint, group ID, and one gist;
- session links: which ledger a conversation belongs to;
- legacy carry manifests from version 0.1: read and ignored; version 0.2 no longer offers New Conversation carry.

The complete transcript stays in the DSH session log. The filter maps hidden turn ranges to the session's committed message IDs on each model call. It is read-only.

## Development and verification

```sh
pnpm check
pnpm test
pnpm build
```

The tests use synthetic conversations only. They cover whole-turn extraction, strict indexing output validation, hidden removal from the classifier directory, read-only message filtering at the provider boundary, no removal of visible turns, removal of a hidden turn's tool messages, unhide behavior, transitive compaction-checkpoint exclusion, stale revisions, and repeated indexing with no new turns. The Host tests use a fake captured model service, so they do not spend real model calls.

Source layout:

- `src/core.ts`: extraction, prompts, validation, carry-pack legacy helpers, and `excludedMessageIds`.
- `src/host.ts`: ledger, indexing jobs, and the `llm/stream` filter.
- `src/client.tsx`: right-sidebar index UI for indexing, searching, filtering, hiding, renaming, and moving turns, plus the conversation-header launcher.
- `tests/`: synthetic unit and Host workflow tests.
- `docs/DETAIL.md`: short page for DSH Plugin Manager.

## License

MIT. See [LICENSE](LICENSE).
