# Project Status

**Last updated:** 2026-12-04  
**Repository:** `kalashgit/Offline_Library`  
**Default branch:** `main`  
**Working branch:** `claude/ecstatic-hawking-9pcex1`

## Current state

- **App:** static PWA – shelf, search, reader, chapters, theme/text size, saved position, service worker, per-book offline save.
- **TTS (ADR-003):** Piper open-source neural voice on-device (WASM); system voices secondary. Sentence highlight + auto-scroll, play/pause/stop, prev/next, 0.75–2×, auto-continue.
- **Personal PDFs:** import from Files → IndexedDB only; text extraction (pdf.js), chapters from PDF outline, header/footer/page-number removal, OCR for scanned PDFs (tesseract.js, resumable).
- **Tooling:** `tools/ingest_text.py` (rights-cleared text → package), `tools/validate_library.py`, CI workflow.
- **Verified in headless Chromium:** voice install, synthesis (~4× real time), read-along, resume, full offline reload, PDF import, header removal, OCR pause/resume offline, zero upload requests. **Nothing has been run on an iPhone yet.**
- **Catalog:** B01–B02 fully researched (20 titles). B03–B20 copyright-triaged (180 titles): 1 public-domain title (Scientific Advertising), 2 official-free leads, rest in copyright.

## Completion metrics

| Area | State |
|---|---:|
| Titles fully researched | 20 / 200 |
| Titles copyright-triaged | 200 / 200 |
| Public-domain titles (packageable) | 1 (Scientific Advertising) |
| Official free full-text leads | 2 (Work the System, Reinventing Organizations) |
| Real book packages in app | 0 (pilot blocked on network) |
| App tasks APP-01..07 | Done |
| PDF import IMP-01..08 | Done (desktop) |
| iPhone acceptance | Not run |
| Deployed URL | None yet (private repo – see docs/DEPLOY.md) |

## Blockers

1. **iPhone tests** – need the device: `docs/IPHONE_TEST_CHECKLIST.md`.
2. **Hosting** – private repo cannot use free GitHub Pages: choose an option in `docs/DEPLOY.md`.
3. **Pilot book text** – network now allows Gutenberg/Wikisource/Fadedpage (environment `Offline_Library`), but Gutenberg answers HTTP 503 to automated requests and the other two do not host *Scientific Advertising*. A manually downloaded public-domain text file unblocks BOOK-21.
4. **Copyright** – 197/200 titles are in copyright with no redistributable copy; route = buy/borrow → personal import.

## Next action

1. Merge to `main`, deploy (docs/DEPLOY.md), run the iPhone checklist.
2. Allow PD library hosts → run BOOK-21 pilot (Scientific Advertising) into the app.
3. Continue per-title official-source searches B03 → B20.
