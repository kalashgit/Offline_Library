# ADR-002 — Book Rights, Source Verification and Storage

**Status:** Accepted guardrail  
**Date:** 2026-12-03

## Context

The user supplied a 200-title business-book list and reports that online PDFs are available. An online copy may be a preview, an unauthorized mirror, a personal-use copy, or a full text with an open licence. These are not equivalent.

The repository is private, but GitHub Pages websites are publicly available on the internet even when their source repository is private. The app must not rely on repository privacy to protect files placed in its published site.

## Decisions

1. Preserve all 200 titles and their user-supplied metadata in `catalog/source/` and the 20 files in `catalog/batches/`.
2. The research queue is not the runtime library. `library/manifest.json` contains only packages that have passed source, rights, processing and QA checks.
3. Commit/serve a full book text or PDF package only when the public-domain status, open licence, or explicit redistribution permission has been verified and recorded.
4. A free preview or free-to-download file is not automatically licensed for redistribution.
5. Third-party mirrors may be leads for identifying an edition, but are not accepted as a final source without independent provenance and rights evidence.
6. Never bypass DRM, paywalls, login checks, access controls or download restrictions.
7. A title without an authorized full-text source is recorded as `PURCHASE_REQUIRED`, `NOT_FOUND`, `FREE_READ_ONLY`, or `RIGHTS_UNRESOLVED` as appropriate. Do not silently substitute a related title or edition.
8. The app may support personal PDF import into IndexedDB. Imported PDFs, extracted text, reading position and personal annotations stay on the device; they are never committed to GitHub or uploaded to a server.
9. Keep the deployed app shell and any static packages free of personal/private material. Treat every file in the GitHub Pages publishing output as publicly accessible.

## GitHub Pages operational constraint

Current GitHub documentation states that:
- published Pages sites may be no larger than 1 GB;
- source repositories have a recommended limit of 1 GB;
- Pages has a soft bandwidth limit of 100 GB/month.

Avoid pre-rendering and committing MP3 narration for all 200 books by default. Prefer a proven offline device/local TTS path, and add licensed recorded audio selectively.

References:
- GitHub Pages limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- GitHub Pages publishing source and public accessibility warning: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Review trigger

Revisit this decision only if the product moves to authenticated/private Pages hosting, an alternative static host, or a dedicated private distribution mechanism.
