# Claude Execution Checklist

Use this as the live agent checklist. Keep it synchronized with `TASKS.md` and `STATUS.md`.

## Phase 1 — Establish the baseline
- [ ] Read all project documents listed in `CLAUDE_START_HERE.md`.
- [ ] Inspect git history/issues for any previously selected open-source TTS engine/model.
- [ ] Confirm the current branch and repository status; work on a dedicated branch.
- [ ] Report any mismatch between the catalogue, batch CSVs and original 200-title list.

## Phase 2 — Build the book pipeline
- [ ] Define/reuse a reproducible PDF download, integrity-check, metadata and text-extraction workflow.
- [ ] Complete B01 (10 titles), including source and rights evidence.
- [ ] Complete B02–B20 in order, committing each batch separately.
- [ ] Only commit full PDF files where redistribution permission is explicitly established.
- [ ] Add only QA-passed, rights-cleared packages to `library/manifest.json`.

## Phase 3 — Implement open-source offline TTS
- [ ] Record the selected open-source engine and voice model in ADR-003.
- [ ] Prove offline playback on a real iPhone Home Screen PWA.
- [ ] Implement chunked TTS, synchronized highlighting, auto-scroll and controls.
- [ ] Add persistence, error states and OCR-needed reporting.
- [ ] Test Airplane Mode after full app relaunch and model installation.

## Phase 4 — Integrate and validate
- [ ] Connect the book packages and personal PDF import to the reader.
- [ ] Test offline reading and TTS with a rights-cleared sample book.
- [ ] Test a personally imported PDF without uploading it.
- [ ] Verify GitHub Pages project-subpath paths and service-worker caching.
- [ ] Update documentation, changelog, task ledger and pull request with evidence.

## Agent rule

Do not mark work complete because a task was attempted. Completion requires committed output, reproducible test evidence and updated status.
