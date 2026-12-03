# ADR-001 — Offline Text-to-Speech and Read-Along

**Status:** Decision gate open; offline TTS is a mandatory product requirement.  
**Date:** 2026-12-03

## Context

The product must let the user read and listen to the same book simultaneously, with the current sentence/paragraph highlighted and followed on screen. Playback must work without internet and without a paid/cloud TTS API.

The supplied Master Build Plan proposes pre-rendered MP3/M4A where available and `window.speechSynthesis` as the fallback. The earlier product specification adds a stronger requirement: browser speech alone must not be assumed to provide reliable offline playback on iPhone.

## Decision

Use a **dual-mode playback architecture**, but do not hard-code the final engine until the iPhone feasibility test passes.

1. **Recorded audio mode:** use only when the audio is lawfully usable and has matching text-segment timing metadata. Play chapter/paragraph audio segments and highlight the matching text segment.
2. **Device-local speech mode:** test the browser Web Speech `speechSynthesis` implementation as the first low-storage option. Treat it as offline-capable only after a real-device Airplane Mode test of the actual selected voice.
3. **Bundled local TTS mode:** if device speech is unavailable or unstable, evaluate a locally bundled engine and voice model. It must be licensed for the project, work without network, and fit iPhone storage/memory/performance constraints.
4. **No cloud fallback:** when offline speech is unavailable, state this clearly. Never send book text to a remote service.

## Evidence and risk

- The Web Speech API exposes voices available on the current device; `SpeechSynthesisVoice.localService` is intended to indicate a local voice. API availability alone does not prove that the selected voice works offline.
- Readium's cross-platform browser/OS testing notes that iOS and iPadOS use Safari's web engine, and Safari may omit downloadable voices from the list returned by Web Speech; some higher-quality variants can disappear from Safari's voice list. This makes device-specific verification essential.
- References:
  - MDN `SpeechSynthesis.getVoices()`: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/getVoices
  - MDN `SpeechSynthesis`: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis
  - Readium browser/OS speech synthesis notes: https://readium.org/speech/docs/WebSpeech.html

## Required controls

- Play / Pause / Stop.
- Previous / Next sentence or paragraph.
- Speed: 0.75×, 1×, 1.25×, 1.5× and 2×.
- Voice choice when more than one suitable offline voice is available.
- Device volume control.
- Optional sleep timer is deferred.

## Synchronization contract

- Normalize text into ordered, stable segments (sentence or paragraph).
- Device TTS: queue one segment at a time; update active segment on utterance start/end and provide a safe fallback if the browser does not emit useful word-boundary events.
- Recorded audio: provide a sidecar segment map with segment IDs and start/end times; do not claim sentence-accurate synchronization without timing data.
- Persist book, chapter, segment ID and approximate character/page offset.
- Cancel pending speech/audio cleanly when changing chapter, book or reader view.

## Feasibility test and acceptance gate

Run on the actual iPhone and iOS version used by the user:
1. Test Safari browser and Home Screen installed PWA.
2. Inspect available voices and record name, language and `localService` when exposed.
3. Start speech online, then enable Airplane Mode and repeat from a fresh app launch.
4. Test a multi-paragraph passage, pause/resume, stop, speed changes, previous/next and highlight tracking.
5. Test a long chapter by chunking; do not queue an entire book as one utterance.
6. Test screen lock/background separately and record limitations.
7. Reopen and verify approximate resume position.

**Pass condition:** the chosen voice actually speaks without network in the installed PWA, with text synchronization and stable controls. Otherwise choose a locally bundled engine or licensed recorded audio and repeat the same tests.
