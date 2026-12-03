# Book Catalog and Research Batches

- `source/business-books-200.csv` is the preserved original user-supplied CSV.
- `batches/B01.csv` through `batches/B20.csv` are the working research queues. Each contains 10 titles, original metadata, and per-title research/rights/processing fields.
- The runtime app catalog is separate: `../library/manifest.json`.

## Ordering

The 12 supplied priority-reading titles come first in their specified priority order. The remaining titles follow the original `Rank`. All 200 original records and fields are preserved in the source file and repeated in their assigned batch CSV.

## Batch size

20 batches × 10 titles. Batch IDs are `B01` through `B20`.

- B01: Priority Reading Order 1–10.
- B02: Priority Reading Order 11–12, then the next 8 titles by original source rank.
- B03–B20: Continue by original source rank, skipping any title already placed in an earlier priority batch.

## Initial state

Every research, rights, download, processing and package status is intentionally unverified/not started. The presence of a title in a batch does not mean a PDF was found or that its rights permit redistribution.

See `../docs/BOOK_INGESTION_PIPELINE.md` for the process and status vocabulary.
