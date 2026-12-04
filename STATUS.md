# Project Status

**Last updated:** 2026-12-04  
**Repository:** `kalashgit/Offline_Library`  
**Default branch:** `main`  
**Working branch:** `claude/ecstatic-hawking-9pcex1`

## Current state

- Static PWA implemented: shelf, search, reader, chapters, theme/text size, saved position, service worker, per-book offline save.
- Offline read-along implemented with **Piper** (open-source neural TTS, on-device WASM) as primary engine and device `speechSynthesis` as secondary. Sentence highlight + auto-scroll, play/pause/stop, prev/next, 0.75–2×, auto-continue to next chapter.
- Verified in headless Chromium: voice install, synthesis (~4× real time, `en_US-amy-low`), highlight progression, resume, and full offline reload. **Not yet run on an iPhone.**
- Personal PDF import implemented (IndexedDB only, pdf.js text extraction, chapter detection from outline, OCR-required state). Verified in headless Chromium: import, sections, read-along, offline resume, delete, zero upload requests.
- Batch B01 researched: 9 purchase-required, 1 author free-download lead (Work the System – verify on device, personal import only).

## Completion metrics

| Area | State |
|---|---:|
| Supplied book records imported | 200 / 200 |
| Research sources verified | 10 / 200 |
| Titles with official free full text | 1 lead (unconfirmed) |
| Real book packages ready | 0 |
| App implementation | APP-01..07 done |
| Desktop TTS + offline tests | Pass |
| iOS offline TTS tests | Not run |
| PDF import | IMP-01,02,04,05,06 done (desktop); IMP-03 iPhone pending |

## Current blockers / risks

1. iPhone gate (TTS-01..03, APP-08) needs the real device: WASM SIMD needs iOS 16.4+; check memory with a 63 MB medium voice.
2. Voice download comes from huggingface.co on first install; after that everything is offline.
3. Most of the 200 titles are in copyright with no lawful free PDF. The route for them is buy/borrow → import a personal copy (IMP-01..06) — never committed to Git.

## Next action

1. On iPhone: open the deployed Pages URL in Safari → Settings ⚙︎ → Install voice → Add to Home Screen → Airplane Mode → play sample book. Record results in ADR-001 (TTS-01..03, TTS-05).
2. On iPhone: import a text PDF from Files, play it, close the app, reopen in Airplane Mode (IMP-03, IMP-06).
3. Continue BOOK-02 research in parallel.
