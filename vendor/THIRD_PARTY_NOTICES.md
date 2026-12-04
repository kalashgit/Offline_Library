# Third-party components (vendored, unmodified)

| Path | Component | Version | Licence |
|---|---|---|---|
| `vendor/ort/` | ONNX Runtime Web (`onnxruntime-web`, WASM build) | 1.31.1 | MIT (Microsoft) |
| `vendor/piper/PhonemizeWebWorker.js`, `piper_phonemize.wasm` | `piper-tts-web` worker + piper-phonemize WASM | 1.1.2 | MIT (Jonas Plamann; piper-wasm/vits-web authors) — see `vendor/piper/LICENSE` |
| `vendor/pdfjs/` | pdf.js (`pdfjs-dist`, legacy build) | 6.5.438 | Apache-2.0 (Mozilla) — see `vendor/pdfjs/LICENSE` |
| `vendor/tesseract/` (engine + worker) | tesseract.js | 7.0.0 | Apache-2.0 — see `vendor/tesseract/LICENSE.md` |
| `vendor/tesseract/core/` | tesseract.js-core (Tesseract OCR compiled to WASM) | 7.0.0 | Apache-2.0 — see `vendor/tesseract/core/LICENSE` |
| `vendor/tesseract/lang/eng.traineddata.gz` | Tesseract English LSTM model (tessdata `4.0.0_best_int`, via `@tesseract.js-data/eng` 1.0.0) | 4.0.0 | Apache-2.0 (tessdata) |
| `vendor/piper/piper_phonemize.data` | espeak-ng language data bundled by piper-phonemize | — | GPL-3.0 (espeak-ng) |

Voice models are **not** in the repository. They are downloaded on the device
from `huggingface.co/rhasspy/piper-voices` (or a self-hosted `./voices/` copy)
when the user taps "Install voice". Each voice has its own licence in its
`MODEL_CARD`; check it before self-hosting or redistributing a voice file.

Source: npm packages `onnxruntime-web@1.31.1`, `piper-tts-web@1.1.2` `pdfjs-dist@6.5.438`, `tesseract.js@7.0.0`, `tesseract.js-core@7.0.0`, `@tesseract.js-data/eng@1.0.0`.
