# Offline Library

A personal, offline-first mobile library for reading and listening to books while following synchronized text.

**Primary target:** iPhone Safari / Home Screen PWA  
**Cost target:** €0/month  
**Current stage:** App, offline TTS, PDF import and OCR implemented; iPhone acceptance pending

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

Runtime: `index.html`, `styles.css`, `app.js` (shelf/reader), `tts.js` + `piper-worker.js` (offline Piper TTS), `pdf-import.js` (personal PDFs), `ocr.js` (scanned PDFs), `sw.js`, `manifest.webmanifest`, `icons/`, `vendor/` (see `vendor/THIRD_PARTY_NOTICES.md`). Tools: `tools/ingest_text.py`, `tools/validate_library.py`. Deploy: `docs/DEPLOY.md`. Device test: `docs/IPHONE_TEST_CHECKLIST.md`.

## Current next step

Deploy (`docs/DEPLOY.md`) and run `docs/IPHONE_TEST_CHECKLIST.md` on the iPhone. See `STATUS.md`.
