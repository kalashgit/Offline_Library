// Offline read-along speech: text segmentation, two speech engines and a
// segment-by-segment player that drives highlighting.
//
// Engines
//   PiperEngine     – open-source Piper neural voice (MIT engine, ONNX model)
//                     running fully on-device in WebAssembly. Voice model is
//                     downloaded once, then served from Cache Storage.
//   WebSpeechEngine – the device's built-in speechSynthesis voices.
// Book text never leaves the device with either engine.

export const TTS_CACHE = 'offline-library-tts-v1';

// Engine runtime files cached together with a voice.
export const PIPER_RUNTIME_FILES = [
  './tts.js',
  './piper-worker.js',
  './vendor/ort/ort.wasm.min.mjs',
  './vendor/ort/ort-wasm-simd-threaded.mjs',
  './vendor/ort/ort-wasm-simd-threaded.wasm',
  './vendor/piper/PhonemizeWebWorker.js',
  './vendor/piper/piper_phonemize.wasm',
  './vendor/piper/piper_phonemize.data',
];

const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/';

// Piper voices offered in the app. Each one is tried first from a same-origin
// ./voices/ folder (if you choose to self-host it), then from the official
// rhasspy/piper-voices repository. Check each voice's MODEL_CARD licence.
export const PIPER_VOICES = [
  { id: 'en_US-lessac-medium', label: 'Lessac (US, natural)', path: 'en/en_US/lessac/medium/', sizeMb: 63 },
  { id: 'en_US-ryan-medium', label: 'Ryan (US, male)', path: 'en/en_US/ryan/medium/', sizeMb: 63 },
  { id: 'en_GB-alan-medium', label: 'Alan (UK, male)', path: 'en/en_GB/alan/medium/', sizeMb: 63 },
  { id: 'en_US-amy-low', label: 'Amy (US, fast / lighter CPU)', path: 'en/en_US/amy/low/', sizeMb: 63 },
];

// ---------------------------------------------------------------------------
// Segmentation

const MAX_SEGMENT_CHARS = 280;

function splitLong(sentence) {
  if (sentence.length <= MAX_SEGMENT_CHARS) return [sentence];
  const parts = [];
  let rest = sentence;
  while (rest.length > MAX_SEGMENT_CHARS) {
    const window = rest.slice(0, MAX_SEGMENT_CHARS);
    let cut = Math.max(window.lastIndexOf(', '), window.lastIndexOf('; '), window.lastIndexOf(': '));
    if (cut < 80) cut = window.lastIndexOf(' ');
    if (cut < 1) cut = MAX_SEGMENT_CHARS;
    parts.push(rest.slice(0, cut + 1).trim());
    rest = rest.slice(cut + 1).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

export function splitSentences(paragraph) {
  const text = paragraph.replace(/\s+/g, ' ').trim();
  if (!text) return [];
  let sentences;
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter('en', { granularity: 'sentence' });
    sentences = Array.from(seg.segment(text), (s) => s.segment.trim()).filter(Boolean);
  } else {
    sentences = text.match(/[^.!?]+(?:[.!?]+["'”’)\]]*|$)/g).map((s) => s.trim()).filter(Boolean);
  }
  return sentences.flatMap(splitLong);
}

// Returns paragraphs, each an array of sentence strings.
export function segmentText(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map(splitSentences)
    .filter((p) => p.length);
}

// ---------------------------------------------------------------------------
// Helpers

function pcmToWav(pcm, sampleRate) {
  const view = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const w = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); view.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVE');
  w(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, 1, true); view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); w(36, 'data'); view.setUint32(40, pcm.length * 2, true);
  for (let i = 0, p = 44; i < pcm.length; i++, p += 2) {
    const v = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(p, v < 0 ? v * 0x8000 : v * 0x7fff, true);
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}

// 0.1 s of silence; played inside the user's tap to unlock iOS audio.
const SILENT_WAV = URL.createObjectURL(pcmToWav(new Float32Array(1600), 16000));

async function fetchWithProgress(url, onBytes) {
  const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  if (!res.body || !onBytes) return res.blob();
  const reader = res.body.getReader();
  const chunks = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    onBytes(value.byteLength);
  }
  return new Blob(chunks, { type: res.headers.get('content-type') || 'application/octet-stream' });
}

const voiceKey = (id, ext) => new URL(`./voices/${id}${ext}`, location.href).href;

// ---------------------------------------------------------------------------
// Piper engine

export class PiperEngine {
  constructor() {
    this.kind = 'piper';
    this.voiceId = null;
    this.config = null;
    this.rate = 1;
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this._msgId = 0;
    this._pending = new Map();
    this._phonemeQueue = Promise.resolve();
    this._clips = new Map(); // text|rate -> Promise<Blob>
    this._worker = null;
    this._phonemizer = null;
    this._speakReject = null;
  }

  static supported() {
    return typeof WebAssembly === 'object' && typeof Worker === 'function' && 'caches' in self;
  }

  get label() {
    const v = PIPER_VOICES.find((x) => x.id === this.voiceId);
    return `Piper neural voice${v ? ' · ' + v.label : ''} (on-device)`;
  }

  static async isInstalled(id) {
    const cache = await caches.open(TTS_CACHE);
    const hits = await Promise.all([
      cache.match(voiceKey(id, '.onnx')),
      cache.match(voiceKey(id, '.onnx.json')),
      ...PIPER_RUNTIME_FILES.map((f) => cache.match(new URL(f, location.href).href)),
    ]);
    return hits.every(Boolean);
  }

  // One-time download of the engine runtime + voice into Cache Storage.
  static async install(id, onProgress = () => {}) {
    const voice = PIPER_VOICES.find((v) => v.id === id);
    if (!voice) throw new Error('Unknown voice ' + id);
    const cache = await caches.open(TTS_CACHE);
    const totalMb = voice.sizeMb + 34;
    let loaded = 0;
    const tick = (n) => { loaded += n; onProgress(Math.min(0.99, loaded / (totalMb * 1048576))); };

    for (const f of PIPER_RUNTIME_FILES) {
      const url = new URL(f, location.href).href;
      if (await cache.match(url)) continue;
      const blob = await fetchWithProgress(url, tick);
      await cache.put(url, new Response(blob));
    }
    for (const ext of ['.onnx.json', '.onnx']) {
      const key = voiceKey(id, ext);
      if (await cache.match(key)) continue;
      const sources = [key, HF + voice.path + id + ext];
      let blob = null;
      let lastErr = null;
      for (const src of sources) {
        try { blob = await fetchWithProgress(src, tick); break; } catch (e) { lastErr = e; }
      }
      if (!blob) throw lastErr || new Error('Voice download failed');
      if (ext === '.onnx.json') JSON.parse(await blob.text()); // validate
      await cache.put(key, new Response(blob));
    }
    onProgress(1);
  }

  static async uninstall(id) {
    const cache = await caches.open(TTS_CACHE);
    await cache.delete(voiceKey(id, '.onnx'));
    await cache.delete(voiceKey(id, '.onnx.json'));
  }

  _call(type, payload, transfer = []) {
    const id = ++this._msgId;
    return new Promise((resolve, reject) => {
      this._pending.set(id, { resolve, reject });
      this._worker.postMessage({ id, type, payload }, transfer);
    });
  }

  async load(id) {
    if (this.voiceId === id && this._worker) return;
    const cache = await caches.open(TTS_CACHE);
    const [modelRes, cfgRes] = await Promise.all([
      cache.match(voiceKey(id, '.onnx')),
      cache.match(voiceKey(id, '.onnx.json')),
    ]);
    if (!modelRes || !cfgRes) throw new Error('Voice not installed. Use "Install voice" while online.');
    this.config = await cfgRes.json();
    const model = await modelRes.arrayBuffer();

    this.dispose();
    this._worker = new Worker(new URL('./piper-worker.js', import.meta.url), { type: 'module' });
    this._worker.onmessage = ({ data }) => {
      const p = this._pending.get(data.id);
      if (!p) return;
      this._pending.delete(data.id);
      data.ok ? p.resolve(data.result) : p.reject(new Error(data.error));
    };
    this._phonemizer = new Worker(new URL('./vendor/piper/PhonemizeWebWorker.js', import.meta.url), { type: 'module' });
    this._phonemizer.postMessage({ type: 'constructor', data: { basePath: new URL('./vendor/piper/', import.meta.url).href } });

    await this._call('load', { model, voiceConfig: this.config }, [model]);
    this.voiceId = id;
  }

  _phonemize(text) {
    const run = () => new Promise((resolve, reject) => {
      const onMsg = ({ data }) => { cleanup(); resolve(data); };
      const onErr = (e) => { cleanup(); reject(new Error(e.message || 'Phonemizer failed')); };
      const cleanup = () => {
        this._phonemizer.removeEventListener('message', onMsg);
        this._phonemizer.removeEventListener('error', onErr);
      };
      this._phonemizer.addEventListener('message', onMsg);
      this._phonemizer.addEventListener('error', onErr);
      this._phonemizer.postMessage({ type: 'phonemize', data: [text, [this.config]] });
    });
    // The phonemizer answers one request at a time; serialize calls.
    const p = this._phonemeQueue.then(run, run);
    this._phonemeQueue = p.catch(() => {});
    return p;
  }

  async synthesize(text, rate = this.rate) {
    const { phoneme_ids: phonemeIds } = await this._phonemize(text.replace(/\s+/g, ' '));
    const base = this.config.inference?.length_scale ?? 1;
    const { pcm, sampleRate } = await this._call('synth', { phonemeIds, lengthScale: base / rate });
    return pcmToWav(pcm, sampleRate);
  }

  // Start synthesizing ahead of time so the next sentence starts without a gap.
  prepare(text) {
    const key = `${this.rate}|${text}`;
    if (!this._clips.has(key)) {
      const p = this.synthesize(text, this.rate);
      p.catch(() => this._clips.delete(key));
      this._clips.set(key, p);
      if (this._clips.size > 6) this._clips.delete(this._clips.keys().next().value);
    }
    return this._clips.get(key);
  }

  // Must be called synchronously inside a user tap (iOS autoplay rule).
  unlock() {
    this.audio.src = SILENT_WAV;
    this.audio.play().catch(() => {});
  }

  setRate(rate) {
    this.rate = rate; // speed is synthesized natively (length_scale) – no pitch shift
  }

  async speak(text) {
    const blob = await this.prepare(text);
    const url = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        this._speakReject = reject;
        this.audio.onended = resolve;
        this.audio.onerror = () => reject(new Error('Audio playback failed'));
        this.audio.src = url;
        this.audio.playbackRate = 1;
        this.audio.play().catch(reject);
      });
    } finally {
      this._speakReject = null;
      URL.revokeObjectURL(url);
    }
  }

  cancel() {
    this.audio.onended = null;
    this.audio.onerror = null;
    this.audio.pause();
    if (this._speakReject) this._speakReject(new DOMException('cancelled', 'AbortError'));
  }

  dispose() {
    this._worker?.terminate();
    this._phonemizer?.terminate();
    this._worker = this._phonemizer = null;
    this._pending.forEach((p) => p.reject(new Error('Engine reset')));
    this._pending.clear();
    this._clips.clear();
    this.voiceId = null;
  }
}

// ---------------------------------------------------------------------------
// Device (system) speech engine

export class WebSpeechEngine {
  constructor() {
    this.kind = 'system';
    this.voice = null;
    this.rate = 1;
    this._reject = null;
  }

  static supported() {
    return 'speechSynthesis' in self && 'SpeechSynthesisUtterance' in self;
  }

  get label() {
    if (!this.voice) return 'System voice (default)';
    return `System voice · ${this.voice.name}${this.voice.localService ? ' (local)' : ' (may need network)'}`;
  }

  static voices() {
    return new Promise((resolve) => {
      const list = speechSynthesis.getVoices();
      if (list.length) return resolve(list);
      const done = () => resolve(speechSynthesis.getVoices());
      speechSynthesis.addEventListener('voiceschanged', done, { once: true });
      setTimeout(done, 1500);
    });
  }

  unlock() {}
  prepare() { return Promise.resolve(); }
  setRate(rate) { this.rate = rate; }

  speak(text) {
    return new Promise((resolve, reject) => {
      const u = new SpeechSynthesisUtterance(text);
      if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; }
      u.rate = this.rate;
      u.onend = () => resolve();
      u.onerror = (e) => (e.error === 'interrupted' || e.error === 'canceled')
        ? reject(new DOMException('cancelled', 'AbortError'))
        : reject(new Error('Speech error: ' + e.error));
      this._reject = reject;
      speechSynthesis.speak(u);
    });
  }

  cancel() {
    speechSynthesis.cancel();
    if (this._reject) this._reject(new DOMException('cancelled', 'AbortError'));
    this._reject = null;
  }

  dispose() { this.cancel(); }
}

// ---------------------------------------------------------------------------
// Read-along player: speaks one segment at a time and reports which one is
// active, so the reader can highlight and scroll it into view.

export class ReadAlongPlayer {
  constructor({ onSegment = () => {}, onState = () => {}, onEnd = () => {}, onError = () => {} } = {}) {
    this.engine = null;
    this.segments = [];
    this.index = 0;
    this.state = 'idle'; // idle | loading | playing | paused
    this.rate = 1;
    this._gen = 0;
    Object.assign(this, { onSegment, onState, onEnd, onError });
  }

  _setState(s) { this.state = s; this.onState(s); }

  setEngine(engine) {
    this.stop();
    this.engine = engine;
    engine.setRate(this.rate);
  }

  setSegments(segments, startIndex = 0) {
    this.stop();
    this.segments = segments;
    this.index = Math.max(0, Math.min(startIndex, segments.length - 1));
  }

  setRate(rate) {
    this.rate = rate;
    this.engine?.setRate(rate);
    if (this.state === 'playing') this.play(this.index);
  }

  // Call from a tap handler.
  play(from = this.index) {
    if (!this.engine || !this.segments.length) return;
    this.engine.unlock();
    this.engine.cancel();
    const gen = ++this._gen;
    this.index = from;
    this._loop(gen);
  }

  async _loop(gen) {
    while (gen === this._gen && this.index < this.segments.length) {
      const i = this.index;
      if (this.state !== 'playing') this._setState('loading');
      this.onSegment(i);
      try {
        const next = this.segments[i + 1];
        const speaking = this.engine.speak(this.segments[i].text);
        if (gen === this._gen) this._setState('playing');
        if (next) this.engine.prepare(next.text).catch(() => {});
        await speaking;
      } catch (err) {
        if (err?.name === 'AbortError' || gen !== this._gen) return;
        this._gen++;
        this._setState('paused');
        this.onError(err);
        return;
      }
      if (gen !== this._gen) return;
      this.index = i + 1;
    }
    if (gen === this._gen) {
      this.index = Math.max(0, this.segments.length - 1);
      this._setState('idle');
      this.onEnd();
    }
  }

  pause() {
    if (this.state !== 'playing' && this.state !== 'loading') return;
    this._gen++;
    this.engine.cancel();
    this._setState('paused');
  }

  toggle() {
    this.state === 'playing' || this.state === 'loading' ? this.pause() : this.play(this.index);
  }

  stop() {
    this._gen++;
    this.engine?.cancel();
    if (this.state !== 'idle') this._setState('idle');
  }

  step(delta) {
    const target = Math.max(0, Math.min(this.segments.length - 1, this.index + delta));
    if (this.state === 'playing' || this.state === 'loading') this.play(target);
    else { this.index = target; this.onSegment(target); }
  }
}
