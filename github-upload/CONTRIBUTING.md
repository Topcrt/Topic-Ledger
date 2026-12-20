# Contributing to Topic Ledger

Thanks for helping improve Topic Ledger. Issues and pull requests are welcome.

## Before opening an issue

- Say which DSH version, operating system, and Topic Ledger version you use.
- Describe the expected behavior and the observed behavior.
- Prefer a minimal synthetic example over a real conversation. Remove API keys, personal data, session files, and any private transcript before posting logs or screenshots.
- For a request-filtering bug, say whether the affected messages came directly from the session log or from a DSH compaction checkpoint.

Please do not report security-sensitive problems in a public issue. See [SECURITY.md](SECURITY.md).

## Development setup

You need Node.js and pnpm. The repository pins the pnpm version in `package.json`.

```sh
pnpm install
pnpm check
pnpm test
pnpm build
```

`pnpm test` uses only synthetic conversations and a fake model service. Do not add live API keys or real transcripts to the repository or its tests.

## What to keep in mind

- The session log is the durable source of truth for conversation content. Hidden-group filtering must not delete or rewrite it.
- Hidden state and group metadata belong in the local `topic_ledger` storage domain, not in synthetic session event types.
- Group numbers are permanent. Do not renumber existing groups or let the indexing model allocate numbers.
- Hidden groups must be absent from later indexing input and from any request that carries model context. A filter test should assert the actual final provider request, not only the UI state.
- Preserve message integrity: a hidden turn's user, assistant, and tool-result messages stay together.
- UI changes should use DSH theme tokens, be keyboard accessible, and keep both Chinese and English text in sync.
- `index.js` and `client.js` are build artifacts but are tracked so that a local clone can be used without a separate build step after release. Run `pnpm build` before committing source changes that affect them.

## Pull requests

1. Keep the change focused and explain the user-visible reason in the PR description.
2. Add or update tests when behavior changes.
3. Run `pnpm check`, `pnpm test`, and `pnpm build`.
4. If you changed a DSH integration point, state the DSH version you verified and what behavior you could not verify.

No contributor license agreement is required. Contributions are accepted under the repository's MIT license.
