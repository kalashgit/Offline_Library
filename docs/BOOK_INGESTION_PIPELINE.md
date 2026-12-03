# 200-Book Research & Ingestion Pipeline

## Source inventory

The source CSV contains 200 records:
- 50 Business Systems & Management
- 50 Optimization & Operational Excellence
- 50 Business Strategy & Competitive Advantage
- 50 Marketing, Sales & Growth

All 200 records have a title, author and category. The supplied 12-title priority reading order is retained as the first 12 items in the research queue. The remaining records follow original source rank. The queue is divided into 20 batches of 10.

## Batch order

- B01: Priority Reading Order 1–10.
- B02: Priority Reading Order 11–12, then the next 8 titles by original source rank.
- B03–B20: Continue by original source rank, skipping any title already placed in an earlier priority batch.
- Work on one batch at a time. Finish source/right checks for the batch before downloading or processing book files.

## Source verification workflow

For each title:

1. **Resolve identity.** Confirm exact title, author(s), edition, publisher and year. Record ISBN or another identifier when available.
2. **Find the official source.** Search the publisher's and author's own pages first. Next check official university, institutional and open-access repositories.
3. **Classify access.** Distinguish full downloadable PDF/EPUB, full read-online access, preview/sample, purchase-only, public-domain edition, and third-party mirror.
4. **Verify rights.** Record the licence or explicit permission that allows the intended use. A visible PDF link alone is not rights evidence. Record whether the package may be copied, modified, transformed into text/audio, and redistributed.
5. **Choose the closest legitimate result.** Exact edition is preferred. A different edition must be labelled. A related book is never silently substituted.
6. **Record evidence.** Add source URL, direct file URL, rights evidence URL, access type, date checked, edition, notes and next action to the corresponding `catalog/batches/Bxx.csv` file.
7. **Download only after the rights gate.** Respect site terms and technical restrictions. Do not use DRM circumvention, paywall bypass, authentication workarounds, or unauthorized mirrors.
8. **Process.** Inspect the PDF, extract clean text, identify chapters, normalize headings, remove headers/footers/page numbers and repair hyphenated line breaks.
9. **OCR if needed.** Scanned/image-only PDFs require OCR. OCR must be local or an explicit upstream preparation step; do not introduce a cloud OCR dependency.
10. **QA.** Compare extracted text with the source, verify chapter ordering, inspect sample pages, count pages/characters and check encoding. Add an SHA-256 checksum for processed source artifacts where practical.
11. **TTS preparation.** Segment clean text into stable sentences/paragraphs. Add audio only when licensed; include timing metadata for synchronized recorded playback.
12. **Promote to runtime.** Only after legal, processing, and QA gates pass, create `library/books/<book-id>/` and add the book to `library/manifest.json`.

## Status vocabulary

`Research Status`
- `NOT_STARTED`
- `IN_PROGRESS`
- `SOURCE_FOUND`
- `VERIFIED`
- `BLOCKED`
- `NOT_FOUND`

`Rights Status`
- `UNVERIFIED`
- `OPEN_LICENSE`
- `PUBLIC_DOMAIN_VERIFIED`
- `EXPLICIT_PERMISSION`
- `PERSONAL_IMPORT_ONLY`
- `RIGHTS_UNRESOLVED`
- `NOT_REUSABLE`

`Access Type`
- `OFFICIAL_FREE_DOWNLOAD`
- `OPEN_ACCESS`
- `PUBLIC_DOMAIN`
- `FREE_READ_ONLY`
- `PURCHASE_REQUIRED`
- `THIRD_PARTY_ONLY`
- `NOT_FOUND`
- `UNVERIFIED`

`Match Type`
- `EXACT_EDITION`
- `ALTERNATE_EDITION`
- `RELATED_WORK`
- `NO_MATCH`
- `UNVERIFIED`

`Download Status`
- `NOT_STARTED`
- `LINK_VERIFIED`
- `DOWNLOADED_AFTER_RIGHTS_CHECK`
- `DOWNLOAD_BLOCKED`

`Text Status`
- `NOT_STARTED`
- `TEXT_EXTRACTED`
- `OCR_REQUIRED`
- `OCR_COMPLETED`
- `CHUNKED`
- `QA_PASSED`
- `QA_FAILED`

`Package Status`
- `NOT_STARTED`
- `READY_FOR_REVIEW`
- `IN_LIBRARY`
- `EXCLUDED`

## Research batch output

At the end of each batch:
- Update every row in that batch.
- Provide the exact best official source for each title where available.
- Separate “free to read”, “free to download”, and “allowed to redistribute”.
- State unresolved rights clearly.
- Summarize exact-edition matches, alternate editions, previews only, purchase required, not found, and rights unresolved.
- Do not commit book files during the initial source-discovery pass.

## Promotion rule

No book is added to the runtime catalog because a URL exists. It must pass:
**Identity → Official source → Rights evidence → File verification → Text/audio processing → QA → Runtime manifest.**
