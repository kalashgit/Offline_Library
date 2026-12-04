# Claude — Start Here

You are the implementation and book-ingestion agent for Offline Library.

## Your mission

Turn the 200-title catalogue into a usable, offline personal reading library. Find the best exact-edition, official PDF sources available; acquire and package books when the rights permit; prepare extracted text for synchronized offline read-along; and implement a genuinely offline open-source TTS engine.

Do not stop after writing research notes. Work through the batches, commit real deliverables, test them, and keep the ledger current.

## Read before acting

1. `SPEC.md`
2. `ROADMAP.md`
3. `TASKS.md`
4. `STATUS.md`
5. `AGENT_HANDOFF.md`
6. `docs/BOOK_INGESTION_PIPELINE.md`
7. `docs/decisions/ADR-001-offline-tts.md`
8. `docs/decisions/ADR-002-book-rights-and-storage.md`
9. `catalog/README.md`

The 200 titles are in `catalog/source/business-books-200.csv`, split into `catalog/batches/B01.csv` … `B20.csv`. The priority reading order is recorded in the source catalogue and the first batch.

## Work order

### A. Books — process every batch, sequentially

For each title:

1. Identify the exact work, author(s), edition, publisher and publication year.
2. Search the publisher, author, university/open-access repository or other primary source first.
3. Prefer an official full PDF of the exact edition. Record the canonical page and direct PDF URL separately.
4. Verify the file is a complete book, not a sample, preview, excerpt, slides, chapter or unrelated edition.
5. Record access type and legal basis independently. A PDF being online, free to download, hosted by the publisher, or accessible without login does **not** by itself prove redistribution permission.
6. Only download/commit the PDF into `library/books/<book-id>/source.pdf` if it is public domain, explicitly licensed for redistribution, or the rightsholder expressly permits redistribution. Record the evidence URL and licence/permission terms.
7. If a publisher offers a free full PDF but redistribution rights are unclear, record the official URL and `FREE_DOWNLOAD_RIGHTS_UNCLEAR`; do not commit or re-host it. If it is only a preview/read-online option, record `PREVIEW_ONLY` or `FREE_READ_ONLY`. If no legitimate full copy exists, record `PURCHASE_REQUIRED` or `NOT_FOUND`.
8. Never use pirate mirrors, shadow libraries, torrents, scraped copies of unclear provenance, DRM removal, paywall bypass or access-control circumvention. Third-party links may be leads only.
9. Never silently replace a title or edition. If a close equivalent is proposed, record it as an alternate and leave the exact match status clear.
10. Validate PDF integrity, page count, text extractability and whether OCR is required. Do not commit corrupted, incomplete or password-protected files.

Process B01 through B20 in order. Complete all 10 records in a batch before marking it complete. Keep batch CSVs and the source catalogue synchronized. Update `STATUS.md` and `TASKS.md` after each batch. Commit each completed batch separately so work is recoverable and reviewable.

### B. Package the books for the app

For each rights-cleared book package, use a stable slug/id and include:

- `meta.json`: canonical title, author, edition, publisher, year, source URL, rights evidence, licence, source verification date, page count, language and processing status.
- `source.pdf`: only where redistribution permission is verified.
- `text/`: extracted, ordered text by chapter/section where possible; preserve headings and paragraph boundaries; do not silently omit tables/footnotes.
- `processing.json`: extraction tool/version, OCR status, warnings, text QA status and checksum.
- Add the book to `library/manifest.json` only after rights, integrity, text extraction and package QA all pass.

Keep the research queue separate from the runtime manifest. Do not put an unverified PDF in the runtime catalogue.

### C. Offline text-to-speech

Offline TTS is a core feature, not a cloud service.

- Use a genuinely open-source, locally executable TTS engine with a locally bundled voice model. No paid API, cloud endpoint, network call, or book-text upload.
- Inspect project history/decisions for any previously selected engine before choosing. If no engine is actually specified, evaluate current open-source candidates for iPhone Safari/Home Screen PWA compatibility, model size, language/voice quality, performance, licence of both engine and voice model, and offline operation. Record the selected engine and exact model in an ADR before integration.
- Do not assume browser `SpeechSynthesis` is reliably offline. It may be used only if proven on the actual iPhone Home Screen PWA in Airplane Mode; it is not the fallback architecture by assumption.
- Implement chunked speech over extracted text. Keep sentence/paragraph boundaries and stable segment IDs so the current spoken segment can be highlighted and auto-scrolled.
- Include play/pause, stop, previous/next segment, speed control, progress persistence and graceful handling of unsupported/scanned PDFs.
- Keep OCR separate from TTS. Scanned PDFs require OCR before speech; report when OCR is needed.
- Test after a full app relaunch in Airplane Mode. Test longer passages and memory/storage limits on iPhone.
- If a model is too large for the app shell, document a user-initiated local model download/install step, then verify playback without internet after installation. Do not silently make the first playback depend on a network connection.

### D. App implementation and quality

Follow the roadmap and work in small vertical slices. Keep the PWA static and local-first. Personal imports, private reading data and personal annotations stay in device storage. Use relative asset paths for GitHub Pages project-subpath hosting. Do not add a backend, account, analytics, ads, paid API, AI API or subscription.

## Required workflow and reporting

- Work on a dedicated branch; do not commit directly to `main`.
- One coherent task per commit. Use descriptive commit messages.
- Update `TASKS.md`, `STATUS.md` and `CHANGELOG.md` with every meaningful completion.
- Run relevant tests and include exact commands/results. Do not claim tests passed if they were not run.
- For each batch, report titles completed, exact/alternate matches, official full PDFs, rights-cleared packages, free-but-rights-unclear sources, previews/read-only sources, purchase-required/not-found titles, and any blockers.
- Open/update a pull request with a concise summary and evidence.
- Never mark an item complete on the basis of an unverified search result.

## Definition of success

The user can install the PWA on iPhone, open a rights-cleared or personally imported book without internet, read it, press Play, hear locally generated speech, and follow synchronized highlighted text. The 200-book catalogue has transparent, evidence-backed source and rights status, with authorized book packages available locally/offline.
