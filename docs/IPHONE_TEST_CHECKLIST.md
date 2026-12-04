# iPhone acceptance checklist (TTS-01..03, IMP-03, IMP-06, IMP-09, APP-08, BOOK-22)

Record: iPhone model, iOS version, date. Copy results into `STATUS.md` and ADR-001/ADR-003.

## 1. Install (online)
- [ ] Open the deployed URL in **Safari**. Library shelf shows the sample book.
- [ ] ⚙︎ → Voice engine → Piper → *Install voice* (Lessac). Progress bar completes; status says "Works in Airplane Mode". Note time taken.
- [ ] ⚙︎ → *Test voice* speaks.
- [ ] Note the listed **System voices** and which say "local" (TTS-01).
- [ ] Share → **Add to Home Screen**. Open from the Home Screen icon.

## 2. Offline read-along (TTS-02/03, APP-08)
- [ ] Turn on **Airplane Mode**. Swipe the app away and reopen it from the Home Screen.
- [ ] Open the sample book → ▶. Speech starts; the spoken sentence is highlighted and scrolls into view. Time to first audio: ____ s.
- [ ] Pause / play, ⏮ / ⏭, speed 0.75× → 2×, stop. All work.
- [ ] Let it run into chapter 2 (auto-continue).
- [ ] Close the app, reopen → it resumes at the same sentence.
- [ ] Lock the screen while playing: does audio continue? (record; not required)

## 3. Personal PDF (IMP-03, IMP-06)
- [ ] Online or offline: tap **＋ PDF**, pick a text PDF from Files. Import completes with page count.
- [ ] Open it; chapters/sections listed; headers/page numbers not read aloud.
- [ ] Play with Piper; highlight follows.
- [ ] Airplane Mode + restart the phone → reopen app → book still on the shelf, resumes position.
- [ ] *Original PDF* opens the file.

## 4. Scanned PDF + OCR (IMP-09)
- [ ] Import a scanned PDF → badge "Scanned – OCR required".
- [ ] Open → *Make readable (OCR)* (first time needs internet for the ~15 MB engine). Note seconds per page: ____.
- [ ] Pause, close app, reopen → *Continue making readable* resumes from the saved page.
- [ ] Finished book reads aloud with highlighting.

## 5. Storage
- [ ] ⚙︎ → Offline shows storage used and "Persistent storage ✓" (if iOS grants it).
- [ ] Note any "Not enough storage" message.
