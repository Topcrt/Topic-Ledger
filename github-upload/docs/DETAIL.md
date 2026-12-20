# Topic Ledger · 对话分组

Topic Ledger numbers the completed topic groups of **one conversation**. Hiding a group tells later model requests for that same conversation to skip its messages. Nothing is deleted: the full session, its database record, and its token occupancy remain.

## Use it

Click **分组 / Topics** in the conversation header. The Topic Ledger opens as a tab in DSH's native right sidebar, which can be dragged wider, docked, or collapsed. It is also available from the sidebar guide. The drawer uses a search field, visibility filters, headline counts, and single-open accordion cards: a collapsed card previews its latest gist, while the open card shows numbered gist rows with room to read. **整理新增 / Index new turns** indexes completed turns that have no number yet. The model proposes group titles, assignments, and a short gist for each new turn; the Host assigns permanent numbers. Only the titles and numbers of visible groups are offered as fixed candidates. Hidden groups are removed from the indexing input entirely.

Use **对模型隐藏 / Hide from the model** on a group. The very next model request for this session will omit every user, assistant, and tool-result message belonging to that group. The switch does not edit the visible conversation, create a new session, summarize the group, or reduce storage usage. Turn it off to make the group available again on the next request, unless DSH's compaction has replaced its messages with a summary.

The panel reports how many stored messages are currently being skipped. DSH's own context meter still measures the stored conversation and may continue to show those tokens as occupied.

Beside Index new turns is **一键隐藏 / Hide all**. One click hides every currently visible group; the button changes to **取消一键隐藏 / Cancel hide all**, and clicking it restores only that batch. A group that was hidden manually before the batch is not part of the batch and stays hidden. Manually showing or hiding a member of an active batch removes that group from the batch, so a later cancel will not override the manual choice. The batch membership is persisted in the ledger.

You can rename groups and move whole turns to another group. These manual corrections do not call a model. The model has no tool to hide or restore groups.

## Important limits

Hiding is a request policy, not deletion or access control. An in-flight request or reply cannot be changed. Files and tool side effects from earlier turns remain. Other visible answers may mention a hidden topic. Tools that independently read the database, and context injected outside the normal message list, are outside this filter.

Compaction can merge several turns into one summary. A summary checkpoint that shadows a hidden event is omitted as a whole from later requests because it cannot be split safely; some visible information may disappear from the request with it. Compaction requests made while groups are hidden are themselves filtered, so the summarizer does not read hidden groups.

## Implementation

The original session log is never modified. The Host filters the message list at DSH's `llm/stream` request boundary, using durable message IDs resolved from the hidden turn ranges. The frozen DSH request is cloned for dispatch; the plugin does not patch DSH files or register a model tool.

DSH treats loop-built requests as read-only and derived solely from the log. This plugin intentionally re-dispatches a filtered request, so stock replay and audit views that do not know the ledger show the full conversation, not the filtered provider view. Recheck this integration when upgrading DSH.

The ledger stores group titles, hide flags, turn references, fingerprints, gists, and session links in local DSH storage. Full source text stays in the session log. Content goes to the indexing model only when the user starts indexing. Hiding and restoring make no model call. There is no telemetry.
