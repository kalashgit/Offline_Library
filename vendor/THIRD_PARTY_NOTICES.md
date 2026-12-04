# Third-party components (vendored, unmodified)

| Path | Component | Version | Licence |
|---|---|---|---|
| `vendor/ort/` | ONNX Runtime Web (`onnxruntime-web`, WASM build) | 1.31.1 | MIT (Microsoft) |
| `vendor/piper/PhonemizeWebWorker.js`, `piper_phonemize.wasm` | `piper-tts-web` worker + piper-phonemize WASM | 1.1.2 | MIT (Jonas Plamann; piper-wasm/vits-web authors) — see `vendor/piper/LICENSE` |
| `vendor/piper/piper_phonemize.data` | espeak-ng language data bundled by piper-phonemize | — | GPL-3.0 (espeak-ng) |

Voice models are **not** in the repository. They are downloaded on the device
from `huggingface.co/rhasspy/piper-voices` (or a self-hosted `./voices/` copy)
when the user taps "Install voice". Each voice has its own licence in its
`MODEL_CARD`; check it before self-hosting or redistributing a voice file.

Source: npm packages `onnxruntime-web@1.31.1` and `piper-tts-web@1.1.2`.
