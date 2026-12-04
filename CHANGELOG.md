# Changelog

## 2026-12-04 — First real book: Scientific Advertising (BOOK-21)
- Claude C. Hopkins, *Scientific Advertising* (1923, public domain) packaged as `library/books/scientific-advertising/`: 21 chapters, ~20.5k words.
- Source: archive.org retyped edition; `tools/sources/prep_scientific_advertising.py` keeps only the 1923 text (retyper title page, running header/footer, contact details and product catalogue removed). The source PDF is not stored in the repo.
- Provenance and hashes in `library/books/scientific-advertising/SOURCE.md`; catalog row B17 #161 marked DONE.
- Tested in Chromium: shelf card, 21-chapter list, Piper read-along, offline reopen after save.

## 2026-12-04 — Catalog triage, ingestion tools, CI, deploy docs
- BOOK-02 researched (10/10 in copyright; legal free routes recorded).
- Copyright triage for all remaining 180 titles; Scientific Advertising (1923) identified as public domain → ingestion pilot candidate.
- `tools/ingest_text.py` (PD/open text → runtime package with provenance) and `tools/validate_library.py`; GitHub Actions `validate` workflow.
- ADR-003 records Piper as the engine (merged owner's handoff brief from PR #5).
- `docs/DEPLOY.md` (hosting options for a private repo) and `docs/IPHONE_TEST_CHECKLIST.md`.

## 2026-12-04 — On-device OCR for scanned PDFs (IMP-08)
- Scanned imports show "Make readable (OCR)". Pages are rendered with pdf.js and recognized by tesseract.js (WASM) in a worker; nothing is uploaded.
- One-time ~15 MB engine + English model download, then cached (`offline-library-ocr-v1`) and served offline by the service worker.
- Resumable: each page is saved as it finishes; Pause/Continue; screen wake lock while running; time-left estimate.
- OCR paragraphs use Tesseract's paragraph starts plus line-pitch gaps; header/footer removal applies to OCR text too.

## 2026-12-04 — Header/footer removal (IMP-07)
- Pages are stored as text lines; lines repeated at the top/bottom of pages (digits normalized, e.g. "Page # of #") on ≥3 pages (and ≥2% of pages) are dropped when reading. Roman/arabic bare page numbers are dropped too.
- Older imports (stored as plain text) still open unchanged.

## 2026-12-04 — Personal PDF import (IMP-01..06)
- "+ PDF" button opens the iOS Files picker; the PDF is stored in IndexedDB only (never uploaded).
- Text extracted page-by-page with vendored pdf.js (bounded memory, progress, cancel); headings, paragraphs, page numbers and hyphenation cleaned up.
- Sections come from the PDF's own outline (chapters) when present, otherwise 10-page sections.
- Imported books get the same reader + Piper read-along + saved position, and work offline.
- Scanned/image-only PDFs are detected and shown as "OCR required" instead of failing silently.
- "Original PDF" opens the stored file; "Delete from device" removes PDF, text and position.

## 2026-12-04 — App + offline neural TTS
- BOOK-01: researched Batch B01. 9/10 purchase-required (no official free full text); Work the System recorded as an author free-download lead (personal import only).
- Added the static PWA: library shelf + search, reader with chapter navigation, theme/text size, saved position (APP-01..03).
- Added open-source Piper neural TTS running on-device (ONNX Runtime Web + piper-phonemize WASM) and system-voice fallback; sentence highlight + auto-scroll, play/pause/stop, prev/next, 0.75–2× (APP-04/05).
- Added service worker: shell precache, per-book complete offline save, offline voice serving (APP-06/07).

## 2026-12-03 — Repository system foundation
- Added unified product/technical specification incorporating the mobile PWA build plan and offline PDF/TTS requirements.
- Added phased roadmap, task ledger, status, backlog and agent handoff rules.
- Preserved the 200-book source CSV and created a 20-batch research queue.
- Added strict JSON schemas and an original two-chapter sample fixture.
- Added offline TTS and content-rights decision records.
- No application runtime code has been implemented in this change.
