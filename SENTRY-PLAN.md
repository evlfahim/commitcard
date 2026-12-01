# CommitCard

> CommitCard turns any local git commit into a shareable, readable card that explains why it changed, what changed, and the proof (diff stats, tests, linked issue) — making commits as legible as a changelog entry without leaving the terminal.

Task: CommitCard: local-first commit card generator that turns a commit into a shareable card with why/what/proof; better than changelog by making commits readable #devtools #vscode #web _(idea from Jarvis)_

## Why it is better than what exists
- dalezak/github-commit-to-trello-card (only comments/attaches commits to Trello; no structured why/what/proof, no local-first rendering, no shareable visual card)
- aurorascharff/cronotype (profile-level archetype, not per-commit; no proof or why/what breakdown)
- PenguinMod/PenguinMod-BasicApi (site-status cards, not commit-level; no local generation)
- dpklinge/CommitmentCardsMod and ChaoticBrain-Dead/First-Commit (unrelated domains; no commit-card concept)
- leereilly/emoji (emoji reference, not a commit tool)

## Features
- Local-first: reads git log/show directly, no network or API keys required
- Structured card: Why / What / Proof sections generated from commit message + diff
- Auto-extracts proof: diff stats, changed files, test/CI hints, linked issue/PR
- Shareable output: PNG/SVG card plus Markdown snippet for PRs, Slack, README
- CLI (commitcard <sha>) and local web preview (localhost)
- Commit message lint/suggestion: flags missing why/proof and suggests a template
- VS Code extension wrapping the same core for inline card preview
- Deterministic, offline, testable core logic separate from UI

## Stack
TypeScript/Node (core library) + plain web viewer (no paid services); PNG via node-canvas or SVG fallback

## Becoming a plugin
VS Code extension: core logic lives in a framework-agnostic TypeScript package (commitcard-core); the extension is a thin wrapper that calls the CLI/API and renders the card in a webview — the same core also powers the CLI and web app

## Steps
- [x] 1. Scaffold npm package: npm init, TypeScript, vitest, and a commitcard-core/commitcard-cli split
- [x] 2. Implement git reader: parse `git log`/`git show` (via child_process or simple-git) into a Commit object with message, author, files, diff stats
- [x] 3. Write card generator: map Commit -> {why, what, proof} sections with a template fallback when the message lacks structure
- [x] 4. Add commit-message linter: detect missing why/proof, emit suggestions and a score
- [x] 5. Render shareable output: generate SVG card (and PNG via canvas/sharp) plus a Markdown snippet
- [x] 6. Build CLI: `commitcard <sha>` prints card path/Markdown; add `--web` flag
- [x] 7. Build local web preview: tiny static server serving the generated card and Markdown, no external services
- [x] 8. Add tests: fixtures of real commits (with and without structured messages) asserting why/what/proof extraction and card output
- [x] 9. Package core as a library and CLI as a thin bin; verify `npm run build` and `npm test` pass
- [x] 10. Write README: how to run the CLI/web app, how to generate a card, and how to turn it into a VS Code plugin (thin wrapper over commitcard-core)
- [x] 11. Catch git errors in the CLI and print a friendly message (e.g. 'commit not found: <sha>') before exiting 1
- [x] 12. Make --lint print only the lint report (or a clean combined output) instead of dumping the full Markdown snippet
- [x] 13. Document the web preview port behavior or bind to a fixed/configurable port (e.g. --port)
- [ ] 14. Improve the fallback card's Why section wording when the message lacks structure (e.g. 'No structured Why section; subject: ...')
