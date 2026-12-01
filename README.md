# CommitCard

**Turn any local git commit into a shareable, readable card that explains why it changed, what changed, and the proof — without leaving the terminal.**

![CommitCard desktop preview](docs/screenshots/desktop.png)

![CommitCard mobile preview](docs/screenshots/mobile.png)

Local-first: reads `git log`/`git show` directly. No network, no API keys, no accounts.

## Why CommitCard?

Commits are where the reasoning lives, but most tools only show the diff. CommitCard makes a commit as legible as a changelog entry:

| Tool | What it does | What it misses |
| --- | --- | --- |
| [dalezak/github-commit-to-trello-card](https://github.com/dalezak/github-commit-to-trello-card) | Attaches commits to Trello cards | No structured why/what/proof, no local-first rendering, no shareable visual card |
| [aurorascharff/cronotype](https://github.com/aurorascharff/cronotype) | Profile-level personality archetype | Not per-commit; no proof or why/what breakdown |
| [PenguinMod/PenguinMod-BasicApi](https://github.com/PenguinMod/PenguinMod-BasicApi) | Site-status cards | Not commit-level; no local generation |
| [dpklinge/CommitmentCardsMod](https://github.com/dpklinge/CommitmentCardsMod) / [ChaoticBrain-Dead/First-Commit](https://github.com/ChaoticBrain-Dead/First-Commit) | Unrelated domains | No commit-card concept |
| [leereilly/emoji](https://github.com/leereilly/emoji) | Emoji reference | Not a commit tool |

CommitCard gives you a structured **Why / What / Proof** card per commit — with diff stats, changed files, test/CI hints, and linked issue/PR — rendered as SVG/PNG plus a Markdown snippet, generated entirely offline.

## Features

- **Local-first** — reads `git log`/`git show` directly; no network or API keys
- **Structured card** — Why / What / Proof sections generated from the commit message + diff
- **Auto-extracted proof** — diff stats, changed files, test/CI hints, linked issue/PR
- **Shareable output** — PNG/SVG card plus a Markdown snippet for PRs, Slack, README
- **CLI + local web preview** — `commitcard <sha>` and a tiny localhost server
- **Commit-message linter** — flags missing why/proof, suggests a template, scores 0–100
- **Deterministic, offline, testable** — framework-agnostic core separate from UI

## Install

```sh
git clone <this repo>
cd commitcard
npm install
npm run build
```

This is an npm workspaces monorepo:

- `packages/commitcard-core` — framework-agnostic TypeScript library (git reader, card builder, linter, renderers, local server)
- `packages/commitcard-cli` — thin CLI wrapper (`commitcard` bin)

## Usage

### CLI

```sh
# Render HEAD (default)
npx commitcard

# Render a specific commit
npx commitcard <sha>

# Write outputs to a directory
npx commitcard <sha> --out ./cards

# Print only the commit-message lint report (files are still written)
npx commitcard <sha> --lint

# Skip PNG rendering (SVG + Markdown only)
npx commitcard <sha> --no-png

# Start a local web preview after generating
npx commitcard <sha> --web

# Use a specific port (default: 4173; env PORT overrides)
npx commitcard <sha> --web --port 8080
```

Outputs (written to `--out`, default cwd):

- `commitcard-<shortSha>.md` — Markdown snippet for PRs, Slack, README
- `commitcard-<shortSha>.svg` — shareable SVG card
- `commitcard-<shortSha>.png` — PNG render of the card (via sharp; skipped with `--no-png` or if sharp is unavailable)

### Web preview

`--web` starts a tiny localhost server (no external services) on `127.0.0.1`, default port **4173** (override with `--port <n>` or the `PORT` env var). If the port is in use, the CLI exits 1 with a friendly message. Routes:

- `/` — HTML page with the inline SVG card, Markdown, and optional lint score
- `/card.svg` — the SVG card
- `/card.md` — the Markdown snippet

Press Ctrl+C to stop.

### Library (commitcard-core)

```ts
import { readCommit, buildCard, lintCommit, renderMarkdown, renderSvg, renderPng, startCardServer } from "commitcard-core";

const commit = await readCommit("HEAD");
const card = buildCard(commit);
const markdown = renderMarkdown(card);
const svg = renderSvg(card);
await renderPng(card, "card.png");
const lint = lintCommit(commit); // { score, issues, suggestions }
```

## Commit message format

Structured messages produce the richest cards:

```
feat(auth): add token refresh

Why: users were logged out mid-session
What: added refresh-token flow in the auth middleware
Proof: 12 tests pass; closes #123
```

If the message lacks these sections, the card falls back to the raw subject/body and diff stats. Run `commitcard <sha> --lint` to get a score (0–100), issues, and suggestions (missing Why/What/Proof, missing conventional type prefix, missing issue/PR ref, long subject, thin body).

## Tests

```sh
npm test
```

Runs vitest across both workspaces (core + CLI).

## VS Code plugin

The core logic lives in `commitcard-core`, a framework-agnostic package. A VS Code extension is a thin wrapper:

1. Add `commitcard-core` as a dependency of the extension.
2. In the extension's activation code, call `readCommit(sha)` + `buildCard(commit)` + `renderSvg(card)` (and optionally `lintCommit`).
3. Render the SVG/HTML in a webview (e.g. a `WebviewPanel` or an inline preview) — the same `renderHtml` from `commitcard-core` can be reused.
4. Expose commands like `commitcard.previewCard` and `commitcard.lintCommit`.

No changes to the core are needed; the CLI and web app already consume the same API.

## License

MIT
