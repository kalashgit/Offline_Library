// Personal PDF import. Everything stays on this device:
//   - the original PDF blob       → IndexedDB "files"
//   - extracted text, per page    → IndexedDB "pages"
//   - book record + sections      → IndexedDB "books"
// Nothing is uploaded. Text extraction uses the vendored pdf.js (Apache-2.0).
import * as pdfjs from './vendor/pdfjs/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

const DB_NAME = 'offline-library';
const DB_VERSION = 1;
const PAGES_PER_SECTION = 10;
const MIN_CHARS_PER_PAGE = 25; // below this on average → treat as scanned

// ---------------------------------------------------------------------------
// IndexedDB

let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('books')) d.createObjectStore('books', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('files')) d.createObjectStore('files', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('pages')) d.createObjectStore('pages', { keyPath: 'key' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function tx(stores, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(stores, mode);
    let result;
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Storage transaction aborted'));
    result = fn(...[].concat(stores).map((s) => t.objectStore(s)));
  });
}

const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const pageKey = (id, n) => `${id}:${String(n).padStart(5, '0')}`;

export async function listImports() {
  const d = await db();
  const all = await reqP(d.transaction('books').objectStore('books').getAll());
  return all.sort((a, b) => b.addedAt - a.addedAt);
}

export async function getImport(id) {
  const d = await db();
  return reqP(d.transaction('books').objectStore('books').get(id));
}

export async function getPdfBlob(id) {
  const d = await db();
  const rec = await reqP(d.transaction('files').objectStore('files').get(id));
  return rec?.blob || null;
}

export async function deleteImport(id) {
  await tx(['books', 'files', 'pages'], 'readwrite', (books, files, pages) => {
    books.delete(id);
    files.delete(id);
    pages.delete(IDBKeyRange.bound(`${id}:`, `${id}:￿`));
  });
}

export async function putImport(record) {
  await tx('books', 'readwrite', (books) => books.put(record));
}

export async function savePage(id, n, lines, extra = {}) {
  try {
    await tx('pages', 'readwrite', (pages) => pages.put({ key: pageKey(id, n), lines, ...extra }));
  } catch (err) {
    throw storageError(err);
  }
}

export async function readPages(id, from, to) {
  const d = await db();
  return reqP(d.transaction('pages').objectStore('pages').getAll(IDBKeyRange.bound(pageKey(id, from), pageKey(id, to))));
}

export function openPdf(data) {
  return pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: false, useSystemFonts: false });
}

// Text for one section, read page by page from IndexedDB.
export async function loadSectionText(book, section) {
  const d = await db();
  const store = d.transaction('pages').objectStore('pages');
  const recs = await reqP(store.getAll(IDBKeyRange.bound(pageKey(book.id, section.startPage), pageKey(book.id, section.endPage))));
  const skip = new Set(book.boilerplate || []);
  return joinPages(recs.map((r) => (r.lines ? linesToText(r.lines, skip) : r.text || '')));
}

// ---------------------------------------------------------------------------
// Text extraction & cleanup

// Join pages; a paragraph cut by a page break is stitched back together.
function joinPages(pages) {
  let out = '';
  for (const raw of pages) {
    const text = raw.trim();
    if (!text) continue;
    if (!out) { out = text; continue; }
    const endsSentence = /[.!?:"”’)\]]$/.test(out);
    const startsLower = /^[a-z]/.test(text);
    if (/-$/.test(out) && startsLower) out = out.slice(0, -1) + text;
    else out += (!endsSentence || startsLower ? ' ' : '\n\n') + text;
  }
  return out;
}

const PAGE_NUMBER = /^(page\s*)?([0-9]{1,4}|[ivxlcdm]{1,7})$/i;

// pdf.js text items → visual lines [{ t, y, h }] (top to bottom).
export function extractLines(content) {
  const lines = [];
  let cur = null;
  for (const item of content.items) {
    if (!('str' in item)) continue;
    const y = item.transform[5];
    const h = Math.abs(item.transform[3]) || item.height || 10;
    if (!cur || Math.abs(cur.y - y) > h * 0.5) {
      cur = { y, h, t: '' };
      lines.push(cur);
    }
    cur.t += item.str;
    if (item.hasEOL) cur = null;
  }
  return lines
    .map((l) => ({ t: l.t.replace(/\s+/g, ' ').trim(), y: Math.round(l.y * 10) / 10, h: Math.round(l.h * 10) / 10 }))
    .filter((l) => l.t && !PAGE_NUMBER.test(l.t));
}

// Normalized form used to spot running headers/footers ("Chapter 3 · 41" ≈ "Chapter 4 · 57").
export function edgeKey(text) {
  return text.toLowerCase().replace(/[0-9]+/g, '#').replace(/[^a-z#]+/g, ' ').trim();
}

const EDGE_LINES = 2; // lines checked at the top and at the bottom of each page

function edgeLines(lines) {
  if (lines.length <= EDGE_LINES * 2) return lines.map((l, i) => i);
  const idx = [];
  for (let i = 0; i < EDGE_LINES; i++) idx.push(i, lines.length - 1 - i);
  return idx;
}

// Count edge-line keys of one page into the running tally.
export function tallyEdges(lines, tally) {
  const seen = new Set();
  for (const i of edgeLines(lines)) {
    const t = lines[i].t;
    if (t.length > 90) continue;
    const k = edgeKey(t);
    if (k.replace(/[# ]/g, '').length < 3 || seen.has(k)) continue;
    seen.add(k);
    tally.set(k, (tally.get(k) || 0) + 1);
  }
}

// Keys repeated at page edges on enough pages are headers/footers.
export function pickBoilerplate(tally, pageCount) {
  if (pageCount < 4) return [];
  const min = Math.max(3, Math.ceil(pageCount * 0.02));
  return [...tally].filter(([, n]) => n >= min).map(([k]) => k);
}

// Lines → paragraphs separated by blank lines, skipping header/footer lines.
export function linesToText(lines, skip = new Set()) {
  const edges = new Set(edgeLines(lines));
  const clean = skip.size ? lines.filter((l, i) => !(edges.has(i) && skip.has(edgeKey(l.t)))) : lines;
  if (!clean.length) return '';
  // OCR lines carry the engine's own paragraph starts (p); box heights there are glyph heights, not line pitch.
  const ocr = clean.some((l) => 'p' in l);
  const gaps = clean.slice(1).map((l, i) => Math.abs(l.y - clean[i].y)).filter((g) => g > 0).sort((a, b) => a - b);
  const pitch = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 0; // typical line-to-line distance
  const maxLen = Math.max(...clean.map((l) => l.t.length));
  let out = clean[0].t;
  for (let i = 1; i < clean.length; i++) {
    const prev = clean[i - 1];
    const line = clean[i];
    const gap = Math.abs(prev.y - line.y);
    const bigGap = gap > Math.max(prev.h, line.h) * 1.75;
    const shortEnd = prev.t.length < maxLen * 0.7 && /[.!?:"”’]$/.test(prev.t);
    const sizeChange = Math.max(prev.h, line.h) / Math.min(prev.h, line.h) > 1.15; // heading ↔ body
    const breakHere = ocr ? (line.p || (pitch && gap > pitch * 1.5)) : (bigGap || shortEnd || sizeChange);
    if (breakHere) out += '\n\n' + line.t;
    else if (/[a-z]-$/.test(out) && /^[a-z]/.test(line.t)) out = out.slice(0, -1) + line.t; // de-hyphenate
    else out += ' ' + line.t;
  }
  return out;
}

// Kept for callers that want a single page as text.
export function pageToText(content) {
  return linesToText(extractLines(content));
}

async function outlineSections(doc, pageCount) {
  try {
    const outline = await doc.getOutline();
    if (!outline || outline.length < 2) return null;
    const starts = [];
    for (const item of outline) {
      let dest = item.dest;
      if (typeof dest === 'string') dest = await doc.getDestination(dest);
      if (!Array.isArray(dest)) continue;
      const pageIndex = await doc.getPageIndex(dest[0]);
      starts.push({ title: (item.title || '').trim() || `Page ${pageIndex + 1}`, startPage: pageIndex + 1 });
    }
    starts.sort((a, b) => a.startPage - b.startPage);
    const uniq = starts.filter((s, i) => i === 0 || s.startPage !== starts[i - 1].startPage);
    if (uniq.length < 2) return null;
    if (uniq[0].startPage > 1) uniq.unshift({ title: 'Front matter', startPage: 1 });
    return uniq.map((s, i) => ({ ...s, endPage: i + 1 < uniq.length ? uniq[i + 1].startPage - 1 : pageCount }));
  } catch {
    return null;
  }
}

function pageSections(pageCount) {
  const sections = [];
  for (let p = 1; p <= pageCount; p += PAGES_PER_SECTION) {
    const end = Math.min(pageCount, p + PAGES_PER_SECTION - 1);
    sections.push({ title: p === end ? `Page ${p}` : `Pages ${p}–${end}`, startPage: p, endPage: end });
  }
  return sections;
}

function storageError(err) {
  if (err && (err.name === 'QuotaExceededError' || /quota/i.test(err.message || ''))) {
    return new Error('Not enough storage on this device for this PDF. Free some space or remove an imported book.');
  }
  return err;
}

// ---------------------------------------------------------------------------
// Import

/**
 * Import a PDF File into device storage and extract its text page by page.
 * @param {File} file
 * @param {{onProgress?: (done:number,total:number)=>void, signal?: AbortSignal}} opts
 * @returns {Promise<object>} the stored book record
 */
export async function importPdf(file, { onProgress = () => {}, signal } = {}) {
  if (!file) throw new Error('No file selected');
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) throw new Error('That file is not a PDF.');

  const id = 'pdf-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const baseTitle = file.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim() || 'Imported PDF';
  let doc = null;
  let loadingTask = null;
  try {
    // 1. Keep the original file locally first.
    await tx('files', 'readwrite', (files) => files.put({ id, blob: file, name: file.name, type: 'application/pdf' }));

    // 2. Parse and extract text one page at a time (bounded memory).
    const data = new Uint8Array(await file.arrayBuffer());
    loadingTask = pdfjs.getDocument({ data, isEvalSupported: false, disableFontFace: true, useSystemFonts: false });
    doc = await loadingTask.promise;
    const pageCount = doc.numPages;
    let totalChars = 0;
    let textPages = 0;
    const tally = new Map();
    for (let n = 1; n <= pageCount; n++) {
      if (signal?.aborted) throw new DOMException('Import cancelled', 'AbortError');
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const lines = extractLines(content);
      page.cleanup();
      const chars = lines.reduce((a, l) => a + l.t.length, 0);
      totalChars += chars;
      if (chars >= MIN_CHARS_PER_PAGE) textPages++;
      tallyEdges(lines, tally);
      await tx('pages', 'readwrite', (pages) => pages.put({ key: pageKey(id, n), lines }));
      onProgress(n, pageCount);
    }

    // 3. Book record.
    let title = baseTitle;
    let author = 'Imported PDF';
    try {
      const { info } = await doc.getMetadata();
      if (info?.Title && info.Title.trim().length > 2) title = info.Title.trim();
      if (info?.Author && info.Author.trim()) author = info.Author.trim();
    } catch {}
    const scanned = totalChars / pageCount < MIN_CHARS_PER_PAGE;
    const sections = (await outlineSections(doc, pageCount)) || pageSections(pageCount);
    const record = {
      id,
      source: 'local',
      title,
      author,
      fileName: file.name,
      sizeKb: Math.round(file.size / 1024),
      pageCount,
      textPages,
      textStatus: scanned ? 'OCR_REQUIRED' : 'TEXT_EXTRACTED',
      sections,
      boilerplate: scanned ? [] : pickBoilerplate(tally, pageCount),
      addedAt: Date.now(),
    };
    await tx('books', 'readwrite', (books) => books.put(record));
    return record;
  } catch (err) {
    await deleteImport(id).catch(() => {});
    if (err?.name === 'PasswordException') throw new Error('This PDF is password-protected. Remove the password and import again.');
    if (err?.name === 'InvalidPDFException') throw new Error('This file could not be read as a PDF.');
    throw storageError(err);
  } finally {
    await loadingTask?.destroy().catch(() => {});
  }
}
