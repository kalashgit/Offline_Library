# Offline Library

A personal, offline-first mobile library for reading and listening to books while following synchronized text.

**Primary target:** iPhone Safari / Home Screen PWA  
**Cost target:** €0/month  
**Current stage:** Repository foundation and 200-book intake system

## Start here

1. [`SPEC.md`](SPEC.md) — product requirements and architecture.
2. [`ROADMAP.md`](ROADMAP.md) — implementation slices and acceptance gates.
3. [`TASKS.md`](TASKS.md) — canonical one-task-at-a-time checklist.
4. [`STATUS.md`](STATUS.md) — current verified state and blockers.
5. [`BACKLOG.md`](BACKLOG.md) — ideas deliberately deferred.
6. [`docs/BOOK_INGESTION_PIPELINE.md`](docs/BOOK_INGESTION_PIPELINE.md) — research and processing workflow for 200 titles.
7. [`docs/decisions/ADR-001-offline-tts.md`](docs/decisions/ADR-001-offline-tts.md) — offline text-to-speech decision gate.
8. [`docs/decisions/ADR-002-book-rights-and-storage.md`](docs/decisions/ADR-002-book-rights-and-storage.md) — sourcing, rights and storage rules.
9. [`AGENT_HANDOFF.md`](AGENT_HANDOFF.md) — instructions for coding agents.

## Non-negotiables

- Offline reading and offline read-along speech are core requirements.
- No account, backend, paid API, AI API, analytics, ads or recurring infrastructure cost.
- Personal PDF imports stay in device-local storage and are never uploaded.
- The research queue is not the app's runtime catalog.
- Only rights-cleared, QA-passed book packages may enter `library/manifest.json`.
- Build in small slices; update the task ledger and status after each slice.

## Repository layout

```text
.
├── README.md
├── SPEC.md
├── ROADMAP.md
├── TASKS.md
├── STATUS.md
├── BACKLOG.md
├── AGENT_HANDOFF.md
├── CHANGELOG.md
├── docs/
│   ├── BOOK_INGESTION_PIPELINE.md
│   └── decisions/
├── catalog/
│   ├── source/
│   └── batches/ (B01.csv … B20.csv)
└── library/
    ├── manifest.json
    ├── schema/
    └── books/sample-book-01/
```

The application runtime files (`index.html`, `styles.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icons/`) are added in the implementation slices, not pre-emptively.

## Current next step

Complete `TTS-01` to `TTS-05`: prove a device-local voice works offline in the actual iPhone Home Screen PWA before locking the speech engine.
