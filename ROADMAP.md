# Roadmap & Implementation Slices

The project is implemented in small, testable slices. Each slice must end with complete files, a device/manual test result, updated `TASKS.md` and `STATUS.md`, and a handoff note.

## Phase 0 — Repository system and book intake foundation

**Status:** Prepared on `setup/project-system-2026-12-03`; awaiting PR review/merge.

- Establish source-of-truth documents, status ledger, backlog, and agent protocol.
- Import the 200 source rows without changing the user-supplied data.
- Create the expanded research queue with 20 batches of 10.
- Separate research records from the runtime library manifest.
- Define strict JSON schemas and add one original sample book fixture.
- Define legal-source verification and offline TTS acceptance rules.

## Phase 1 — Device TTS feasibility gate

**Status:** Next.

Before choosing an engine, test the real target: iPhone, current iOS, Safari and Home Screen installed PWA.

1. Inspect available speech synthesis voices and whether a truly local voice is available.
2. Select a voice, start a long enough test passage, pause/resume, change speed and navigate segments.
3. Repeat with Airplane Mode enabled after the app is installed.
4. Test chapter-scale segmentation and sentence/paragraph highlighting.
5. Test screen lock/background behavior separately; do not assume it works.
6. Record iOS version, Safari version, voice name/language, `localService` flag, online/offline result, and failures.

**Gate:** do not call browser TTS “offline ready” until the iPhone Airplane Mode test succeeds. If it fails or is too unreliable, compare a locally bundled engine/voice and licensed pre-generated audio on storage, performance, quality and licence.

## Phase 2 — Static scaffold and data contracts

**Status:** Pending implementation.

Deliverables:
- Runtime shell files and PWA folder structure.
- Strict runtime and per-book JSON contracts.
- Sample book fixture with two original text chapters and no audio.
- Relative path verification for GitHub Pages project URLs.

Done when the catalog and sample metadata parse cleanly and every referenced text file exists.

## Phase 3 — Mobile library and text reader

**Status:** Pending implementation.

Deliverables:
- Mobile-first library shelf and book cards.
- Search, open book, chapter navigation, back action.
- Text rendering, theme and font controls.
- Persist reading position and preferences.

Done when a user can browse and read the sample book on iPhone without a page reload or external dependency.

## Phase 4 — Read-along playback

**Status:** Pending implementation; blocked on Phase 1 engine decision.

Deliverables:
- One playback controller with source indicator.
- Prefer an available authorized pre-rendered audio segment; otherwise use the validated offline device/local TTS path.
- Sentence/paragraph segmentation and active-text highlighting.
- Play, pause, stop, previous/next segment and speed controls.
- Clean playback cancellation on chapter/book changes.

Done when the highlighted segment remains synchronized with the audio on the target iPhone. The selected speech path must pass the offline gate.

## Phase 5 — PWA installation and offline caching

**Status:** Pending implementation.

Deliverables:
- `manifest.webmanifest`, icons and `sw.js`.
- Relative service-worker registration and scope.
- App-shell precache.
- Per-book “Save Offline” and “Remove Offline” actions.
- Complete-package verification and offline-ready badges.

Done when the app shell and a saved sample book work in Airplane Mode, including read-along playback.

## Phase 6 — Personal PDF import and local persistence

**Status:** Pending implementation.

Deliverables:
- iOS Files PDF picker.
- PDF blob and metadata stored in IndexedDB.
- Local PDF reader or validated PDF-rendering strategy.
- Text extraction for digital PDFs, clear OCR-required state for scanned PDFs.
- Persist imported book and reading location without uploading it.

Done when a selected local PDF remains available after app restart and can be read offline. TTS is available only when text extraction/OCR and an offline speech engine are available.

## Phase 7 — Book processing and 200-title rollout

**Status:** Research queue initialized; 0/200 source records verified.

- Research in batches of 10, in queue order.
- Complete legal/source checks before downloading or packaging.
- Fully process one title as a pilot; run text/audio and iPhone offline QA.
- Only after the pilot passes, process further batches.
- Keep non-redistributable titles as legitimate source links or user-import candidates, never as repository-hosted copies.

## Phase 8 — Final QA and maintenance

- Run the full acceptance checklist on iPhone.
- Verify persistence, offline behavior, cache invalidation, storage errors, and path handling.
- Update README, TASKS, STATUS and CHANGELOG (if introduced).
- No extra features until all core acceptance criteria pass.
