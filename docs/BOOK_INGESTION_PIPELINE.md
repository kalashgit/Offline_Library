# 200-Book Ingestion Pipeline

## Objective

Research and prepare the 200 business books in the catalogue in repeatable batches of ten. The goal is the most relevant, official, exact-edition PDF available for each title, plus a clean text package suitable for reading and offline synchronized TTS.

## Batch order

- Source of truth: `catalog/source/business-books-200.csv`
- Batch files: `catalog/batches/B01.csv` through `B20.csv`
- Process in ascending batch order.
- Complete and QA all ten rows before closing a batch.
- B01 begins with the ten highest-priority titles. B02 contains priority positions 11–12 and then continues in original rank order.

## Source hierarchy

1. Official publisher book page or publisher-hosted PDF.
2. Author's official website or author-authorized repository.
3. University, institutional or recognized open-access repository with clear provenance and rights.
4. Public-domain collection or other source with verifiable legal status.
5. Other sources only as discovery leads; do not treat mirrors as authoritative final sources without provenance and rights evidence.

## Separate these questions

For every title, record separately:

- Is this the exact title and edition?
- Is the source official/authoritative?
- Is the PDF a complete book?
- Is it freely accessible or downloadable?
- Is it legally permitted to redistribute and include in this repository/deployment?
- Is the PDF text-extractable or does it require OCR?

Free access is not a licence. Official hosting is not automatically redistribution permission. A user may be allowed to download a book for personal use without being allowed to re-host it in a repository or public PWA.

## Allowed package outcomes

- `RIGHTS_CLEARED_PACKAGE`: full PDF may be redistributed; evidence recorded; file passed integrity and text QA.
- `FREE_DOWNLOAD_RIGHTS_UNCLEAR`: official free download exists but redistribution rights are not established; record source link only, do not commit PDF.
- `FREE_READ_ONLY`: official free full-text reading is available but no redistributable PDF package is authorized.
- `PREVIEW_ONLY`: sample/excerpt/limited preview only.
- `PURCHASE_REQUIRED`: legitimate full copy requires purchase or subscription.
- `NOT_FOUND`: no legitimate source located after reasonable search.
- `RIGHTS_UNRESOLVED`: provenance or legal basis cannot be verified.

Do not turn a free-download status into a redistribution claim.

## Per-title evidence fields

Use the existing batch CSV fields. At minimum, populate:

- preferred exact edition, publication year, publisher
- official source page URL
- direct PDF URL, if officially offered
- access type
- redistribution licence/permission evidence URL and concise terms
- last verified UTC date
- exact/close/related match status
- PDF integrity, page count, language, text extraction/OCR status
- download and package status
- short notes on unresolved issues

## Packaging rules

Only put an authorized full PDF in `library/books/<book-id>/source.pdf`. Add extracted text and metadata only after checking the rights basis for those materials as well. A package enters `library/manifest.json` only after source, rights, file integrity, extraction and QA checks pass.

For free-but-rights-unclear books, preserve the official source URL in the catalogue so the user can obtain the book from the rightsholder. Do not mirror the file.

## PDF and text quality

- Verify that the file opens and is a complete book.
- Record page count and language.
- Extract text in reading order, retaining chapter headings and paragraph boundaries.
- Identify scanned/image-only pages and mark OCR requirement.
- Preserve tables, equations, footnotes and figures where practical; record extraction losses.
- Never fabricate missing text or silently skip unreadable sections.
- Use checksums to detect accidental file changes.

## Batch completion gate

A batch is complete only when all ten rows have a documented research outcome, sources and rights status; all permitted packages pass QA; the CSV and status ledger are updated; and a commit records the work.
