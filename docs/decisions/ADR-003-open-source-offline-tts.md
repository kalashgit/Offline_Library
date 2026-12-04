# ADR-003 — Open-Source Offline TTS Engine

**Status:** Decided and implemented 2026-12-04 — **Piper**. Real-iPhone acceptance test still outstanding.

## Requirement

Offline TTS is a core product feature. The app must use an open-source TTS engine that executes locally with a locally available voice model. Playback must not depend on a cloud service, paid API, network connection or uploading book text.

## History check

No engine or model had been selected in earlier commits, issues or ADRs (ADR-001 only required an offline gate and listed Web Speech as a candidate). The choice below is therefore a new decision.

## Candidates compared

| Criterion | **Piper** (VITS, ONNX) | Kokoro-82M (ONNX) | sherpa-onnx WASM | Browser `speechSynthesis` |
|---|---|---|---|---|
| Open source | Engine MIT (piper-tts-web), ORT MIT | Apache-2.0 model; JS runtime large | Apache-2.0 | n/a (OS voices) |
| Runs in iPhone Safari/PWA | Yes – WASM + module workers (iOS 16.4+ for SIMD) | Yes in principle, heavy | Yes, needs custom WASM build with model baked in | Yes, but voices vary; offline not guaranteed |
| Voice size | ~63 MB per voice (medium/low) | ~92 MB (q8) | model + espeak data baked into one bundle | 0 |
| Speed on CPU | Faster than real time (measured ~4×, desktop) | Markedly slower on phone CPUs | Similar to Piper | Native |
| Chunked/cancellable | Yes – per sentence | Yes | Yes | Yes |
| Integration without build step | Yes – vendored ESM + workers | Needs transformers.js bundle | Needs emscripten build per voice | Yes |

**Decision:** Piper is the primary engine. Browser `speechSynthesis` stays as a selectable secondary engine only; it is not the fallback architecture, per the requirement.

## Exact components

| Component | Version | Licence | Size | Location |
|---|---|---|---|---|
| ONNX Runtime Web (WASM, single thread) | 1.31.1 | MIT | 14.9 MB | `vendor/ort/` |
| piper-tts-web phonemizer worker + piper-phonemize WASM | 1.1.2 | MIT | 0.7 MB | `vendor/piper/` |
| espeak-ng phoneme data (inside `piper_phonemize.data`) | — | GPL-3.0 | 18 MB | `vendor/piper/` |
| Default voice `en_US-lessac-medium` (also offered: ryan-medium, en_GB alan-medium, amy-low) | rhasspy/piper-voices | per voice MODEL_CARD | ~63 MB each | downloaded on device, not in Git |

Voice licences differ per voice; check the voice's `MODEL_CARD` before self-hosting it under `./voices/`.

## Integration

- `piper-worker.js` (module worker) runs ONNX inference; `vendor/piper/PhonemizeWebWorker.js` converts text to phoneme ids. The UI thread never blocks.
- `tts.js`: sentence segmentation (`Intl.Segmenter`, long sentences split ≤280 chars), `PiperEngine`, `WebSpeechEngine`, `ReadAlongPlayer` (one segment at a time, next segment pre-synthesized, generation counter for clean cancellation).
- Speed is synthesized natively via Piper `length_scale` (no pitch shift).
- **Install step (user-initiated):** Settings ⚙︎ → *Install voice* downloads runtime + voice once into Cache Storage (`offline-library-tts-v1`) and requests persistent storage. First playback never silently depends on the network: if the voice is missing, the player says so.
- Segment IDs: `<chapterId>-s<n>`; position (chapter + segment) persisted per book.

## Test evidence (headless Chromium, Linux, 2026-12-04, voice `en_US-amy-low`)

- 3.5 s of speech synthesized in 0.84 s.
- Read-along highlight advanced 0→6 over 25 s at 2×; prev/next; pause; resume at saved segment.
- Network disabled + full reload: app shell, book, voice load from cache; synthesis works.
- Same read-along on a personally imported PDF and on OCR'd scanned pages.

## Outstanding acceptance (needs the real device)

The installed iPhone PWA must play a representative chapter with the network disabled after installation, with highlighting in sync, pause/resume and speed. Also record: iOS version, time-to-first-audio, memory behaviour with a medium voice, screen-lock behaviour. Tracked as TTS-01..03 / APP-08 in `TASKS.md`.

## Explicit non-goals

No cloud TTS, paid API, user-text upload, account, backend or subscription.
