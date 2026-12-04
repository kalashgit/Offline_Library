// On-device OCR for scanned (image-only) PDFs.
// pdf.js renders each page to a canvas; tesseract.js (Apache-2.0, WASM)
// recognizes it in a worker. Results are saved page by page, so a long book
// can be stopped and resumed. Nothing is uploaded.
import Tesseract from './vendor/tesseract/tesseract.esm.min.js';
import {
  getPdfBlob, openPdf, savePage, putImport, readPages,
  tallyEdges, pickBoilerplate,
} from './pdf-import.js';

export const OCR_CACHE = 'offline-library-ocr-v1';
const base = (p) => new URL(p, import.meta.url).href;

// Runtime + English model, cached once for offline use (~15 MB).
export const OCR_FILES = [
  './ocr.js',
  './vendor/tesseract/tesseract.esm.min.js',
  './vendor/tesseract/worker.min.js',
  './vendor/tesseract/core/tesseract-core-relaxedsimd-lstm.wasm.js',
  './vendor/tesseract/core/tesseract-core-simd-lstm.wasm.js',
  './vendor/tesseract/core/tesseract-core-lstm.wasm.js',
  './vendor/tesseract/lang/eng.traineddata.gz',
];

const TARGET_WIDTH = 1600;   // px; enough for book text, bounded memory
const MIN_CONFIDENCE = 35;   // drop noise lines

export async function ocrInstalled() {
  if (!('caches' in self)) return false;
  const cache = await caches.open(OCR_CACHE);
  const hits = await Promise.all(OCR_FILES.map((f) => cache.match(base(f))));
  return hits.every(Boolean);
}

export async function installOcr(onProgress = () => {}) {
  const cache = await caches.open(OCR_CACHE);
  let i = 0;
  for (const f of OCR_FILES) {
    const url = base(f);
    if (!(await cache.match(url))) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Could not download OCR file (${res.status}). Connect to the internet once.`);
      await cache.put(url, res);
    }
    onProgress(++i / OCR_FILES.length);
  }
}

async function createWorker() {
  return Tesseract.createWorker('eng', Tesseract.OEM.LSTM_ONLY, {
    workerPath: base('./vendor/tesseract/worker.min.js'),
    corePath: base('./vendor/tesseract/core/'),
    langPath: base('./vendor/tesseract/lang/'),
    workerBlobURL: false,
    cacheMethod: 'none', // served from Cache Storage by the service worker
    gzip: true,
  });
}

// tesseract blocks → our line format [{ t, y, h, p }].
function ocrLines(data) {
  const lines = [];
  for (const block of data.blocks || []) {
    for (const para of block.paragraphs || []) {
      let first = true;
      for (const line of para.lines || []) {
        const t = (line.text || '').replace(/\s+/g, ' ').trim();
        if (!t || line.confidence < MIN_CONFIDENCE) continue;
        if (/^(page\s*)?([0-9]{1,4}|[ivxlcdm]{1,7})$/i.test(t)) continue;
        lines.push({ t, y: line.bbox.y0, h: Math.max(1, line.bbox.y1 - line.bbox.y0), p: first });
        first = false;
      }
    }
  }
  return lines;
}

/**
 * OCR every remaining page of a scanned import. Resumable.
 * @returns {Promise<object>} updated book record
 */
export async function runOcr(book, { onProgress = () => {}, signal } = {}) {
  const blob = await getPdfBlob(book.id);
  if (!blob) throw new Error('The original PDF is missing from this device.');
  const loadingTask = openPdf(new Uint8Array(await blob.arrayBuffer()));
  let worker = null;
  let wakeLock = null;
  const canvas = document.createElement('canvas');
  try {
    wakeLock = await navigator.wakeLock?.request('screen').catch(() => null);
    const doc = await loadingTask.promise;
    worker = await createWorker();
    const total = doc.numPages;
    let done = book.ocrDone || 0;
    book.textStatus = 'OCR_IN_PROGRESS';
    await putImport(book);
    onProgress(done, total);

    for (let n = done + 1; n <= total; n++) {
      if (signal?.aborted) throw new DOMException('OCR paused', 'AbortError');
      const page = await doc.getPage(n);
      const unit = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(3, TARGET_WIDTH / unit.width) });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      page.cleanup();
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
      await savePage(book.id, n, ocrLines(data), { ocr: true });
      book.ocrDone = n;
      await putImport(book);
      onProgress(n, total);
    }

    // Header/footer detection over the finished book.
    const tally = new Map();
    for (let p = 1; p <= total; p += 50) {
      for (const rec of await readPages(book.id, p, Math.min(total, p + 49))) tallyEdges(rec.lines || [], tally);
    }
    book.boilerplate = pickBoilerplate(tally, total);
    book.textStatus = 'OCR_COMPLETED';
    await putImport(book);
    return book;
  } finally {
    canvas.width = canvas.height = 0;
    await worker?.terminate().catch(() => {});
    await loadingTask.destroy().catch(() => {});
    wakeLock?.release().catch(() => {});
  }
}
