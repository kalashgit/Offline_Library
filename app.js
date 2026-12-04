// Offline Library – app shell, shelf, reader and read-along wiring.
import {
  segmentText, ReadAlongPlayer, PiperEngine, WebSpeechEngine, PIPER_VOICES,
} from './tts.js';
import {
  importPdf, listImports, loadSectionText, deleteImport, getPdfBlob,
} from './pdf-import.js';

const $ = (id) => document.getElementById(id);
const BOOKS_CACHE = 'offline-library-books-v1';

// ---------------------------------------------------------------------------
// Preferences (small values only → localStorage)

const prefs = {
  get(key, fallback) {
    try { const v = localStorage.getItem('ol.' + key); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem('ol.' + key, JSON.stringify(value)); } catch {} },
};

const state = {
  catalog: [],
  imports: [],      // personal PDFs stored in IndexedDB
  book: null,       // manifest entry or local import record
  meta: null,       // book meta.json
  chapterIndex: 0,
  segments: [],     // [{ id, text, el }]
  engineKind: prefs.get('engine', 'piper'),
  systemVoices: [],
};

// ---------------------------------------------------------------------------
// Theme & typography

function applyReadingPrefs() {
  document.documentElement.dataset.theme = prefs.get('theme', 'auto');
  document.documentElement.style.setProperty('--font-size', prefs.get('fontSize', 19) + 'px');
}
applyReadingPrefs();

// ---------------------------------------------------------------------------
// Library shelf

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function isBookOffline(book) {
  if (!('caches' in self)) return false;
  const cache = await caches.open(BOOKS_CACHE);
  return Boolean(await cache.match(new URL(book.path + 'meta.json', location.href).href));
}

async function loadCatalog() {
  try {
    state.imports = await listImports();
  } catch {
    state.imports = [];
  }
  try {
    const manifest = await fetchJSON('./library/manifest.json');
    state.catalog = manifest.books;
  } catch (err) {
    state.catalog = [];
    if (!state.imports.length) {
      $('libraryStatus').textContent = 'Could not load the library. ' + (navigator.onLine ? '' : 'You are offline and the catalog is not saved yet.');
      return;
    }
  }
  renderShelf();
}

function allBooks() {
  return [...state.imports, ...state.catalog];
}

async function renderShelf() {
  const q = $('search').value.trim().toLowerCase();
  const books = allBooks().filter((b) => !q || (b.title + ' ' + b.author).toLowerCase().includes(q));
  $('libraryStatus').textContent = books.length ? '' : (q ? 'No matching books.' : 'No books yet. Import a PDF to start.');
  const shelf = $('shelf');
  shelf.replaceChildren();
  for (const book of books) {
    if (book.source === 'local') { shelf.append(localBookCard(book)); continue; }
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.className = 'book';
    btn.innerHTML = `
      <span class="cover" style="background:${book.coverColor}"></span>
      <span><span class="book-title"></span><br><span class="book-meta"></span><br>
      <span class="badge"></span></span>`;
    btn.querySelector('.cover').textContent = book.title.slice(0, 1);
    btn.querySelector('.book-title').textContent = book.title;
    btn.querySelector('.book-meta').textContent = `${book.author} · ${book.totalChapters} ch`;
    const badge = btn.querySelector('.badge');
    badge.textContent = 'Online only';
    isBookOffline(book).then((ok) => { if (ok) { badge.textContent = 'Offline ready'; badge.classList.add('ready'); } });
    btn.addEventListener('click', () => openBook(book));
    li.append(btn);
    shelf.append(li);
  }
}

function localBookCard(book) {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.className = 'book';
  btn.innerHTML = `
    <span class="cover" style="background:#5b4a7a">PDF</span>
    <span><span class="book-title"></span><br><span class="book-meta"></span><br>
    <span class="badge"></span></span>`;
  btn.querySelector('.book-title').textContent = book.title;
  btn.querySelector('.book-meta').textContent = `${book.author} · ${book.pageCount} pages`;
  const badge = btn.querySelector('.badge');
  if (book.textStatus === 'OCR_REQUIRED') {
    badge.textContent = 'Scanned – OCR required';
    badge.classList.add('warn');
  } else if (book.textStatus === 'OCR_IN_PROGRESS') {
    badge.textContent = `OCR paused · ${book.ocrDone || 0}/${book.pageCount} pages`;
    badge.classList.add('warn');
  } else if (book.textStatus === 'OCR_COMPLETED') {
    badge.textContent = 'On this device · OCR';
    badge.classList.add('ready');
  } else {
    badge.textContent = 'On this device';
    badge.classList.add('ready');
  }
  btn.addEventListener('click', () => openBook(book));
  li.append(btn);
  return li;
}

// ---------------------------------------------------------------------------
// Personal PDF import (stays in IndexedDB on this device)

let importAbort = null;

$('importInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const bar = $('importProgress');
  $('importBox').hidden = false;
  bar.hidden = false;
  bar.value = 0;
  $('cancelImport').textContent = 'Cancel';
  $('importLabel').textContent = `Importing “${file.name}”…`;
  $('importInput').disabled = true;
  importAbort = new AbortController();
  try {
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
    const record = await importPdf(file, {
      signal: importAbort.signal,
      onProgress: (done, total) => {
        bar.value = done / total;
        $('importLabel').textContent = `Extracting text… page ${done} of ${total}`;
      },
    });
    state.imports = await listImports();
    renderShelf();
    $('importLabel').textContent = record.textStatus === 'OCR_REQUIRED'
      ? `Imported “${record.title}”. It is scanned (no text layer) – open it and tap “Make readable” to run OCR on this device.`
      : `Imported “${record.title}” – ${record.pageCount} pages, ready to read and listen.`;
  } catch (err) {
    $('importLabel').textContent = err.name === 'AbortError' ? 'Import cancelled.' : 'Import failed: ' + err.message;
  } finally {
    importAbort = null;
    bar.hidden = true;
    $('importInput').disabled = false;
    $('cancelImport').textContent = 'Dismiss';
  }
});
$('cancelImport').addEventListener('click', () => {
  if (importAbort) importAbort.abort();
  else $('importBox').hidden = true;
});

// Deliberate per-book offline save: metadata + every chapter, or nothing.
async function saveBookOffline(book, meta) {
  const cache = await caches.open(BOOKS_CACHE);
  const urls = [book.path + 'meta.json', ...meta.chapters.flatMap((c) => [c.textPath, c.audioPath].filter(Boolean))]
    .map((u) => new URL(u, location.href).href);
  const responses = await Promise.all(urls.map(async (u) => {
    const r = await fetch(u, { cache: 'no-cache' });
    if (!r.ok) throw new Error('Missing file ' + u);
    return [u, r];
  }));
  await Promise.all(responses.map(([u, r]) => cache.put(u, r)));
}

// ---------------------------------------------------------------------------
// Reader

function showView(name) {
  $('libraryView').hidden = name !== 'library';
  $('readerView').hidden = name !== 'reader';
  $('player').hidden = name !== 'reader';
  $('backBtn').hidden = name !== 'reader';
  if (name === 'library') $('viewTitle').textContent = 'Library';
}

// ---------------------------------------------------------------------------
// OCR for scanned imports (runs on this device, resumable)

let ocrAbort = null;

function showOcrPanel(book) {
  $('player').hidden = true;
  $('chapterBar').hidden = true;
  const done = book.ocrDone || 0;
  const minutes = Math.max(1, Math.round(((book.pageCount - done) * 4) / 60));
  $('readerText').innerHTML = `<h2></h2>
    <p class="notice">This PDF is scanned – its pages are images, so there is no text to read aloud yet.
      OCR can turn the pages into text right here on your device (nothing is uploaded).</p>
    <p class="muted small" id="ocrInfo"></p>
    <progress id="ocrProgress" max="1" value="0"></progress>
    <div class="row"><button id="ocrStart" class="primary-btn" type="button"></button></div>
    <p class="muted small">Keep the app open while it works. You can pause and continue later; finished pages are kept.</p>`;
  $('readerText').querySelector('h2').textContent = book.title;
  $('ocrInfo').textContent = done
    ? `${done} of ${book.pageCount} pages done. About ${minutes} min left on a phone.`
    : `${book.pageCount} pages · roughly ${minutes} min on a phone. First run downloads the OCR engine (~15 MB) once.`;
  $('ocrProgress').value = done / book.pageCount;
  $('ocrStart').textContent = done ? 'Continue making readable' : 'Make readable (OCR)';
  $('ocrStart').addEventListener('click', () => (ocrAbort ? ocrAbort.abort() : startOcr(book)));
}

async function startOcr(book) {
  const btn = $('ocrStart');
  const info = $('ocrInfo');
  ocrAbort = new AbortController();
  btn.textContent = 'Pause';
  try {
    const { ocrInstalled, installOcr, runOcr } = await import('./ocr.js');
    if (!(await ocrInstalled())) {
      info.textContent = 'Downloading OCR engine (one time)…';
      await installOcr((p) => { $('ocrProgress').value = p; });
    }
    const t0 = Date.now();
    let first = book.ocrDone || 0;
    const updated = await runOcr(book, {
      signal: ocrAbort.signal,
      onProgress: (n, total) => {
        $('ocrProgress').value = n / total;
        const per = n > first ? (Date.now() - t0) / (n - first) : 0;
        const left = per ? Math.ceil(((total - n) * per) / 60000) : null;
        info.textContent = `Reading page ${Math.min(n + 1, total)} of ${total}…${left !== null ? ` about ${left} min left` : ''}`;
      },
    });
    state.imports = await listImports();
    ocrAbort = null;
    openBook(updated);
  } catch (err) {
    ocrAbort = null;
    state.imports = await listImports().catch(() => state.imports);
    const fresh = state.imports.find((b) => b.id === book.id) || book;
    if (state.book?.id !== book.id) return;
    showOcrPanel(fresh);
    if (err.name !== 'AbortError') $('ocrInfo').textContent = 'OCR stopped: ' + err.message + (navigator.onLine ? '' : ' (the first run needs internet to download the OCR engine)');
  }
}

async function openBook(book) {
  player.stop();
  state.book = book;
  $('viewTitle').textContent = book.title;
  showView('reader');
  const local = book.source === 'local';
  $('localTools').hidden = !local;
  $('chapterBar').hidden = false;

  if (local) {
    if (book.textStatus === 'OCR_REQUIRED' || book.textStatus === 'OCR_IN_PROGRESS') {
      showOcrPanel(book);
      prefs.set('lastBook', book.id);
      return;
    }
    state.meta = {
      chapters: book.sections.map((s, i) => ({
        chapterId: 's' + i,
        title: s.title,
        load: () => loadSectionText(book, s),
      })),
    };
  } else {
    try {
      const meta = await fetchJSON(book.path + 'meta.json');
      state.meta = {
        ...meta,
        chapters: meta.chapters.map((c) => ({
          ...c,
          load: async () => {
            const res = await fetch(c.textPath);
            if (!res.ok) throw new Error(res.status);
            return res.text();
          },
        })),
      };
    } catch {
      $('readerText').textContent = 'This book is not available offline yet. Connect once and open it to save it.';
      return;
    }
  }
  const sel = $('chapterSelect');
  sel.replaceChildren(...state.meta.chapters.map((c, i) => new Option(c.title, i)));
  const pos = prefs.get('pos.' + book.id, { chapter: 0, segment: 0 });
  await openChapter(pos.chapter, pos.segment);
  prefs.set('lastBook', book.id);
  // Curated books: save offline in the background (complete package or nothing).
  if (!local && 'caches' in self) saveBookOffline(book, state.meta).catch(() => {});
}

async function openChapter(index, segmentIndex = 0) {
  player.stop();
  const chapters = state.meta.chapters;
  state.chapterIndex = Math.max(0, Math.min(index, chapters.length - 1));
  const ch = chapters[state.chapterIndex];
  $('chapterSelect').value = state.chapterIndex;
  $('prevChapter').disabled = state.chapterIndex === 0;
  $('nextChapter').disabled = state.chapterIndex === chapters.length - 1;

  const article = $('readerText');
  article.textContent = 'Loading…';
  let text;
  try {
    text = await ch.load();
  } catch {
    article.textContent = 'This chapter could not be loaded. It may not be saved for offline use.';
    return;
  }

  const frag = document.createDocumentFragment();
  const h = document.createElement('h2');
  h.textContent = ch.title;
  frag.append(h);
  state.segments = [];
  const paragraphs = segmentText(text);
  // Drop a leading line that only repeats the chapter title.
  if (paragraphs[0]?.length === 1 && paragraphs[0][0].replace(/[^\w]/g, '').toLowerCase() === ch.title.replace(/[^\w]/g, '').toLowerCase()) paragraphs.shift();
  for (const sentences of paragraphs) {
    const p = document.createElement('p');
    sentences.forEach((s, k) => {
      const span = document.createElement('span');
      span.className = 'seg';
      span.dataset.seg = state.segments.length;
      span.textContent = s;
      p.append(span, k < sentences.length - 1 ? ' ' : '');
      state.segments.push({ id: `${ch.chapterId}-s${state.segments.length}`, text: s, el: span });
    });
    frag.append(p);
  }
  if (!state.segments.length) {
    const p = document.createElement('p');
    p.className = 'notice';
    p.textContent = 'No readable text on these pages (they may be images). Try the next section.';
    frag.append(p);
  }
  article.replaceChildren(frag);
  player.setSegments(state.segments, segmentIndex);
  highlight(segmentIndex, segmentIndex > 0);
  if (segmentIndex === 0) window.scrollTo(0, 0);
  savePosition();
}

function highlight(i, scroll = true) {
  document.querySelectorAll('.seg.speaking').forEach((el) => el.classList.remove('speaking'));
  const seg = state.segments[i];
  if (!seg || !prefs.get('follow', true)) return;
  if (player.state !== 'idle' || i > 0) seg.el.classList.add('speaking');
  if (scroll) seg.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

function savePosition() {
  if (!state.book) return;
  prefs.set('pos.' + state.book.id, { chapter: state.chapterIndex, segment: player.index });
}

// ---------------------------------------------------------------------------
// Read-along player

const piper = PiperEngine.supported() ? new PiperEngine() : null;
const system = WebSpeechEngine.supported() ? new WebSpeechEngine() : null;

const player = new ReadAlongPlayer({
  onSegment: (i) => { highlight(i); savePosition(); },
  onState: (s) => {
    const playing = s === 'playing' || s === 'loading';
    $('playBtn').textContent = playing ? '❚❚' : '▶';
    $('playBtn').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    if (s === 'loading') setSource(currentEngineLabel() + ' · preparing…');
    else setSource(currentEngineLabel());
    if (s === 'idle') document.querySelectorAll('.seg.speaking').forEach((el) => el.classList.remove('speaking'));
  },
  onEnd: async () => {
    // Continue into the next chapter.
    if (state.chapterIndex < state.meta.chapters.length - 1) {
      await openChapter(state.chapterIndex + 1, 0);
      player.play(0);
    }
  },
  onError: (err) => setSource('Speech stopped: ' + err.message, true),
});
player.rate = prefs.get('rate', 1);
$('rateSelect').value = String(player.rate);

function currentEngineLabel() {
  return player.engine ? player.engine.label : 'Offline speech unavailable – open Settings';
}

function setSource(text, warn = false) {
  $('playerSource').textContent = text;
  $('playerSource').classList.toggle('warn', warn);
}

async function selectEngine(kind) {
  state.engineKind = kind;
  prefs.set('engine', kind);
  if (kind === 'piper' && piper) {
    const id = prefs.get('piperVoice', PIPER_VOICES[0].id);
    if (!(await PiperEngine.isInstalled(id))) {
      player.engine = null;
      setSource('Piper voice not installed – open Settings ⚙︎ to install (one-time download)', true);
      return;
    }
    try {
      setSource('Loading Piper voice…');
      await piper.load(id);
      player.setEngine(piper);
      setSource(piper.label);
    } catch (err) {
      player.engine = null;
      setSource('Piper failed to load: ' + err.message, true);
    }
  } else if (kind === 'system' && system) {
    const name = prefs.get('systemVoice', null);
    system.voice = state.systemVoices.find((v) => v.name === name) || state.systemVoices.find((v) => v.default) || null;
    player.setEngine(system);
    setSource(system.label);
  } else {
    player.engine = null;
    setSource('Offline speech is not available in this browser', true);
  }
}

$('playBtn').addEventListener('click', () => {
  if (!player.engine) { openSettings(); return; }
  player.toggle();
});
$('stopBtn').addEventListener('click', () => { player.stop(); });
$('prevSeg').addEventListener('click', () => player.step(-1));
$('nextSeg').addEventListener('click', () => player.step(1));
$('rateSelect').addEventListener('change', (e) => {
  const rate = Number(e.target.value);
  prefs.set('rate', rate);
  player.setRate(rate);
});
// Tap a sentence to jump there.
$('readerText').addEventListener('click', (e) => {
  const el = e.target.closest('.seg');
  if (!el) return;
  const i = Number(el.dataset.seg);
  if (player.state === 'playing' || player.state === 'loading') player.play(i);
  else { player.index = i; highlight(i, false); savePosition(); }
});

// ---------------------------------------------------------------------------
// Navigation

$('backBtn').addEventListener('click', () => { ocrAbort?.abort(); player.stop(); state.book = null; showView('library'); renderShelf(); });

// Local PDF tools
$('openOriginal').addEventListener('click', async () => {
  const blob = await getPdfBlob(state.book.id);
  if (!blob) return;
  const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
  window.open(url, '_blank') || (location.href = url);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
});
$('deleteLocal').addEventListener('click', async () => {
  const book = state.book;
  if (!confirm(`Delete “${book.title}” from this device? The PDF and its extracted text will be removed.`)) return;
  player.stop();
  await deleteImport(book.id);
  localStorage.removeItem('ol.pos.' + book.id);
  state.imports = await listImports();
  state.book = null;
  showView('library');
  renderShelf();
});
$('search').addEventListener('input', renderShelf);
$('chapterSelect').addEventListener('change', (e) => openChapter(Number(e.target.value)));
$('prevChapter').addEventListener('click', () => openChapter(state.chapterIndex - 1));
$('nextChapter').addEventListener('click', () => openChapter(state.chapterIndex + 1));
document.addEventListener('visibilitychange', savePosition);

// ---------------------------------------------------------------------------
// Settings

async function refreshPiperStatus() {
  if (!piper) {
    $('piperStatus').textContent = 'Not supported in this browser (needs WebAssembly + module workers).';
    $('installVoice').disabled = true;
    return;
  }
  const id = $('piperVoice').value;
  const v = PIPER_VOICES.find((x) => x.id === id);
  const installed = await PiperEngine.isInstalled(id);
  $('installVoice').textContent = installed ? 'Installed ✓' : `Install voice (~${v.sizeMb + 34} MB, once)`;
  $('installVoice').disabled = installed;
  $('removeVoice').hidden = !installed;
  $('piperStatus').textContent = installed
    ? 'Stored on this device. Works in Airplane Mode.'
    : 'Downloads the open-source Piper engine and voice once; afterwards speech runs fully offline.';
}

async function refreshOfflineStatus() {
  const parts = [];
  parts.push('serviceWorker' in navigator && navigator.serviceWorker.controller ? 'App shell cached ✓' : 'App shell not cached yet (reload once online)');
  if (navigator.storage?.estimate) {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    parts.push(`Storage used ${(usage / 1048576).toFixed(0)} MB of ${(quota / 1048576).toFixed(0)} MB`);
  }
  if (navigator.storage?.persisted) parts.push((await navigator.storage.persisted()) ? 'Persistent storage ✓' : 'Storage may be evicted by the browser');
  $('offlineStatus').textContent = parts.join(' · ');
}

async function populateSystemVoices() {
  if (!system) { $('systemVoice').replaceChildren(new Option('Not supported', '')); return; }
  state.systemVoices = await WebSpeechEngine.voices();
  const sorted = [...state.systemVoices].sort((a, b) =>
    (b.lang.startsWith('en') - a.lang.startsWith('en')) || (b.localService - a.localService) || a.name.localeCompare(b.name));
  $('systemVoice').replaceChildren(...sorted.map((v) =>
    new Option(`${v.name} · ${v.lang}${v.localService ? ' · local' : ''}`, v.name)));
  const saved = prefs.get('systemVoice', null);
  if (saved) $('systemVoice').value = saved;
}

function openSettings() {
  $('fontSize').value = prefs.get('fontSize', 19);
  $('theme').value = prefs.get('theme', 'auto');
  $('followHighlight').checked = prefs.get('follow', true);
  document.querySelectorAll('input[name=engine]').forEach((r) => { r.checked = r.value === state.engineKind; });
  refreshPiperStatus();
  refreshOfflineStatus();
  $('settings').showModal();
}

$('settingsBtn').addEventListener('click', openSettings);
$('fontSize').addEventListener('input', (e) => { prefs.set('fontSize', Number(e.target.value)); applyReadingPrefs(); });
$('theme').addEventListener('change', (e) => { prefs.set('theme', e.target.value); applyReadingPrefs(); });
$('followHighlight').addEventListener('change', (e) => { prefs.set('follow', e.target.checked); highlight(player.index, false); });
document.querySelectorAll('input[name=engine]').forEach((r) => r.addEventListener('change', () => selectEngine(r.value)));
$('piperVoice').addEventListener('change', async (e) => {
  prefs.set('piperVoice', e.target.value);
  await refreshPiperStatus();
  if (state.engineKind === 'piper') selectEngine('piper');
});
$('systemVoice').addEventListener('change', (e) => {
  prefs.set('systemVoice', e.target.value);
  if (state.engineKind === 'system') selectEngine('system');
});

$('installVoice').addEventListener('click', async () => {
  const id = $('piperVoice').value;
  const bar = $('installProgress');
  bar.hidden = false; bar.value = 0;
  $('installVoice').disabled = true;
  $('piperStatus').textContent = 'Downloading… keep this screen open.';
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
    await PiperEngine.install(id, (p) => { bar.value = p; });
    document.querySelector('input[name=engine][value=piper]').checked = true;
    await selectEngine('piper');
  } catch (err) {
    $('piperStatus').textContent = 'Install failed: ' + err.message + (navigator.onLine ? '' : ' (you are offline)');
    $('installVoice').disabled = false;
    return;
  } finally {
    bar.hidden = true;
  }
  refreshPiperStatus();
});

$('removeVoice').addEventListener('click', async () => {
  const id = $('piperVoice').value;
  if (piper?.voiceId === id) { player.stop(); piper.dispose(); player.engine = null; }
  await PiperEngine.uninstall(id);
  refreshPiperStatus();
  if (state.engineKind === 'piper') selectEngine('piper');
});

$('testVoice').addEventListener('click', () => {
  const engine = player.engine;
  if (!engine) return;
  engine.unlock();
  engine.cancel();
  engine.speak('This is your offline reading voice. Every word is generated on this device.').catch((e) => {
    if (e.name !== 'AbortError') $('piperStatus').textContent = 'Test failed: ' + e.message;
  });
});

// ---------------------------------------------------------------------------
// Boot

async function boot() {
  $('piperVoice').replaceChildren(...PIPER_VOICES.map((v) => new Option(v.label, v.id)));
  $('piperVoice').value = prefs.get('piperVoice', PIPER_VOICES[0].id);
  if (!piper) document.querySelector('input[name=engine][value=piper]').disabled = true;
  await populateSystemVoices();
  if (state.engineKind === 'piper' && !piper) state.engineKind = 'system';
  await selectEngine(state.engineKind);
  await loadCatalog();
  const last = prefs.get('lastBook', null);
  const book = allBooks().find((b) => b.id === last);
  if (book && location.hash === '#resume') openBook(book);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
  }
}

boot();

// Exposed for automated tests only.
window.__offlineLibrary = { state, player, piper, system, selectEngine, openBook };
