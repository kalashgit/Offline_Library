// Piper voice inference worker (module worker).
// Runs the ONNX voice model with ONNX Runtime Web (WASM, single thread) so
// synthesis never blocks the reader UI. No network access: the model bytes
// are handed in by the page from Cache Storage.
import * as ort from './vendor/ort/ort.wasm.min.mjs';

ort.env.wasm.wasmPaths = new URL('./vendor/ort/', self.location.href).href;
ort.env.wasm.numThreads = 1; // GitHub Pages cannot send COOP/COEP headers
ort.env.wasm.proxy = false;

let session = null;
let config = null;

async function load({ model, voiceConfig }) {
  config = voiceConfig;
  session = await ort.InferenceSession.create(new Uint8Array(model), {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  });
}

async function synth({ phonemeIds, lengthScale, speaker = 0 }) {
  if (!session) throw new Error('Voice model not loaded');
  const inf = config.inference || {};
  const ids = BigInt64Array.from(phonemeIds, (n) => BigInt(n));
  const feeds = {
    input: new ort.Tensor('int64', ids, [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor('float32', Float32Array.from([
      inf.noise_scale ?? 0.667,
      lengthScale ?? inf.length_scale ?? 1,
      inf.noise_w ?? 0.8,
    ]), [3]),
  };
  if (config.num_speakers > 1) {
    feeds.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(speaker)]), [1]);
  }
  const out = await session.run(feeds);
  const pcm = new Float32Array(out.output.data); // own buffer, transferable
  return { pcm, sampleRate: config.audio.sample_rate };
}

self.onmessage = async ({ data: { id, type, payload } }) => {
  try {
    if (type === 'load') {
      await load(payload);
      self.postMessage({ id, ok: true });
    } else if (type === 'synth') {
      const res = await synth(payload);
      self.postMessage({ id, ok: true, result: res }, [res.pcm.buffer]);
    } else {
      throw new Error('Unknown message ' + type);
    }
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
};
