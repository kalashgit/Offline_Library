# Offline Library — Product & Technical Specification

**Status:** Baseline specification  
**Version:** 1.2  
**Product type:** Personal, offline-first reading and listen-along PWA  
**Primary device:** iPhone / iOS Safari Home Screen  
**Repository:** `kalashgit/Offline_Library`

## 1. Product purpose

Build a very simple personal library that lets the user open a shelf, choose a book, read it, or listen while following the text. The core library must remain usable without an internet connection once the app shell and the selected book package have been saved.

The project is personal infrastructure, not a commercial platform. Optimize in this order:

**OFFLINE → RELIABLE → SIMPLE → FAST → CLEAN → FEATURES**

## 2. Non-negotiable constraints

- Target operating cost: €0/month using GitHub and device-local browser storage.
- Mobile-first, especially iPhone Home Screen installation through Safari.
- Vanilla HTML, CSS and browser JavaScript; no Node.js, npm, Vite, Webpack, React, hosted runtime, or mandatory build step.
- No login, backend, hosted database, paid API, AI API, analytics, ads, social feed, or user tracking.
- No book text, user PDF, reading history, voice data, or personal data is uploaded from the device.
- No external CDN or network dependency during reading or listening.
- All app and book paths must work under a GitHub Pages project subpath; use relative URLs.
- Implement one small task/slice at a time. Every change updates the ledger and status.

## 3. Core user experience

1. Open the installed app and see the library shelf.
2. Search or browse the books.
3. Tap a book to open the reader.
4. Read normally, or press Play to hear the text while the current sentence/paragraph is highlighted and brought into view.
5. Pause, resume, move between text segments, adjust reading speed, and return to the shelf.
6. Reopen the app and continue from the saved reading position.

Keep the interface calm and distraction-free: strong typography, generous spacing, readable line length, simple book cards, clear empty/loading/error states, and tap targets of at least 48 px.

## 4. Core product requirements

### 4.1 Library shelf

- Display title, author, optional cover/colour, and offline-ready status.
- Search locally by title and author.
- Allow sort and category filtering where useful.
- Show a clear Add/Import action for personal PDFs.
- Only books that are actually available to the app should appear as ready-to-open titles.
- A title in the 200-book research queue is not automatically an installed library book.

### 4.2 Reader

- Support chapter/section navigation for pre-processed text packages.
- Support readable typography, adjustable text size, light/dark theme, and back-to-library navigation.
- Preserve the last opened book, chapter/section, and approximate text position.
- Restore progress after closing/reopening.
- For imported PDFs, preserve the PDF file and last page/position locally where the browser permits.

### 4.3 Reading and listening simultaneously — core feature

The user must be able to listen while visually following the same passage.

Controls:
- Play / Pause / Stop.
- Previous and next sentence or paragraph.
- Playback speed: 0.75×, 1×, 1.25×, 1.5× and 2×.
- Voice selection when more than one suitable offline voice is available.
- Volume remains under normal device controls.
- Optional sleep timer can be added after the core experience is stable.

Synchronization:
- Split extracted text into stable sentence/paragraph segments.
- Highlight the segment currently being spoken.
- Automatically scroll the active segment into view.
- Resume from the saved segment/offset as closely as possible.
- Allow highlighting to be disabled without stopping speech.
- Recorded audio requires timing/segment metadata; a single un-timed audio file must not pretend to provide sentence-accurate synchronization.

Offline guarantee:
- No cloud TTS, paid API, remote text processing, or network connection during playback.
- Browser `speechSynthesis` is a candidate device-local engine, not an automatic guarantee. The selected voice must be proven to work in Airplane Mode on the target iPhone/PWA.
- A voice marked as local by the browser is useful evidence, but it does not replace the real-device offline test.
- If the system voice path is unreliable, evaluate a locally bundled TTS engine/voice model or licensed pre-rendered audio. Any bundled engine must pass iPhone storage, startup, memory, performance, and licence checks before adoption.
- The UI must clearly identify which playback path is active and clearly report when offline speech is unavailable.

### 4.4 PDF import and personal local library

- Allow the user to select/import a PDF from the iOS Files picker.
- Store the selected PDF and metadata locally in IndexedDB; never upload it.
- Store reading progress and user metadata locally.
- Text-based PDFs are the first supported TTS input.
- Scanned/image-only PDFs require OCR before synchronized reading/listening; when OCR is not available, show an explicit “text extraction/OCR required” state rather than silently failing.
- Do not require a cloud OCR service. Any OCR engine must be local or performed as an explicit upstream preparation step.

## 5. Two content tracks

The app separates the **research queue** from the **runtime library**.

### Track A — Curated, redistributable packages

- Source files are pre-processed into clean UTF-8 chapter text, metadata, and optional audio.
- Only public-domain material, open-licensed material, or material with explicit redistribution permission may be committed and served as a curated package.
- Each chapter has a text path and optional audio path.
- Audio/text packages are cached deliberately, per book, rather than automatically downloading all 200 books.
- The runtime catalog (`library/manifest.json`) lists only valid packages that passed legal, processing, and QA gates.

### Track B — User-imported personal PDFs

- A user may import a PDF they are entitled to use.
- The file, extracted text, and reading state stay in device-local storage.
- This is not a route for redistributing the PDF to other users or publishing it through GitHub Pages.
- Local import and offline persistence must be tested on iOS Safari/PWA, including storage errors and quota handling.

### Research queue

- The 200-book list is an acquisition/research backlog, not proof that all titles have free, authorized PDFs.
- Preserve the supplied rank, title, author, category, priority reading order, and key capability.
- Research exact editions and official sources. Never silently substitute a related title or edition.
- A “free to read” preview is not the same as a downloadable full text or a redistribution licence.

## 6. Book processing contract

For each candidate book, record:

- Exact title and author match.
- Edition, year, publisher and ISBN/identifier when available.
- Official source page and direct file URL (if offered).
- Access type: open licence, public domain, explicit author/publisher permission, free read-only, purchase required, third-party-only lead, or not found.
- Rights evidence URL and a concise note describing what the licence permits.
- Last verification date.
- PDF properties: text-based or scanned, page count, file size, language.
- Processing state: downloaded, extracted, OCR needed, chapter-chunked, audio prepared, QA passed.
- Final decision: include as a curated package, keep as a source link only, support as a user import, or exclude.

Research priority:
1. Official publisher or author source.
2. Official open-access / institutional repository with explicit reuse terms.
3. Verified public-domain edition.
4. Third-party websites may be used only as discovery leads; they are not final approval sources unless provenance and rights can be independently established.

Do not bypass paywalls, DRM, logins, access controls, or download restrictions. If no lawful full text is established, mark the title `NOT_FOUND` or `PURCHASE_REQUIRED` and record the closest legitimate route.

## 7. Static PWA architecture

### Runtime files (planned)

- `index.html` — mobile-first shell, library and reader views.
- `styles.css` — minimal responsive styling and reader/audio states.
- `app.js` — catalog, reader, playback, local state and offline-save orchestration.
- `sw.js` — app-shell and deliberate book-package caching.
- `manifest.webmanifest` — install metadata and relative scope/start URL.
- `icons/` — app icons.
- `library/manifest.json` — runtime catalog of packaged books.
- `library/books/<book-id>/meta.json` — book/chapter metadata.
- `library/books/<book-id>/text/chXX.txt` — clean chapter text.
- `library/books/<book-id>/audio/` — optional licensed/prepared audio segments.

Keep the simple flat runtime layout described in the Master Build Plan. Do not introduce a framework or build pipeline.

### Browser storage responsibilities

- **Cache Storage + Service Worker:** static app shell and explicitly saved curated packages.
- **IndexedDB:** imported PDF blobs, extracted local text if needed, local metadata, bookmarks/position and other user library records.
- **localStorage:** small preferences only (theme, font size, selected view), not large PDFs or audio.

### Offline caching

- App shell is cached on install/first successful service-worker install.
- Each curated book has an explicit “Save Offline” / “Remove Offline” control.
- Download all required metadata, chapter text, and optional audio before marking a book “Offline Ready”.
- Do not mark a partially cached book as ready.
- Handle quota failures, missing files, stale cache versions, and interrupted downloads clearly.
- Verify reading and TTS in Airplane Mode, not just while online.

## 8. Data contracts and path rules

The strict schemas in `library/schema/` are authoritative:
- `library-manifest.schema.json`
- `book-meta.schema.json`

Use the exact field names and types. Avoid unreviewed schema drift, especially `audioPath`, `textPath`, `hasAudio`, `totalChapters`, and `estimatedSizeKb`.

All URLs must be relative (`./library/...`, `./sw.js`, `./`). Never assume the site is hosted at the domain root.

## 9. GitHub and deployment constraints

- GitHub repository is the source of truth for code, documentation, catalog metadata, task ledger, and approved static packages.
- GitHub Pages may host the static app shell. A Pages site is publicly reachable even when its source repository is private; never assume private-repo visibility protects deployed files.
- Keep private user imports and any unlicensed book material out of Git, Releases, Pages and Actions artifacts.
- GitHub Pages currently documents a 1 GB published-site maximum, a recommended 1 GB source-repository limit, and a soft 100 GB/month bandwidth limit. Keep packages small and cache books on demand.
- Do not store large audio for all 200 books by default. Prefer verified local TTS first; use pre-rendered audio selectively when permitted and justified.

## 10. Mobile and resource constraints

- iPhone-first; avoid long blocking tasks and memory spikes.
- Process and speak text in small segments, not a whole book in one utterance or in-memory buffer.
- Use incremental/chunked fetch and cache writes where possible.
- Provide progress and cancellation for imports and offline downloads.
- Handle IndexedDB/Cache Storage quota errors gracefully.
- Avoid relying on background playback, screen-lock behavior, or uninterrupted long utterances until tested on actual target devices.

## 11. Testing requirements

Every implementation slice adds focused tests or a reproducible manual test checklist.

Required device tests:
- iOS Safari browser and Home Screen installed PWA.
- App shell opens offline after first installation.
- Saved curated book opens in Airplane Mode.
- Imported local PDF reopens after app restart and device restart where practical.
- Text extraction works on representative text PDFs.
- Scanned PDF correctly reports OCR requirement.
- TTS starts, pauses, resumes, stops, changes speed and moves between segments.
- Active spoken sentence/paragraph is highlighted and auto-scrolled.
- The selected voice genuinely works offline in Airplane Mode.
- Reopening resumes close to the last saved location.
- No book text or PDF is transmitted to a server during reading or listening.

## 12. Acceptance definition

The project is complete only when:
- A user can install the PWA on iPhone Home Screen.
- The app shell opens without internet after installation.
- The user can browse and search the library.
- A saved book opens and reads offline.
- The user can listen to the book while following synchronized highlighted text, offline.
- Playback speed and pause/resume work.
- Reading progress persists.
- User-imported PDFs remain local and can be reopened offline.
- Unsupported/scanned PDFs report their limitations honestly.
- No login, backend, paid service, AI API, tracking, or recurring cost is required.
- The GitHub task/status documents make the next small task obvious to another coding agent.

## 13. Guiding rule

Do not build the 200-book ingestion pipeline at scale before one representative book passes the complete text, read-along, offline-cache and iPhone acceptance path.
