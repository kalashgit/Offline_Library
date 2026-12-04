# Task Ledger

This is the canonical implementation checklist. Keep tasks small and ordered. `[x]` means completed in the current setup branch; it does not mean the branch has been merged into `main`.

## SYS — Repository and intake foundation

- [x] SYS-01 Identify the canonical repo and create a setup branch without changing `main`.
- [x] SYS-02 Preserve all 200 supplied book records and their original fields.
- [x] SYS-03 Add a 200-title research queue with batch IDs and unverified status fields.
- [x] SYS-04 Separate research queue from the runtime app manifest.
- [x] SYS-05 Define content-rights, source-verification and storage rules.
- [x] SYS-06 Define core offline read-along/TTS requirements and decision gate.
- [x] SYS-07 Add strict runtime JSON schemas and an original two-chapter sample fixture.
- [ ] SYS-08 Review and merge the project-system PR into `main`.

## TTS — Offline speech feasibility

- [ ] TTS-01 Test `speechSynthesis` voice enumeration and `localService` on the target iPhone.
- [ ] TTS-02 Prove selected voice works in Airplane Mode in Safari.
- [ ] TTS-03 Repeat test from Home Screen installed PWA.
- [x] TTS-04 Test segmentation, pause/resume, speed, previous/next and text highlight. (desktop Chromium; repeat on iPhone in TTS-03)
- [ ] TTS-05 Record results and decide: device-local Web Speech, bundled local engine, or licensed pre-rendered audio. (Piper bundled engine implemented as primary; confirm after TTS-01..03)

## APP — Core PWA

- [x] APP-01 Implement the static app shell and relative-path-safe manifest.
- [x] APP-02 Implement library shelf and runtime catalog loading.
- [x] APP-03 Implement text reader, chapter navigation and reading-state persistence.
- [x] APP-04 Implement read-along player from the selected TTS decision.
- [x] APP-05 Implement sentence/paragraph highlight and synchronized scrolling.
- [x] APP-06 Implement Service Worker shell caching and version cleanup.
- [x] APP-07 Implement deliberate per-book offline caching and complete-package checks.
- [ ] APP-08 Complete iPhone Airplane Mode acceptance tests.

## IMPORT — User-owned local PDFs

- [x] IMP-01 Add PDF file picker using the iOS Files interface.
- [x] IMP-02 Store PDF blobs and metadata in IndexedDB only.
- [ ] IMP-03 Validate PDF reader/rendering approach on iPhone. (Approach: reflowed extracted text + "Original PDF" opens the stored file in the native viewer; desktop-tested, iPhone pending)
- [x] IMP-04 Extract text from digital PDFs in a bounded-memory way.
- [x] IMP-05 Show an explicit OCR-required state for scanned/image-only PDFs.
- [x] IMP-06 Persist local PDF reading position and validate offline reopen. (desktop Chromium; repeat on iPhone)

- [x] IMP-07 Remove repeated running headers/footers and page numbers from extracted text.
- [ ] IMP-08 On-device OCR for scanned PDFs (tesseract.js, resumable, per-page storage).
- [ ] IMP-09 OCR on iPhone: speed, memory, screen-lock behaviour.

## BOOKS — 200-title research and ingestion

- [x] BOOK-01 Research Batch B01 (10 titles: first 10 in priority reading order).
- [ ] BOOK-02 Research Batch B02 (remaining 2 priority titles + next 8 by source rank).
- [ ] BOOK-03 Research Batch B03.
- [ ] BOOK-04 Research Batch B04.
- [ ] BOOK-05 Research Batch B05.
- [ ] BOOK-06 Research Batch B06.
- [ ] BOOK-07 Research Batch B07.
- [ ] BOOK-08 Research Batch B08.
- [ ] BOOK-09 Research Batch B09.
- [ ] BOOK-10 Research Batch B10.
- [ ] BOOK-11 Research Batch B11.
- [ ] BOOK-12 Research Batch B12.
- [ ] BOOK-13 Research Batch B13.
- [ ] BOOK-14 Research Batch B14.
- [ ] BOOK-15 Research Batch B15.
- [ ] BOOK-16 Research Batch B16.
- [ ] BOOK-17 Research Batch B17.
- [ ] BOOK-18 Research Batch B18.
- [ ] BOOK-19 Research Batch B19.
- [ ] BOOK-20 Research Batch B20.
- [ ] BOOK-21 Process one rights-cleared title end-to-end as the ingestion pilot.
- [ ] BOOK-22 Validate the pilot package on iPhone offline before scaling.

## Agent completion checklist

For every task:
1. Read `SPEC.md`, `ROADMAP.md`, this file, and `STATUS.md`.
2. Work only on the assigned task; do not start future slices.
3. Inspect the current repository before editing.
4. Make the smallest complete change; do not introduce a framework or dependency.
5. Test the changed behavior and list exact test results.
6. Update this ledger and `STATUS.md`; update the relevant decision/ingestion notes if needed.
7. Report files changed, tests, known limitations, commit SHA, and the next task.
8. Do not claim completion where a real iPhone/offline test has not been run.
