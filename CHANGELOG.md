# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-01

### Added

- Local-first git reader: parses `git log`/`git show` into a `Commit` object (message, author, files, diff stats)
- Structured card generator: Why / What / Proof sections from the commit message + diff, with a template fallback for unstructured messages
- Commit-message linter: score (0–100), issues, and suggestions (missing Why/What/Proof, missing conventional type prefix, missing issue/PR ref, long subject, thin body)
- Shareable output: SVG card, PNG render (via sharp, optional), and Markdown snippet
- CLI (`commitcard <sha>`) with `--out`, `--lint`, `--no-png`, `--web`, and `--port` flags
- Local web preview server on `127.0.0.1` (default port 4173, configurable via `--port` or `PORT`)
- Friendly CLI errors (e.g. `commit not found: <sha>`) with exit code 1
- Framework-agnostic `commitcard-core` package separate from the CLI, ready to be wrapped as a VS Code extension
- Test suite (vitest) covering core and CLI
