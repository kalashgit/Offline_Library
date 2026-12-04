# ADR-003 — Open-Source Offline TTS Engine

**Status:** Required implementation decision; engine not yet selected.

## Requirement

Offline TTS is a core product feature. The app must use an open-source TTS engine that executes locally with a locally available voice model. Playback must not depend on a cloud service, paid API, network connection or uploading book text.

## Selection procedure

Claude must inspect repository history and project notes for a previously agreed engine. If a concrete engine and model are found, validate that exact choice rather than silently replacing it.

If no specific engine is recorded, compare maintained open-source candidates against:

1. iPhone Safari and installed Home Screen PWA compatibility.
2. True Airplane Mode playback after installation/model setup.
3. Engine and voice-model licences, including redistribution rights.
4. Model download size and storage footprint.
5. CPU, memory, battery and thermal performance on a real iPhone.
6. Speech quality, supported languages and voice options.
7. Chunked streaming/incremental playback and cancellation support.
8. Integration complexity without a backend.

Record the chosen engine, exact model/voice, licences, asset size, build integration and test evidence before implementation.

## Required behavior

- Play/pause, stop, previous/next sentence or paragraph.
- Adjustable speech rate.
- Stable segment IDs, current-sentence highlighting and auto-scroll.
- Saved approximate position and clean resume.
- Chunked processing; do not load an entire large book into memory.
- Graceful errors for missing models, unsupported languages and scanned PDFs requiring OCR.

## Acceptance

The installed iPhone PWA must play a representative chapter with the network disabled after all required app/model assets have been installed. It must highlight the spoken segment in sync and support pause/resume and speed adjustment.

Browser SpeechSynthesis is not accepted as the sole implementation unless actual-device Airplane Mode testing proves the required behavior reliably.

## Explicit non-goals

No cloud TTS, paid API, user-text upload, account, backend or subscription.
