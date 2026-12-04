# Openlib upstream review and integration plan

Date: 2026-12-04

## Upstream identified

- Repository: https://github.com/dstark5/Openlib
- Upstream branch: `main`
- Reviewed upstream commit: `fd779d7dd8dee1ab07aaf189f406dc00275c6321`
- License: GNU GPL-3.0 (upstream `LICENSE`)
- Stack: Flutter / Dart
- README: https://github.com/dstark5/Openlib/blob/main/README.md

## What Openlib provides

The upstream README describes an Android-first Flutter book app with:
- A built-in PDF and EPUB reader
- Downloaded-book library
- Search, sorting and filters
- Trending-book home screen
- External-reader handoff
- Local preferences and library storage

Its `pubspec.yaml` includes `epub_view`, `flutter_pdfview`, `epubx`, Riverpod, SQLite, file-picker, path-provider, and platform-specific packages.

## Important product and legal boundary

Openlib's README says its search/download flow is built around Anna's Archive, described there as a shadow library. **Do not port or enable that discovery/download integration in Offline Library.** Offline Library must use its own curated catalogue, user-provided files, and lawful official sources. Do not fetch, mirror, or distribute copyrighted books without permission.

## Compatibility assessment

Offline Library is currently a web/PWA project, while Openlib is a Flutter/Dart application. This is not a drop-in copy:
- Flutter widgets and Dart services cannot be pasted into the existing HTML/CSS/JavaScript PWA.
- Openlib's current entry point imports `dart:io` and contains Android-specific storage handling.
- Its PDF/EPUB and storage plugins need a separate iOS compatibility review before treating it as an iPhone-native option.
- Offline Library already has its own local-first PWA reader, PDF import/OCR, local Piper read-along, and offline app shell. Avoid replacing working features without a demonstrated benefit.

## Recommended reuse

1. Keep Offline Library's existing PWA as the primary iPhone-installable app for now.
2. Use Openlib as a reference for library navigation, search/filter interactions, shelf organisation, and reader UX.
3. If a native Flutter build is later desired, create a separate, clearly labelled Flutter experiment and port only the generic library/reader functionality.
4. Preserve GPL-3.0 notices and source attribution for any copied or adapted Openlib code. If distributing a combined derivative, review GPL-3.0 source-disclosure and corresponding-source obligations before release.
5. Keep all Anna's Archive / shadow-library integration out of the product.

## Verification still required before code reuse

- Inspect the complete upstream source and dependency tree.
- Check every asset/font's separate licence.
- Test PDF and EPUB reader plugins on a real iPhone.
- Verify local file persistence and Airplane Mode behaviour.
- Compare performance and accessibility against the existing PWA.
- Decide whether the goal is a native Flutter app or to retain the current PWA.

## Current branch purpose

This branch records the upstream review and a safe integration direction. It does **not** yet vendor the full upstream Flutter source. The upstream repository remains the source of truth for that code; the branch avoids an incomplete or misleading partial copy.
