'use strict';
/* Photo Layout Studio, renderer process. */
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const api = window.api;
  const R = window.Render;
  const LAY = window.Layouts;
  const DPR = () => window.devicePixelRatio || 1;
  const uid = () => Math.random().toString(36).slice(2, 10);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // the desktop app serves files through pls://; the Android app serves them from its own origin (window.PLS_BASE = '/')
  const URL_BASE = window.PLS_BASE || 'pls://';
  const TOUCH = !!window.PLS_TOUCH;
  const fileUrl = (p) => URL_BASE + 'file/?p=' + encodeURIComponent(p);
  const thumbUrl = (p, s = 256) => `${URL_BASE}thumb/?s=${s}&p=${encodeURIComponent(p)}`;
  const baseName = (p) => {
    const t = String(p);
    if (/^content:/i.test(t)) { try { return decodeURIComponent(t.replace(/[?#].*$/, '')).split(/[\\/:]/).filter(Boolean).pop() || t; } catch (_) { return t; } }
    return t.split(/[\\/]/).pop();
  };
  const fmtIn = (v) => (Math.round(v * 1000) / 1000).toString().replace(/^0\./, '.') + '"';

  // ------------------------------------------------------------------ constants
  const SIZE_PRESETS = [
    { id: 'cal', name: 'Calendar photo page, 11 × 8.5 in', w: 11, h: 8.5 },
    { id: 'p85x11', name: 'Portrait page, 8.5 × 11 in', w: 8.5, h: 11 },
    { id: 's12', name: 'Square, 12 × 12 in', w: 12, h: 12 },
    { id: 's8', name: 'Square, 8 × 8 in', w: 8, h: 8 },
    { id: 'l10x8', name: 'Print, 10 × 8 in', w: 10, h: 8 },
    { id: 'p8x10', name: 'Print, 8 × 10 in', w: 8, h: 10 },
    { id: 'l14x11', name: 'Print, 14 × 11 in', w: 14, h: 11 },
    { id: 'p11x14', name: 'Print, 11 × 14 in', w: 11, h: 14 },
    { id: 'l7x5', name: 'Card or print, 7 × 5 in', w: 7, h: 5 },
    { id: 'p5x7', name: 'Card or print, 5 × 7 in', w: 5, h: 7 },
    { id: 'l6x4', name: 'Print, 6 × 4 in', w: 6, h: 4 },
    { id: 'p4x6', name: 'Print, 4 × 6 in', w: 4, h: 6 },
    { id: 'l20x16', name: 'Poster, 20 × 16 in', w: 20, h: 16 },
    { id: 'p16x20', name: 'Poster, 16 × 20 in', w: 16, h: 20 },
    { id: 'l18x12', name: 'Poster, 18 × 12 in', w: 18, h: 12 },
    { id: 'custom', name: 'Custom size', w: 0, h: 0 },
  ];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // Background and layout per month, in the spirit of the 2024 and 2025 calendars
  const CAL_PLAN = [
    { bg: 'sky-blue-wash', layout: '3-across' }, { bg: 'lavender-wash', layout: '4-grid' },
    { bg: 'mint-wash', layout: '2-stagger' }, { bg: 'blush-wash', layout: '4-collage' },
    { bg: 'peach-wash', layout: '4-bigright' }, { bg: 'butter-wash', layout: '3-wideleft' },
    { bg: 'periwinkle-wash', layout: '6-feature' }, { bg: 'sage-wash', layout: '7-feature' },
    { bg: 'pumpkin-glow', layout: '6-feature' }, { bg: 'sand-wash', layout: '5-tallmid' },
    { bg: 'midnight-navy', layout: '5-bigtop' }, { bg: 'evergreen', layout: '3-bigleft' },
  ];
  const FONTS = ['Georgia', 'Segoe UI', 'Segoe UI Semibold', 'Arial', 'Calibri', 'Cambria', 'Century Gothic', 'Garamond',
    'Palatino Linotype', 'Book Antiqua', 'Times New Roman', 'Trebuchet MS', 'Verdana', 'Tahoma', 'Bahnschrift',
    'Franklin Gothic Medium', 'Segoe Script', 'Segoe Print', 'Lucida Handwriting', 'Brush Script MT', 'Gabriola', 'Ink Free', 'Comic Sans MS'];
  const SWATCHES = ['#ffffff', '#f8f2e6', '#efe6d8', '#cfe4f4', '#ddd2ef', '#bfe5d8', '#f7c3ab', '#f5cad0', '#fde2a2',
    '#c9dcb8', '#8f99da', '#1f2f5c', '#1d4a32', '#6e1f2f', '#33363b', '#000000'];
  const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];

  const defaultStyle = () => ({ margin: 0.375, gutter: 0.125, borderW: 0, borderColor: '#ffffff', radius: 0, shadow: false });

  // ------------------------------------------------------------------ state
  const S = {
    project: null,
    projectPath: null,
    pageIndex: 0,
    sel: null, // {type:'slot'|'text', index}
    advanced: false,
    guides: false,
    zoomIdx: 2,
    ppi: 60,
    libSel: new Set(),
    libAnchor: null,
    libList: [],
    layoutFilter: 'all',
    history: [],
    future: [],
    dirty: false,
    bgManifest: [],
    sets: [],
    lastSet: null,
  };
  const page = () => S.project.pages[S.pageIndex];
  const innerAspect = () => {
    const m = page().fullBleed ? 0 : page().style.margin;
    return (S.project.size.w - 2 * m) / (S.project.size.h - 2 * m);
  };

  function newPhoto(path) { return { path, zoom: 1, ox: 0, oy: 0, rot90: 0, fit: 'cover', flip: false, filter: 'none' }; }
  /** a photo moved to a spot of another shape keeps its framing: same center and about the same amount of the picture */
  function carryPhoto(ph, fromAspect, toAspect) {
    if (!ph) return null;
    const pe = preview.get(ph.path);
    if (!pe || pe.state !== 'ok') return JSON.parse(JSON.stringify(ph));
    return window.PhotoEditor.refit(ph, pe.w, pe.h, fromAspect, toAspect);
  }
  function slotAspect(pg, slot) { const a = R.photoArea(slot, R.slotRect(S.project, pg, slot)); return a.w / a.h; }

  function slotsFromLayout(layout) {
    return layout.slots.map((s) => ({
      fx: s.fx, fy: s.fy, fw: s.fw, fh: s.fh, rot: s.rot || 0, frame: s.frame || null,
      kind: layout.free ? 'free' : 'tile', photo: null,
    }));
  }

  function makePage(name, layoutId, bgId, style) {
    const lay = LAY.byId(layoutId, 11 / 8.5) || LAY.byId('4-grid');
    return {
      id: uid(), name, layoutId: lay.id, slots: slotsFromLayout(lay), fullBleed: !!lay.fullBleed, layoutShadow: !!lay.shadow,
      bg: bgId ? { type: 'preset', id: bgId } : { type: 'color', color: '#ffffff' }, style: style ? { ...style } : defaultStyle(), texts: [], stickers: [],
    };
  }

  function makeProject(opts) {
    const p = {
      version: 1, name: opts.name || 'My Layout', size: { w: opts.w, h: opts.h }, dpi: 300, bleed: 0.125, pages: [], calendar: { groups: {}, hidden: [], sets: opts.sets || [] },
      library: (S.project && opts.keepLibrary) ? S.project.library : { folders: [], photos: [] },
    };
    if (opts.template === 'calendar') {
      const cover = makePage('Cover', 'mosaic-20-7', 'cream-paper', { ...defaultStyle(), margin: 0.2, gutter: 0.1 });
      p.pages.push(cover);
      MONTHS.forEach((m, i) => {
        const plan = CAL_PLAN[i];
        const photoPage = makePage(opts.year ? `${m} ${opts.year}` : m, plan.layout, plan.bg);
        p.pages.push(photoPage);
        if (opts.datePages) p.pages.push(makeGridPage(i, +opts.year || new Date().getFullYear() + 1, photoPage.bg));
      });
    } else {
      const n = Math.max(1, Math.min(60, opts.count || 1));
      for (let i = 0; i < n; i++) p.pages.push(makePage(n === 1 ? 'Page' : `Page ${i + 1}`, '4-grid', 'cream-paper'));
    }
    // mosaic layouts store their generated slots
    p.pages.forEach((pg) => {
      if (/^mosaic/.test(pg.layoutId)) pg.slots = slotsFromLayout(LAY.byId(pg.layoutId, p.size.w / p.size.h));
    });
    return p;
  }

  // ------------------------------------------------------------------ history
  const snapshot = () => JSON.stringify({ name: S.project.name, size: S.project.size, dpi: S.project.dpi, bleed: S.project.bleed, safe: S.project.safe, spiral: S.project.spiral, pages: S.project.pages, calendar: S.project.calendar || {} });
  function pushHistory(before) {
    if (before === snapshot()) return;
    S.history.push(before);
    if (S.history.length > 150) S.history.shift();
    S.future = [];
    markDirty();
  }
  function mutate(fn, opts = {}) {
    const before = snapshot();
    fn();
    pushHistory(before);
    if (!opts.keepSel) validateSel();
    render(opts.full !== false);
  }
  function restore(json) {
    const o = JSON.parse(json);
    Object.assign(S.project, o);
    S.pageIndex = clamp(S.pageIndex, 0, S.project.pages.length - 1);
    validateSel();
    markDirty();
    render(true);
    syncPanels();
    markThumbsDirty();
  }
  function undo() { if (!S.history.length) return; S.future.push(snapshot()); restore(S.history.pop()); }
  function redo() { if (!S.future.length) return; S.history.push(snapshot()); restore(S.future.pop()); }

  let autosaveTimer = null;
  function markDirty() {
    S.dirty = true;
    updateTitle();
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(autosave, 800);
  }
  function autosave() {
    try {
      localStorage.setItem('pls.autosave', JSON.stringify({ project: projectForDisk(), projectPath: S.projectPath, pageIndex: S.pageIndex, dirty: S.dirty }));
    } catch (_) { /* storage full or unavailable */ }
  }
  function updateTitle() {
    api.setTitle(`${S.project.name}${S.dirty ? ' •' : ''} - Photo Layout Studio`);
    $('#btnUndo').disabled = !S.history.length;
    $('#btnRedo').disabled = !S.future.length;
  }

  function validateSel() {
    if (!S.sel) return;
    const pg = page();
    if (S.sel.type === 'slot' && !pg.slots[S.sel.index]) S.sel = null;
    else if (S.sel.type === 'text' && !(pg.texts || [])[S.sel.index]) S.sel = null;
    else if (S.sel.type === 'sticker' && !(pg.stickers || [])[S.sel.index]) S.sel = null;
  }

  // ------------------------------------------------------------------ image caches
  const preview = new Map();
  const aspectOf = new Map();
  const PREVIEW_MAX = window.PLS_ANDROID ? 1400 : 1600;
  let renderQueued = false;
  function scheduleRender() {
    if (renderQueued || !S.project) return;
    renderQueued = true;
    requestAnimationFrame(() => { renderQueued = false; drawEditor(); queueThumbs(); if (!$('#previewBack').hidden) drawPreview(); });
  }
  const loadQueue = [];
  let loadActive = 0;
  const LOAD_CONCURRENCY = 2;
  function getPreview(path) {
    let e = preview.get(path);
    if (!e) {
      e = { state: 'queued', used: performance.now(), tries: 0 };
      preview.set(path, e);
      const onPage = S.project && page().slots.some((s) => s.photo && s.photo.path === path);
      if (onPage) loadQueue.unshift(path); else loadQueue.push(path);
      pumpQueue();
    }
    e.used = performance.now();
    return e.state === 'ok' ? e : null;
  }
  /** photos of a page: its spots, its dates and a photo background */
  function pagePaths(pg) {
    if (!pg) return [];
    const out = pg.slots.filter((s) => s.photo).map((s) => s.photo.path);
    Object.values(pg.dayPhotos || {}).forEach((ph) => ph && out.push(ph.path));
    if (pg.bg && pg.bg.type === 'image' && pg.bg.path) out.push(pg.bg.path);
    return out;
  }
  /** the photos on screen right now: the page being edited, and the page(s) the preview is showing */
  function onScreenPaths() {
    const set = new Set(pagePaths(page()));
    if (!$('#previewBack').hidden) { const it = pvItems()[pvIndex] || []; it.forEach((i) => pagePaths(S.project.pages[i]).forEach((p) => set.add(p))); }
    return set;
  }
  function pumpQueue() {
    while (loadActive < LOAD_CONCURRENCY && loadQueue.length) {
      // what's on screen first
      const cur = onScreenPaths();
      let idx = loadQueue.findIndex((p) => cur.has(p));
      if (idx < 0) idx = 0;
      const path = loadQueue.splice(idx, 1)[0];
      const e = preview.get(path);
      if (!e || e.state !== 'queued') continue;
      loadActive++;
      loadPreview(path, e).finally(() => { loadActive--; pumpQueue(); });
    }
  }
  async function loadPreview(path, e) {
    e.state = 'loading';
    const img = new Image();
    try {
      img.src = fileUrl(path);
      await img.decode();
      const nw = img.naturalWidth, nh = img.naturalHeight;
      const k = Math.min(1, PREVIEW_MAX / Math.max(nw, nh));
      // Draw through a canvas: canvas drawImage applies the EXIF rotation before scaling,
      // while createImageBitmap's resize scales the unrotated pixels and stretches phone photos.
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(nw * k));
      cv.height = Math.max(1, Math.round(nh * k));
      const cx = cv.getContext('2d');
      cx.imageSmoothingQuality = 'high';
      cx.drawImage(img, 0, 0, cv.width, cv.height);
      e.img = cv;
      e.w = cv.width; e.h = cv.height; e.natW = nw; e.natH = nh;
      e.state = 'ok';
      aspectOf.set(path, nw / nh);
      if (!(mini.get(path) || {}).img) mini.set(path, shrink(cv, nw, nh));
      evictPreviews();
    } catch (err) {
      e.tries++;
      if (e.tries < 3) {
        e.state = 'queued';
        setTimeout(() => { loadQueue.push(path); pumpQueue(); }, 400 * e.tries);
      } else {
        e.state = 'err';
        toast(`Couldn't open ${baseName(path)}. It may be missing, or in a format this app can't read${window.PLS_ANDROID ? '' : ' (HEIC isn\'t supported; convert to JPG)'}.`);
      }
    } finally {
      img.src = '';
    }
    scheduleRender();
  }
  // ---- small copies (about 360 px) for the page strip; cheap enough to keep every one
  const MINI_MAX = 360;
  const mini = new Map();
  const miniQueue = [];
  let miniActive = false;
  function shrink(src, nw, nh) {
    const k = Math.min(1, MINI_MAX / Math.max(src.width, src.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * k)); c.height = Math.max(1, Math.round(src.height * k));
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    return { state: 'ok', img: c, w: c.width, h: c.height, natW: nw, natH: nh };
  }
  function getMini(path) {
    const p = preview.get(path);
    if (p && p.state === 'ok') return p;
    let e = mini.get(path);
    if (!e) { e = { state: 'queued' }; mini.set(path, e); miniQueue.push(path); setTimeout(pumpMini, 0); }
    return e.state === 'ok' ? e : null;
  }
  /** strip copies load one at a time, and only while nothing on screen is waiting */
  function pumpMini() {
    if (miniActive || !miniQueue.length) return;
    if (loadActive > 0 || loadQueue.length) { setTimeout(pumpMini, 400); return; }
    miniActive = true;
    const path = miniQueue.shift();
    const e = mini.get(path);
    const img = new Image();
    const finish = () => { img.src = ''; miniActive = false; setTimeout(pumpMini, 0); };
    if (!e || e.state === 'ok') { finish(); return; }
    img.onload = () => { const m = shrink(img, img.naturalWidth, img.naturalHeight); Object.assign(e, m); markThumbsDirty(); finish(); };
    img.onerror = () => { e.state = 'err'; finish(); };
    img.src = fileUrl(path);
  }
  function evictPreviews() {
    if (preview.size <= 160) return;
    const keep = onScreenPaths();
    const items = [...preview.entries()].filter(([p, e]) => e.state === 'ok' && !keep.has(p)).sort((a, b) => a[1].used - b[1].used);
    for (const [p, e] of items.slice(0, preview.size - (window.PLS_ANDROID ? 70 : 140))) { if (e.img) { e.img.width = e.img.height = 0; } preview.delete(p); }
  }
  function whenPreviewsReady(paths) {
    return Promise.all(paths.map((p) => { getPreview(p); const e = preview.get(p); return e.state === 'loading' || e.state === 'queued' ? new Promise((res) => {
      const t = setInterval(() => { if (e.state === 'ok' || e.state === 'err') { clearInterval(t); res(); } }, 40);
    }) : Promise.resolve(); }));
  }

  // built-in art ships in assets/; imported art is served from the user library
  const USER_ART = URL_BASE + 'user/';
  const userUrl = (rel, v) => USER_ART + rel + (v ? `?v=${v}` : '');
  const stkSrc = (m) => (m.user ? userUrl(m.file, m.v) : 'assets/stickers/' + m.file);
  const stkThumb = (m) => (m.user ? userUrl(m.thumb, m.v) : 'assets/stickers/' + (m.thumb || m.file));
  const bgSrc = (b) => (b.user ? userUrl(b.file, b.v) : 'assets/backgrounds/' + b.file);
  const bgThumb = (b) => (b.user ? userUrl(b.thumb, b.v) : 'assets/backgrounds/' + b.thumb);

  const bgCache = new Map();
  /** Load an art image; a failed load is tried again a few times (a busy machine can fail a large image once). */
  function loadArtImage(cache, id, url, onOk) {
    let e = cache.get(id);
    if (e && e.state === 'err' && e.tries < 4 && performance.now() - e.at > 2500) e.state = 'retry';
    if (!e || e.state === 'retry') {
      const tries = e ? e.tries + 1 : 1;
      e = { state: 'loading', tries, at: 0 };
      cache.set(id, e);
      if (!url) { e.state = 'err'; e.tries = 99; return e; }
      const img = new Image();
      e.p = new Promise((res) => {
        img.onload = () => { e.img = img; e.w = img.naturalWidth; e.h = img.naturalHeight; e.state = 'ok'; if (onOk) onOk(e); scheduleRender(); markThumbsDirty(); res(); };
        img.onerror = () => {
          e.state = 'err'; e.at = performance.now();
          if (e.tries < 4) setTimeout(scheduleRender, 2600); else if (!e.told) { e.told = true; toast(`Couldn't load ${id.replace(/^u-(bg-)?(r-)?/, '').replace(/-/g, ' ')}. Its image file may be missing; re-import it or pick another.`); }
          res();
        };
      });
      img.src = url;
    }
    return e;
  }
  function getBackground(id) {
    const meta = S.bgManifest.find((b) => b.id === id);
    const e = loadArtImage(bgCache, id, meta ? bgSrc(meta) : null);
    return e.state === 'ok' ? e : null;
  }
  const bgMini = new Map();
  /** the small tile image, for the page strip */
  function getBackgroundMini(id) {
    const full = bgCache.get(id);
    if (full && full.state === 'ok') return full;
    const meta = S.bgManifest.find((b) => b.id === id);
    const e = loadArtImage(bgMini, id, meta ? bgThumb(meta) : null);
    return e.state === 'ok' ? e : null;
  }

  const stkCache = new Map();
  function stickerMeta(sid) { return (S.stkManifest || []).find((m) => m.id === sid); }
  function stickerAspect(sid) { const m = stickerMeta(sid); return m ? m.h / m.w : 1; }
  function loadSticker(sid) {
    let e = stkCache.get(sid);
    if (!e) {
      e = { state: 'loading' };
      stkCache.set(sid, e);
      const meta = stickerMeta(sid);
      if (!meta) { e.state = 'err'; e.p = Promise.resolve(); return e; }
      const img = new Image();
      e.p = new Promise((res) => {
        img.onload = () => { e.img = img; e.w = meta.w; e.h = meta.h; e.state = 'ok'; scheduleRender(); markThumbsDirty(); res(); };
        img.onerror = () => { e.state = 'err'; setTimeout(() => { if (stkCache.get(sid) === e) stkCache.delete(sid); scheduleRender(); }, 2600); res(); };
      });
      img.src = stkSrc(meta);
    }
    return e;
  }
  function getSticker(sid) { const e = loadSticker(sid); return e.state === 'ok' ? e : null; }
  function stickersReady(pages) {
    const ids = new Set();
    pages.forEach((pg) => (pg.stickers || []).forEach((st) => ids.add(st.sid)));
    return Promise.all([...ids].map((id) => loadSticker(id).p));
  }

  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* storage unavailable */ } };

  /** which edge of this page the spiral binds on: date pages and the cover at the top, photo pages at the bottom (calendars only) */
  const spiralEdge = () => (S.project.pages.some((p) => p.kind === 'grid') ? (page().kind === 'grid' || S.pageIndex === 0 ? 'top' : 'bottom') : null);
  const editorEnv = () => ({
    getPhoto: getPreview, getBackground, getSticker, editor: true, guides: S.guides, spiralEdge: spiralEdge(),
    isMissing: (p) => (preview.get(p) || {}).state === 'err',
  });

  // ------------------------------------------------------------------ toast + modal
  let toastTimer = null;
  function toast(msg, ms = 3600) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }
  function openModal(html, onMount) {
    $('#modal').innerHTML = html;
    $('#modalBack').hidden = false;
    if (onMount) onMount($('#modal'));
  }
  let modalCleanup = null;
  function closeModal() {
    if (modalCleanup) { const f = modalCleanup; modalCleanup = null; try { f(); } catch (_) { /* already gone */ } }
    $('#modalBack').hidden = true; $('#modal').innerHTML = ''; $('#modal').classList.remove('wide', 'dm-modal');
  }
  function confirmModal(title, body, okLabel = 'OK', danger = false) {
    return new Promise((res) => {
      openModal(`<h2>${esc(title)}</h2><p class="sub">${body}</p><div class="actions"><button class="btn ghost" data-r="0">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(okLabel)}</button></div>`,
        (m) => m.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => { closeModal(); res(b.dataset.r === '1'); })));
    });
  }

  // ------------------------------------------------------------------ stage
  const canvas = $('#pageCanvas');
  const overlay = $('#overlay');
  function layoutStage() {
    const sc = $('#stageScroll');
    const availW = Math.max(200, sc.clientWidth - 40);
    const availH = Math.max(200, sc.clientHeight - 36);
    const { w, h } = S.project.size;
    const fit = Math.min(availW / w, availH / h);
    S.ppi = fit * ZOOMS[S.zoomIdx];
    const cw = Math.round(w * S.ppi), ch = Math.round(h * S.ppi);
    const stage = $('#stage');
    stage.style.width = cw + 'px';
    stage.style.height = ch + 'px';
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    canvas.width = Math.round(cw * DPR());
    canvas.height = Math.round(ch * DPR());
    $('#zoomLabel').textContent = ZOOMS[S.zoomIdx] === 1 ? 'Fit' : Math.round(ZOOMS[S.zoomIdx] * 100) + '%';
  }
  function drawEditor() {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    R.renderPage(ctx, S.project, page(), S.ppi * DPR(), editorEnv());
  }

  function buildOverlay() {
    const pg = page();
    overlay.classList.toggle('adv', S.advanced);
    let html = '';
    if (pg.kind === 'grid') {
      const L = window.Cal.layout(S.project, pg);
      L.cells.forEach((c) => {
        if (!c.day) return;
        html += `<div class="daycell" data-day="${c.day}" title="${window.Cal.MONTHS[pg.month]} ${c.day}: click to edit, or drag its photo onto another date" style="left:${c.x * S.ppi}px;top:${c.y * S.ppi}px;width:${c.w * S.ppi}px;height:${c.h * S.ppi}px"></div>`;
      });
    }
    const stkHtml = (behind) => (pg.stickers || []).map((st, i) => {
      if (!!st.behind !== behind) return '';
      const r = R.stickerRect(S.project, st, stickerAspect(st.sid));
      const sel = S.sel && S.sel.type === 'sticker' && S.sel.index === i;
      const w = r.w * S.ppi, h = r.h * S.ppi;
      return `<div class="stk ${sel ? 'sel' : ''} ${behind ? 'behind' : ''}" data-stk="${i}" title="${esc((stickerMeta(st.sid) || {}).name || 'Sticker')}" style="left:${r.cx * S.ppi - w / 2}px;top:${r.cy * S.ppi - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${r.rot}deg)">`
        + (sel ? '<span class="handle se" data-h="se" title="Drag to resize"></span><span class="handle rot" data-h="rot" title="Drag to rotate"></span>' : '') + '</div>';
    }).join('');
    html += stkHtml(true);
    pg.slots.forEach((slot, i) => {
      const r = R.slotRect(S.project, pg, slot);
      const sel = S.sel && S.sel.type === 'slot' && S.sel.index === i;
      const cls = ['slot', sel ? 'sel' : '', sel && slot.photo && !S.advanced ? 'pan' : ''].join(' ');
      html += `<div class="${cls}" data-slot="${i}" style="left:${r.x * S.ppi}px;top:${r.y * S.ppi}px;width:${r.w * S.ppi}px;height:${r.h * S.ppi}px;transform:rotate(${r.rot}deg)">`;
      if (S.advanced) html += `<span class="slot-num">${i + 1}</span>`;
      if (sel && S.advanced) html += '<span class="handle nw" data-h="nw"></span><span class="handle ne" data-h="ne"></span><span class="handle sw" data-h="sw"></span><span class="handle se" data-h="se"></span>'
        + '<span class="handle edge n" data-h="n" title="Drag this edge"></span><span class="handle edge s" data-h="s" title="Drag this edge"></span><span class="handle edge e" data-h="e" title="Drag this edge"></span><span class="handle edge w" data-h="w" title="Drag this edge"></span>';
      html += '</div>';
    });
    html += stkHtml(false);
    (pg.texts || []).forEach((t, i) => {
      const W = S.project.size.w * S.ppi, H = S.project.size.h * S.ppi;
      const sel = S.sel && S.sel.type === 'text' && S.sel.index === i;
      html += `<div class="tbox ${sel ? 'sel' : ''}" data-text="${i}" style="left:${t.fx * W}px;top:${t.fy * H}px;width:${t.fw * W}px;height:${t.fh * H}px"><span class="handle se" data-h="se"></span></div>`;
    });
    (S.snapGuides || []).forEach((g) => { html += `<div class="snap-guide ${g.axis}" style="${g.axis === 'x' ? 'left' : 'top'}:${g.v * S.ppi}px"></div>`; });
    overlay.innerHTML = html;
  }

  function render(full = true) {
    if (!S.project) return;
    if (full) layoutStage();
    drawEditor();
    buildOverlay();
    renderTools();
    renderPageTabs();
    renderStoryboard();
    updateUsedMarks();
    updateTitle();
    if (full) syncPagePanel();
    highlightCurrentLayout();
    highlightCurrentBg();
    syncTextPanel();
  }

  // ------------------------------------------------------------------ photo tools bar
  function renderTools() {
    const bar = $('#photoTools');
    const pg = page();
    let html = '';
    let hint = '';
    if (S.sel && S.sel.type === 'slot') {
      const slot = pg.slots[S.sel.index];
      if (slot && slot.photo) {
        const ph = slot.photo;
        html += `<button data-t="edit" class="edit-btn" title="Crop, filters, rotate">Edit photo</button><span class="sep"></span>`;
        html += `<button data-t="zout" title="Zoom out">−</button><input type="range" data-t="zoom" min="100" max="600" value="${Math.round(ph.zoom * 100)}" title="Zoom"><button data-t="zin" title="Zoom in">+</button><span class="sep"></span>`;
        html += `<button data-t="rot" title="Rotate 90°"><svg><use href="#i-rotate"/></svg></button><button data-t="flip" class="${ph.flip ? 'on' : ''}" title="Mirror"><svg><use href="#i-flip"/></svg></button><span class="sep"></span>`;
        html += `<button data-t="remove" title="Take the photo out of this spot (Delete)"><svg><use href="#i-trash"/></svg>Remove</button>`;
        hint = 'Click a photo to open the editor (crop window, filters, rotate). Drag a photo onto another to swap them. Scroll to zoom.';
        const pe = preview.get(ph.path);
        if (pe && pe.state === 'ok') {
          const r = R.slotRect(S.project, pg, slot);
          const area = R.photoArea(slot, r);
          const pl = R.imagePlacement(ph, pe.natW, pe.natH, area.w, area.h);
          const eff = Math.round(1 / pl.s);
          hint += `  ·  ${baseName(ph.path)}: about ${eff} dpi at this size${eff < 150 ? ' (may print soft)' : ''}`;
        }
      } else if (slot) {
        html += '<span class="muted">Empty photo spot</span>';
        hint = 'Drag a photo from the library onto this spot, or double-click a photo in the library.';
      }
      if (S.advanced && slot) {
        html += `<span class="sep"></span><span class="muted">Tilt</span><input type="range" data-t="tilt" min="-25" max="25" step="0.5" value="${slot.rot || 0}">`;
        html += `<button data-t="front" title="Bring to front"><svg><use href="#i-front"/></svg></button><button data-t="back" title="Send to back">Back</button>`;
        html += `<button data-t="delslot" title="Delete this photo spot"><svg><use href="#i-trash"/></svg>Spot</button>`;
        hint = 'Advanced edit: drag to move the spot, drag the edges or corners to resize. Edges snap to nearby spots, text, the margins and the page center (hold Alt to place freely).';
      }
    } else if (S.sel && S.sel.type === 'sticker' && (pg.stickers || [])[S.sel.index]) {
      const st = pg.stickers[S.sel.index];
      const meta = stickerMeta(st.sid) || {};
      html += `<span class="muted">${esc(meta.name || 'Sticker')}</span><span class="sep"></span>`;
      html += `<span class="muted">Size</span><input type="range" data-t="ksize" min="2" max="120" value="${Math.round(st.fw * 100)}" title="Size">`;
      html += `<span class="muted">Turn</span><input type="range" data-t="krot" min="-180" max="180" value="${Math.round(st.rot || 0)}" title="Rotate">`;
      html += `<span class="muted">Fade</span><input type="range" data-t="kop" min="10" max="100" value="${Math.round((st.opacity == null ? 1 : st.opacity) * 100)}" title="Opacity">`;
      html += `<span class="sep"></span><label class="tint-pick ${st.tint ? 'on' : ''}" title="Stamp color: recolor the sticker in one ink color"><input type="color" data-t="ktint" value="${st.tint || '#6b5a4a'}"><span>Stamp</span></label>`;
      if (st.tint) html += '<button data-t="knotint" title="Back to the original colors">Original</button>';
      html += `<button data-t="kflip" class="${st.flip ? 'on' : ''}" title="Mirror"><svg><use href="#i-flip"/></svg></button>`;
      html += `<button data-t="kbehind" class="${st.behind ? 'on' : ''}" title="Tuck the sticker behind the photos">Behind photos</button>`;
      html += '<button data-t="kdup" title="Duplicate"><svg><use href="#i-copy"/></svg></button><button data-t="kdel" title="Delete (Delete key)"><svg><use href="#i-trash"/></svg></button>';
      hint = 'Drag to move. Drag the corner to resize, or the round handle on top to rotate (hold Shift to turn freely). It snaps to nearby edges and centers (hold Alt to place freely). Arrow keys nudge it.';
    } else if (pg.kind === 'grid' && !(S.sel && S.sel.type === 'text')) {
      html += `<span class="muted">${window.Cal.MONTHS[pg.month]} ${pg.year} date page</span><button data-t="events">All events…</button><button data-t="calset">Calendar settings</button>`;
      hint = TOUCH ? 'Tap a date to edit its events, photo and look. To put a photo on a date, tap it in the library, then tap the date. Drag one date\'s photo onto another date to swap them.'
        : 'Click a date to edit its events, photo and look. Drag a photo from the library onto a date to put it there, or drag one date\'s photo onto another date to swap them.';
    } else if (S.sel && S.sel.type === 'text') {
      html += '<span class="muted">Text box</span><button data-t="edittext">Edit text</button><button data-t="deltext"><svg><use href="#i-trash"/></svg>Delete</button>';
      hint = 'Drag to move. Drag the corner handle to resize. Edit wording and style in the Text panel.';
    }
    if (S.advanced && pg.kind !== 'grid') {
      html += `${html ? '<span class="sep"></span>' : ''}<button data-t="addslot"><svg><use href="#i-plus"/></svg>Photo spot</button><button data-t="addtext"><svg><use href="#i-plus"/></svg>Text</button>`;
    }
    bar.innerHTML = html;
    bar.style.visibility = html ? 'visible' : 'hidden';
    if (!hint) hint = !page().slots.length ? '' : page().slots.some((s) => !s.photo)
      ? (TOUCH ? 'Tap photos in the library to pick them, then tap a spot on the page for each. Tap a photo on the page to adjust it.' : 'Drag photos from the library onto the page. Click a photo on the page to adjust it.')
      : (TOUCH ? 'Tap a photo on the page to adjust it. Drag one photo onto another to swap them.' : 'Click a photo on the page to zoom, reposition, rotate or swap it.');
    $('#hintBar').textContent = hint;
  }

  let toolBefore = null;
  $('#photoTools').addEventListener('pointerdown', () => { toolBefore = snapshot(); });
  $('#photoTools').addEventListener('input', (e) => {
    const t = e.target.dataset.t;
    if (S.sel && S.sel.type === 'sticker') {
      const st = page().stickers[S.sel.index];
      if (!st) return;
      if (t === 'ksize') st.fw = e.target.value / 100;
      if (t === 'krot') st.rot = +e.target.value;
      if (t === 'kop') st.opacity = e.target.value / 100;
      if (t === 'ktint') st.tint = e.target.value;
      drawEditor(); buildOverlay();
      return;
    }
    const slot = S.sel && S.sel.type === 'slot' ? page().slots[S.sel.index] : null;
    if (!slot) return;
    if (t === 'zoom' && slot.photo) slot.photo.zoom = e.target.value / 100;
    if (t === 'tilt') slot.rot = +e.target.value;
    drawEditor();
    if (t === 'tilt') buildOverlay();
  });
  $('#photoTools').addEventListener('change', (e) => {
    if (toolBefore) { pushHistory(toolBefore); toolBefore = null; }
    render(false);
    void e;
  });
  $('#photoTools').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const t = b.dataset.t;
    const pg = page();
    const slot = S.sel && S.sel.type === 'slot' ? pg.slots[S.sel.index] : null;
    const ph = slot && slot.photo;
    if (t === 'edit') { if (slot) openPhotoEditor(S.sel.index); return; }
    if (t && t[0] === 'k' && S.sel && S.sel.type === 'sticker') {
      const i = S.sel.index;
      const st = pg.stickers[i];
      if (!st) return;
      mutate(() => {
        if (t === 'knotint') st.tint = null;
        if (t === 'kflip') st.flip = !st.flip;
        if (t === 'kbehind') st.behind = !st.behind;
        if (t === 'kdup') { pg.stickers.push({ ...st, fx: clamp(st.fx + 0.04, 0, 1), fy: clamp(st.fy + 0.04, 0, 1) }); S.sel = { type: 'sticker', index: pg.stickers.length - 1 }; }
        if (t === 'kdel') { pg.stickers.splice(i, 1); S.sel = null; }
      }, { keepSel: true, full: false });
      return;
    }
    if (t === 'events') { showEvents(); return; }
    if (t === 'calset') { showTab('page'); return; }
    mutate(() => {
      switch (t) {
        case 'zin': if (ph) ph.zoom = clamp(ph.zoom * 1.15, 1, 6); break;
        case 'zout': if (ph) ph.zoom = clamp(ph.zoom / 1.15, 1, 6); break;
        case 'fit': if (ph) { ph.fit = ph.fit === 'contain' ? 'cover' : 'contain'; ph.zoom = 1; ph.ox = ph.oy = 0; } break;
        case 'rot': if (ph) { ph.rot90 = ((ph.rot90 || 0) + 90) % 360; ph.ox = ph.oy = 0; } break;
        case 'flip': if (ph) ph.flip = !ph.flip; break;
        case 'bw': if (ph) ph.bw = !ph.bw; break;
        case 'reset': if (ph) { ph.zoom = 1; ph.ox = 0; ph.oy = 0; } break;
        case 'remove': if (slot) slot.photo = null; break;
        case 'front': if (slot) { pg.slots.splice(S.sel.index, 1); pg.slots.push(slot); S.sel.index = pg.slots.length - 1; } break;
        case 'back': if (slot) { pg.slots.splice(S.sel.index, 1); pg.slots.unshift(slot); S.sel.index = 0; } break;
        case 'delslot': if (slot) { pg.slots.splice(S.sel.index, 1); S.sel = null; } break;
        case 'deltext': if (S.sel && S.sel.type === 'text') { pg.texts.splice(S.sel.index, 1); S.sel = null; } break;
        case 'addslot': {
          pg.slots.push({ fx: 0.3, fy: 0.3, fw: 0.4, fh: 0.4, rot: 0, frame: null, kind: 'free', photo: null });
          S.sel = { type: 'slot', index: pg.slots.length - 1 };
          break;
        }
        case 'addtext': addText(false, true); break;
        default: break;
      }
    }, { keepSel: true });
    if (t === 'edittext') showTab('text');
  });

  // ------------------------------------------------------------------ overlay interaction
  let drag = null;
  let wheelBefore = null, wheelTimer = null;

  function slotIndexAt(x, y) {
    const el = document.elementFromPoint(x, y);
    const s = el && el.closest && el.closest('.slot');
    return s ? +s.dataset.slot : -1;
  }

  /** touch: with photos selected in the library, a tap on a spot or a date places the next one there */
  function placeSelectedAt(e) {
    if (!TOUCH || !S.libSel.size || S.advanced) return false;
    const sEl = e.target.closest('.slot'), dEl = e.target.closest('.daycell');
    if (!sEl && !dEl) return false;
    const next = (S.libList || []).find((p) => S.libSel.has(p.path)) || { path: [...S.libSel][0] };
    S.libSel.delete(next.path);
    if (dEl) setDayPhoto(+dEl.dataset.day, next.path); else placePhotos([next.path], +sEl.dataset.slot);
    $$('#libGrid .thumb').forEach((el) => el.classList.toggle('sel', S.libSel.has(S.libList[+el.dataset.i].path)));
    $('#btnClearSel').hidden = !S.libSel.size;
    $('#btnFillSel').textContent = S.libSel.size ? `Fill page with selected (${S.libSel.size})` : 'Fill page with selected';
    if (S.libSel.size) toast(`${S.libSel.size} more selected. Tap the next spot.`, 1800);
    return true;
  }
  overlay.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (placeSelectedAt(e)) { e.preventDefault(); return; }
    const pg = page();
    const handle = e.target.closest('.handle');
    const tEl = e.target.closest('.tbox');
    const sEl = e.target.closest('.slot');
    const kEl = e.target.closest('.stk');
    if (kEl && !tEl) {
      const i = +kEl.dataset.stk;
      const st = pg.stickers[i];
      const wasSel = S.sel && S.sel.type === 'sticker' && S.sel.index === i;
      S.sel = { type: 'sticker', index: i };
      const rect = overlay.getBoundingClientRect();
      const mode = handle ? (handle.dataset.h === 'rot' ? 'krot' : 'kresize') : 'kmove';
      drag = { mode, index: i, x: e.clientX, y: e.clientY, before: snapshot(), orig: { ...st }, moved: false,
        cx: rect.left + st.fx * S.project.size.w * S.ppi, cy: rect.top + st.fy * S.project.size.h * S.ppi };
      overlay.setPointerCapture(e.pointerId);
      if (!wasSel) { buildOverlay(); renderTools(); }
      return;
    }
    if (tEl) {
      const i = +tEl.dataset.text;
      S.sel = { type: 'text', index: i };
      drag = { mode: handle ? 'tresize' : 'tmove', index: i, x: e.clientX, y: e.clientY, before: snapshot(), orig: { ...pg.texts[i] }, moved: false };
      overlay.setPointerCapture(e.pointerId);
      buildOverlay(); renderTools(); syncTextPanel();
      if (!$('#rail [data-tab=text]').classList.contains('active')) showTab('text');
      return;
    }
    if (sEl) {
      const i = +sEl.dataset.slot;
      const slot = pg.slots[i];
      const wasSel = S.sel && S.sel.type === 'slot' && S.sel.index === i;
      S.sel = { type: 'slot', index: i };
      let mode = null;
      if (S.advanced) mode = handle ? 'resize-' + handle.dataset.h : 'move';
      else if (slot.photo) mode = 'swap';
      drag = { mode, index: i, x: e.clientX, y: e.clientY, before: snapshot(), orig: JSON.parse(JSON.stringify(slot)), moved: false };
      overlay.setPointerCapture(e.pointerId);
      if (!wasSel) { buildOverlay(); renderTools(); }
      return;
    }
    const dEl = e.target.closest('.daycell');
    if (dEl) {
      const day = +dEl.dataset.day;
      drag = { mode: 'dcell', day, x: e.clientX, y: e.clientY, before: snapshot(), moved: false, hasPhoto: !!(pg.dayPhotos || {})[day] };
      overlay.setPointerCapture(e.pointerId);
      if (S.sel) { S.sel = null; buildOverlay(); renderTools(); }
      return;
    }
    if (S.sel) { S.sel = null; buildOverlay(); renderTools(); }
  });
  function dayAt(x, y) {
    const el = document.elementsFromPoint(x, y).find((n) => n.classList && n.classList.contains('daycell'));
    return el ? +el.dataset.day : 0;
  }

  // ------------------------------------------------------------------ snapping (hold Alt to place freely)
  const SNAP_PX = 7;
  /** edges and centers, in inches, of everything on the page except the item being dragged */
  function snapTargets(pg, ex) {
    const W = S.project.size.w, H = S.project.size.h;
    const xs = [0, W / 2, W], ys = [0, H / 2, H];
    const m = pg.fullBleed ? 0 : (pg.style && pg.style.margin) || 0;
    if (m > 0) { xs.push(m, W - m); ys.push(m, H - m); }
    const box = (x, y, w, h) => { xs.push(x, x + w / 2, x + w); ys.push(y, y + h / 2, y + h); };
    const gap = (pg.style && pg.style.gutter) || 0;
    pg.slots.forEach((sl, i) => {
      if (ex.slot === i) return;
      const r = R.slotRect(S.project, pg, sl);
      box(r.x, r.y, r.w, r.h);
      if (gap > 0) { xs.push(r.x - gap, r.x + r.w + gap); ys.push(r.y - gap, r.y + r.h + gap); } // keep the page's gutter spacing
    });
    (pg.texts || []).forEach((t, i) => { if (ex.text !== i) box(t.fx * W, t.fy * H, t.fw * W, t.fh * H); });
    (pg.stickers || []).forEach((k, i) => {
      if (ex.stk === i) return;
      const r = R.stickerRect(S.project, k, stickerAspect(k.sid));
      xs.push(r.cx); ys.push(r.cy);
      if (!r.rot) { xs.push(r.cx - r.w / 2, r.cx + r.w / 2); ys.push(r.cy - r.h / 2, r.cy + r.h / 2); }
    });
    return { xs, ys };
  }
  /** nearest target within the snap distance for any of the moving edges: { corr, v } in inches */
  function snapAxis(edges, targets) {
    const T = SNAP_PX / S.ppi;
    let best = null;
    edges.forEach((e) => targets.forEach((t) => { const d = t - e; if (Math.abs(d) <= T && (!best || Math.abs(d) < Math.abs(best.corr))) best = { corr: d, v: t }; }));
    return best;
  }
  function setGuides(sx, sy) { S.snapGuides = [sx && { axis: 'x', v: sx.v }, sy && { axis: 'y', v: sy.v }].filter(Boolean); }

  overlay.addEventListener('pointermove', (e) => {
    if (!drag || !drag.mode) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    drag.moved = true;
    const pg = page();
    const W = S.project.size.w, H = S.project.size.h;
    if (drag.mode === 'dcell') {
      if (!drag.hasPhoto) return;
      const ph = pg.dayPhotos[drag.day];
      const g = $('#dragGhost');
      if (g.hidden) { g.style.backgroundImage = `url("${thumbUrl(ph.path, 200)}")`; g.hidden = false; }
      g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
      const td = dayAt(e.clientX, e.clientY);
      $$('.daycell', overlay).forEach((el) => el.classList.toggle('drop', +el.dataset.day === td && td !== drag.day));
      return;
    }
    if (drag.mode[0] === 'k') {
      const st = pg.stickers[drag.index];
      const o = drag.orig;
      if (drag.mode === 'kmove') {
        st.fx = clamp(o.fx + dx / S.ppi / W, -0.1, 1.1);
        st.fy = clamp(o.fy + dy / S.ppi / H, -0.1, 1.1);
        S.snapGuides = [];
        if (!e.altKey) {
          const r = R.stickerRect(S.project, st, stickerAspect(st.sid));
          const tg = snapTargets(pg, { stk: drag.index });
          const ex = r.rot ? [r.cx] : [r.cx - r.w / 2, r.cx, r.cx + r.w / 2], ey = r.rot ? [r.cy] : [r.cy - r.h / 2, r.cy, r.cy + r.h / 2];
          const sx = snapAxis(ex, tg.xs), sy = snapAxis(ey, tg.ys);
          if (sx) st.fx += sx.corr / W;
          if (sy) st.fy += sy.corr / H;
          setGuides(sx, sy);
        }
      } else if (drag.mode === 'kresize') {
        const d0 = Math.hypot(drag.x - drag.cx, drag.y - drag.cy) || 1;
        const d1 = Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy);
        st.fw = clamp(o.fw * (d1 / d0), 0.02, 1.6);
      } else {
        const a0 = Math.atan2(drag.y - drag.cy, drag.x - drag.cx), a1 = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
        let rot = o.rot + ((a1 - a0) * 180) / Math.PI;
        rot = ((rot + 540) % 360) - 180;
        if (!e.shiftKey) for (const snap of [-180, -90, 0, 90, 180]) if (Math.abs(rot - snap) < 3) rot = snap;
        st.rot = Math.round(rot * 2) / 2;
      }
      drawEditor(); buildOverlay();
      return;
    }
    if (drag.mode === 'tmove' || drag.mode === 'tresize') {
      const t = pg.texts[drag.index];
      if (drag.mode === 'tmove') {
        t.fx = clamp(drag.orig.fx + dx / S.ppi / W, 0, Math.max(0, 1 - t.fw));
        t.fy = clamp(drag.orig.fy + dy / S.ppi / H, 0, Math.max(0, 1 - t.fh));
      } else {
        t.fw = clamp(drag.orig.fw + dx / S.ppi / W, 0.04, 1 - t.fx);
        t.fh = clamp(drag.orig.fh + dy / S.ppi / H, 0.03, 1 - t.fy);
      }
      S.snapGuides = [];
      if (!e.altKey) {
        const tg = snapTargets(pg, { text: drag.index });
        const x = t.fx * W, y = t.fy * H, w = t.fw * W, h = t.fh * H;
        if (drag.mode === 'tmove') {
          const sx = snapAxis([x, x + w / 2, x + w], tg.xs), sy = snapAxis([y, y + h / 2, y + h], tg.ys);
          if (sx) t.fx = clamp(t.fx + sx.corr / W, 0, Math.max(0, 1 - t.fw));
          if (sy) t.fy = clamp(t.fy + sy.corr / H, 0, Math.max(0, 1 - t.fh));
          setGuides(sx, sy);
        } else {
          const sx = snapAxis([x + w], tg.xs), sy = snapAxis([y + h], tg.ys);
          if (sx) t.fw = clamp(t.fw + sx.corr / W, 0.04, 1 - t.fx);
          if (sy) t.fh = clamp(t.fh + sy.corr / H, 0.03, 1 - t.fy);
          setGuides(sx, sy);
        }
      }
      drawEditor(); buildOverlay();
      return;
    }
    const slot = pg.slots[drag.index];
    if (drag.mode === 'pan') {
      const pe = preview.get(slot.photo.path);
      if (!pe || pe.state !== 'ok') return;
      const r = R.slotRect(S.project, pg, slot);
      const area = R.photoArea(slot, r);
      const pl = R.imagePlacement(slot.photo, pe.w, pe.h, area.w * S.ppi, area.h * S.ppi);
      const a = (-(r.rot || 0) * Math.PI) / 180;
      const lx = dx * Math.cos(a) - dy * Math.sin(a);
      const ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (pl.ex > 0) slot.photo.ox = clamp(drag.orig.photo.ox + lx / pl.ex, -1, 1);
      if (pl.ey > 0) slot.photo.oy = clamp(drag.orig.photo.oy + ly / pl.ey, -1, 1);
      drawEditor();
      return;
    }
    if (drag.mode === 'swap') {
      const g = $('#dragGhost');
      if (g.hidden) { g.style.backgroundImage = `url("${thumbUrl(slot.photo.path, 200)}")`; g.hidden = false; }
      g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px';
      const ti = slotIndexAt(e.clientX, e.clientY);
      $$('.slot', overlay).forEach((el) => el.classList.toggle('drop', +el.dataset.slot === ti && ti !== drag.index));
      return;
    }
    // advanced move / resize, in the slot's own fraction space
    const m = pg.fullBleed ? 0 : pg.style.margin;
    const g = slot.kind === 'free' ? 0 : pg.style.gutter;
    const iw = W - 2 * m + g, ih = H - 2 * m + g;
    const dfx = dx / S.ppi / iw, dfy = dy / S.ppi / ih;
    const o = drag.orig;
    const MIN = 0.04;
    S.snapGuides = [];
    const tg = e.altKey ? null : snapTargets(pg, { slot: drag.index });
    if (drag.mode === 'move') {
      slot.fx = clamp(o.fx + dfx, -o.fw * 0.6, 1 - o.fw * 0.4);
      slot.fy = clamp(o.fy + dfy, -o.fh * 0.6, 1 - o.fh * 0.4);
      if (tg) {
        const r = R.slotRect(S.project, pg, slot);
        const sx = snapAxis([r.x, r.x + r.w / 2, r.x + r.w], tg.xs), sy = snapAxis([r.y, r.y + r.h / 2, r.y + r.h], tg.ys);
        if (sx) slot.fx += sx.corr / iw;
        if (sy) slot.fy += sy.corr / ih;
        setGuides(sx, sy);
      }
    } else {
      const d = drag.mode.slice(7);
      if (d.includes('e')) slot.fw = Math.max(MIN, o.fw + dfx);
      if (d.includes('s')) slot.fh = Math.max(MIN, o.fh + dfy);
      if (d.includes('w')) { const nw = Math.max(MIN, o.fw - dfx); slot.fx = o.fx + (o.fw - nw); slot.fw = nw; }
      if (d.includes('n')) { const nh = Math.max(MIN, o.fh - dfy); slot.fy = o.fy + (o.fh - nh); slot.fh = nh; }
      if (tg) {
        // only the edges being dragged snap; the opposite edges stay put
        const r = R.slotRect(S.project, pg, slot);
        let sx = null, sy = null;
        if (d.includes('e')) { sx = snapAxis([r.x + r.w], tg.xs); if (sx && slot.fw + sx.corr / iw >= MIN) slot.fw += sx.corr / iw; else sx = null; }
        if (d.includes('w')) { sx = snapAxis([r.x], tg.xs); if (sx && slot.fw - sx.corr / iw >= MIN) { slot.fx += sx.corr / iw; slot.fw -= sx.corr / iw; } else sx = null; }
        if (d.includes('s')) { sy = snapAxis([r.y + r.h], tg.ys); if (sy && slot.fh + sy.corr / ih >= MIN) slot.fh += sy.corr / ih; else sy = null; }
        if (d.includes('n')) { sy = snapAxis([r.y], tg.ys); if (sy && slot.fh - sy.corr / ih >= MIN) { slot.fy += sy.corr / ih; slot.fh -= sy.corr / ih; } else sy = null; }
        setGuides(sx, sy);
      }
    }
    drawEditor(); buildOverlay();
  });

  function endDrag(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (S.snapGuides && S.snapGuides.length) { S.snapGuides = []; buildOverlay(); }
    $('#dragGhost').hidden = true;
    $$('.slot.drop, .daycell.drop', overlay).forEach((el) => el.classList.remove('drop'));
    if (d.mode === 'dcell') {
      const pg = page();
      if (d.moved && d.hasPhoto && e) {
        const td = dayAt(e.clientX, e.clientY);
        if (td && td !== d.day) {
          const L = window.Cal.layout(S.project, pg);
          const ca = L.cells.find((c) => c.day === d.day), cb = L.cells.find((c) => c.day === td);
          const pa = pg.dayPhotos[d.day], pb = pg.dayPhotos[td];
          const pa2 = carryPhoto(pa, ca.w / ca.h, cb.w / cb.h), pb2 = carryPhoto(pb, cb.w / cb.h, ca.w / ca.h);
          if (pb2) pg.dayPhotos[d.day] = pb2; else delete pg.dayPhotos[d.day];
          pg.dayPhotos[td] = pa2;
          pushHistory(d.before);
        }
        render(false);
        return;
      }
      openDayModal(d.day);
      return;
    }
    if (d.mode === 'swap' && d.moved && e) {
      const ti = slotIndexAt(e.clientX, e.clientY);
      const pg = page();
      if (ti >= 0 && ti !== d.index) {
        const a = pg.slots[d.index], b = pg.slots[ti];
        const pa = a.photo, pb = b.photo;
        const aa = slotAspect(pg, a), ab = slotAspect(pg, b);
        a.photo = carryPhoto(pb, ab, aa);
        b.photo = carryPhoto(pa, aa, ab);
        S.sel = { type: 'slot', index: ti };
      }
    }
    if (d.moved) pushHistory(d.before);
    render(false);
    if (!d.moved && d.mode === 'swap' && !S.advanced) openPhotoEditor(d.index);
  }
  overlay.addEventListener('pointerup', endDrag);
  overlay.addEventListener('pointercancel', () => endDrag(null));


  overlay.addEventListener('dblclick', (e) => {
    const sEl = e.target.closest('.slot');
    const tEl = e.target.closest('.tbox');
    if (tEl) { showTab('text'); setTimeout(() => $('#txtContent').focus(), 0); return; }
    if (sEl && !page().slots[+sEl.dataset.slot].photo) { showTab('photos'); toast('Drag a photo from the library onto the empty spot, or double-click a library photo.'); }
  });

  overlay.addEventListener('wheel', (e) => {
    const sEl = e.target.closest('.slot');
    if (!sEl || S.advanced) return;
    const i = +sEl.dataset.slot;
    const slot = page().slots[i];
    if (!slot.photo) return;
    e.preventDefault();
    if (!wheelBefore) wheelBefore = snapshot();
    slot.photo.zoom = clamp(slot.photo.zoom * (e.deltaY < 0 ? 1.07 : 1 / 1.07), 1, 6);
    if (!(S.sel && S.sel.type === 'slot' && S.sel.index === i)) { S.sel = { type: 'slot', index: i }; buildOverlay(); }
    drawEditor();
    const zr = $('#photoTools input[data-t=zoom]');
    if (zr) zr.value = Math.round(slot.photo.zoom * 100); else renderTools();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { pushHistory(wheelBefore); wheelBefore = null; renderTools(); }, 450);
  }, { passive: false });

  // drag and drop from the library (or from Windows Explorer)
  function dropPaths(e) {
    const raw = e.dataTransfer.getData('application/x-pls');
    if (raw) { try { return JSON.parse(raw); } catch (_) { return []; } }
    return [];
  }
  $('#stageWrap').addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const sEl = e.target.closest && (e.target.closest('.slot') || e.target.closest('.daycell'));
    $$('.slot, .daycell', overlay).forEach((el) => el.classList.toggle('drop', el === sEl));
  });
  $('#stageWrap').addEventListener('dragleave', (e) => {
    if (!e.relatedTarget || !$('#stageWrap').contains(e.relatedTarget)) $$('.drop', overlay).forEach((el) => el.classList.remove('drop'));
  });
  $('#stageWrap').addEventListener('drop', async (e) => {
    e.preventDefault();
    $$('.drop', overlay).forEach((el) => el.classList.remove('drop'));
    const stkId = e.dataTransfer.getData('application/x-pls-stk');
    if (stkId) {
      const rect = overlay.getBoundingClientRect();
      addSticker(stkId, (e.clientX - rect.left) / (S.project.size.w * S.ppi), (e.clientY - rect.top) / (S.project.size.h * S.ppi));
      return;
    }
    let paths = dropPaths(e);
    if (!paths.length && e.dataTransfer.files.length) paths = await importDroppedFiles(e.dataTransfer.files);
    if (!paths.length) return;
    const dc = e.target.closest && e.target.closest('.daycell');
    if (dc) { setDayPhoto(+dc.dataset.day, paths[0]); return; }
    if (page().kind === 'grid') { toast('Drop the photo right onto a date.'); return; }
    const sEl = e.target.closest && e.target.closest('.slot');
    placePhotos(paths, sEl ? +sEl.dataset.slot : -1);
  });

  function placePhotos(paths, targetIndex) {
    const pg = page();
    if (pg.kind === 'grid') { toast('On a date page, drag a photo onto the date you want it on.'); return; }
    let placed = 0;
    mutate(() => {
      const queue = [...paths];
      if (targetIndex >= 0 && queue.length) {
        pg.slots[targetIndex].photo = newPhoto(queue.shift());
        placed++;
        S.sel = { type: 'slot', index: targetIndex };
      }
      for (const slot of pg.slots) {
        if (!queue.length) break;
        if (!slot.photo) { slot.photo = newPhoto(queue.shift()); placed++; }
      }
    }, { keepSel: true });
    const extra = paths.length - placed;
    if (extra > 0) toast(placed ? `${extra} photo${extra > 1 ? 's' : ''} didn't fit. Pick a layout with more spots in Layouts.` : 'No empty spots on this page. Drop onto a photo to replace it, or pick a layout with more spots.');
  }

  // ------------------------------------------------------------------ photo editor
  async function openEditorFor(photo, aspect, onDone) {
    await whenPreviewsReady([photo.path]);
    const src = preview.get(photo.path);
    if (!src || src.state !== 'ok') { toast(`Couldn't open ${baseName(photo.path)} for editing.`); return; }
    window.PhotoEditor.open({ photo, src, aspect, onDone });
  }
  function openPhotoEditor(index) {
    const pg = page();
    const slot = pg.slots[index];
    if (!slot || !slot.photo) return;
    const r = R.slotRect(S.project, pg, slot);
    const area = R.photoArea(slot, r);
    openEditorFor(slot.photo, area.w / area.h, (ph) => mutate(() => { slot.photo = ph; S.sel = { type: 'slot', index }; }, { keepSel: true }));
  }

  // ------------------------------------------------------------------ calendar date pages
  function dayCell(day) {
    const L = window.Cal.layout(S.project, page());
    return L.cells.find((c) => c.day === day);
  }
  function setDayPhoto(day, path) {
    mutate(() => {
      const pg = page();
      pg.dayPhotos = pg.dayPhotos || {};
      pg.dayPhotos[day] = newPhoto(path);
    }, { keepSel: true });
  }
  // ------------------------------------------------------------------ calendar sets and built-in dates
  const SET_COLORS = ['#c2462b', '#2f6fb0', '#3d8a5a', '#8a4fb0', '#b07a1f', '#1f8a8a', '#b0306a', '#5a5f6b'];
  const expandedGroups = new Set();
  function calCfg() {
    S.project.calendar = S.project.calendar || {};
    const c = S.project.calendar;
    c.groups = c.groups || {}; c.hidden = c.hidden || []; c.sets = c.sets || [];
    return c;
  }
  async function saveSets() {
    window.CalSets = S.sets;
    try { await api.setsWrite(S.sets); } catch (err) { toast(`Couldn't save calendar sets: ${err.message || err}`); }
    markThumbsDirty();
    scheduleRender();
    renderEventsPanel();
  }
  function newSet(name) {
    const st = { id: uid(), name, color: SET_COLORS[S.sets.length % SET_COLORS.length], events: [] };
    S.sets.push(st);
    return st;
  }
  const includedSets = () => { const c = calCfg(); return S.sets.filter((st) => c.sets.includes(st.id)); };
  function includeSet(id, on) {
    mutate(() => {
      const c = calCfg();
      c.sets = c.sets.filter((x) => x !== id);
      if (on) c.sets.push(id);
    }, { keepSel: true });
    markThumbsDirty();
    renderEventsPanel();
  }

  function renderEventsPanel() {
    if (!S.project) return;
    const c = calCfg();
    const cfg = window.Cal.calendarConfig(S.project);
    $('#setList').innerHTML = S.sets.length ? S.sets.map((st) => `<div class="set-row">
        <label class="check"><input type="checkbox" data-inc="${st.id}" ${c.sets.includes(st.id) ? 'checked' : ''}><span class="dot" style="background:${st.color}"></span><span class="nm">${esc(st.name)}</span></label>
        <span class="muted small">${st.events.length}</span><button class="link" data-edit="${st.id}">Edit</button></div>`).join('')
      : '<p class="empty-note small">No sets yet. Make one for each family, group or person, like Smith Family, Book Club or Grandparents.</p>';
    $('#chkSetColors').checked = !!c.colorBySet;
    $('#chkMoonSym').checked = c.moonSymbols !== false;
    const y = (S.project.pages.find((p) => p.kind === 'grid') || { year: new Date().getFullYear() + 1 }).year;
    const all = window.Cal.builtinDates(S.project, y, true);
    $('#groupList').innerHTML = window.Cal.GROUPS.map((g) => {
      const open = expandedGroups.has(g.id);
      const items = g.items.map((it) => {
        const key = g.id + ':' + it.key;
        const sample = all.find((d) => d.key === key);
        const when = g.id === 'moon' ? 'every month' : sample ? `${window.Cal.MONTHS[sample.m].slice(0, 3)} ${sample.d}, ${y}` : '';
        return `<label class="check small gitem"><input type="checkbox" data-hide="${key}" ${c.hidden.includes(key) ? '' : 'checked'} ${cfg.groups[g.id] ? '' : 'disabled'}> ${esc(it.name)} <span class="muted">${when}</span></label>`;
      }).join('');
      return `<div class="grp"><div class="grp-head"><label class="check"><input type="checkbox" data-grp="${g.id}" ${cfg.groups[g.id] ? 'checked' : ''}> ${esc(g.name)}</label>
        <button class="link" data-open="${g.id}">${open ? 'Hide dates' : `Dates (${g.items.length})`}</button></div>${open ? `<div class="grp-items">${items}</div>` : ''}</div>`;
    }).join('');
  }
  $('#setList').addEventListener('change', (e) => { const id = e.target.dataset.inc; if (id) includeSet(id, e.target.checked); });
  $('#setList').addEventListener('click', (e) => { const b = e.target.closest('[data-edit]'); if (b) editSet(b.dataset.edit); });
  $('#groupList').addEventListener('change', (e) => {
    const g = e.target.dataset.grp, k = e.target.dataset.hide;
    if (g) mutate(() => { calCfg().groups[g] = e.target.checked; }, { keepSel: true });
    if (k) mutate(() => { const c = calCfg(); c.hidden = c.hidden.filter((x) => x !== k); if (!e.target.checked) c.hidden.push(k); }, { keepSel: true });
    markThumbsDirty(); renderEventsPanel();
  });
  $('#groupList').addEventListener('click', (e) => {
    const b = e.target.closest('[data-open]'); if (!b) return;
    if (expandedGroups.has(b.dataset.open)) expandedGroups.delete(b.dataset.open); else expandedGroups.add(b.dataset.open);
    renderEventsPanel();
  });
  $('#chkSetColors').addEventListener('change', (e) => { mutate(() => { calCfg().colorBySet = e.target.checked; }, { keepSel: true }); markThumbsDirty(); });
  $('#chkMoonSym').addEventListener('change', (e) => { mutate(() => { calCfg().moonSymbols = e.target.checked; }, { keepSel: true }); markThumbsDirty(); });
  $('#btnNewSet').addEventListener('click', async () => {
    const st = newSet('New set');
    await saveSets();
    includeSet(st.id, true);
    editSet(st.id, true);
  });
  $('#btnImportSet').addEventListener('click', async () => {
    const f = await api.pickText('Import dates as a new calendar set (CSV)', ['csv', 'txt']);
    if (!f) return;
    const rows = csvToEvents(f.text);
    if (!rows.length) { toast('No dates found. The CSV needs Month and Day columns plus an Event or Name column.'); return; }
    const st = newSet(baseName(f.path).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Imported dates');
    st.events = rows;
    await saveSets();
    includeSet(st.id, true);
    toast(`Made the set “${st.name}” with ${rows.length} dates. Click Edit to rename it.`, 5000);
  });

  function csvToEvents(text) {
    const rows = parseCsv(String(text).replace(/^﻿/, ''));
    if (rows.length < 2) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const col = (names) => head.findIndex((h) => names.includes(h));
    const iM = col(['month']), iD = col(['day']), iT = col(['event', 'title', 'text', 'description']), iN = col(['name']), iDate = col(['date']), iY = col(['year']);
    const monthNum = (v) => {
      const n = parseInt(v, 10);
      if (n >= 1 && n <= 12) return n - 1;
      return window.Cal.MONTHS.findIndex((mm) => mm.toLowerCase().startsWith(String(v).trim().toLowerCase().slice(0, 3)));
    };
    const out = [];
    const seen = new Set();
    rows.slice(1).forEach((r) => {
      let m = iM >= 0 ? monthNum(r[iM]) : -1, d = iD >= 0 ? parseInt(r[iD], 10) : NaN;
      if ((m < 0 || isNaN(d)) && iDate >= 0) { const dt = new Date(r[iDate]); if (!isNaN(dt)) { m = dt.getMonth(); d = dt.getDate(); } }
      const t = ((iT >= 0 && r[iT]) || (iN >= 0 && r[iN]) || '').trim();
      if (m < 0 || m > 11 || !(d >= 1 && d <= 31) || !t) return;
      const key = `${m}|${d}|${t.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ id: uid(), m, d, y: iY >= 0 && r[iY] && /^\d{4}$/.test(r[iY].trim()) ? +r[iY] : null, text: t });
    });
    return out;
  }

  function editSet(id, isNew) {
    const st = S.sets.find((x) => x.id === id);
    if (!st) return;
    const sorted = () => st.events.slice().sort((a, b) => a.m - b.m || a.d - b.d);
    const others = () => S.sets.filter((x) => x.id !== st.id);
    const sameEv = (a, b) => (a.link && b.link && a.link === b.link) || (a.m === b.m && a.d === b.d && String(a.y ?? '') === String(b.y ?? '') && a.text.trim().toLowerCase() === b.text.trim().toLowerCase());
    const inSet = (o, e) => o.events.some((x) => sameEv(x, e));
    const alsoCount = (e) => e.text.trim() ? others().filter((o) => inSet(o, e)).length : 0;
    const linked = (e) => (e.link ? others().flatMap((o) => o.events.filter((x) => x.link === e.link)) : []);
    openModal(`<h2>Calendar set</h2><p class="sub">Saved in the app, so this set can go on any calendar you make. Leave Year blank for dates that repeat every year, like birthdays.</p>
      <div class="row gap"><label class="grow">Name <input id="ssName" value="${esc(st.name)}"></label><label>Color <input type="color" id="ssColor" value="${st.color}"></label></div>
      <div class="row gap" style="margin-top:10px"><button class="btn ghost small" id="ssAdd"><svg><use href="#i-plus"/></svg>Add date</button><button class="btn ghost small" id="ssImport">Import CSV…</button><button class="btn ghost small" id="ssExport">Export CSV…</button><span class="grow"></span><button class="btn danger small" id="ssDelete">Delete set</button></div>
      <div class="ev-table" id="ssList"></div>
      <div class="actions"><button class="btn primary" id="ssDone">Done</button></div>`, (m) => {
      const list = $('#ssList', m);
      const draw = () => {
        const L = sorted();
        list.innerHTML = L.length ? L.map((e) => `<div class="row gap ev-row" data-id="${e.id}">
          <select data-k="m">${window.Cal.MONTHS.map((mm, i) => `<option value="${i}" ${i === e.m ? 'selected' : ''}>${mm}</option>`).join('')}</select>
          <input data-k="d" type="number" min="1" max="31" value="${e.d}" style="width:64px">
          <input data-k="text" class="grow" value="${esc(e.text)}" placeholder="Like Anna's birthday">
          <input data-k="y" placeholder="Every year" value="${e.y == null ? '' : e.y}" style="width:92px" title="Leave blank to repeat every year">
          ${others().length ? `<details class="also-in"><summary title="Put this date in other lists too">${alsoCount(e) ? `Also in ${alsoCount(e)}` : 'Also in…'}</summary><div class="also-pop">${others().map((o) => `<label class="check small" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-also="${o.id}" ${inSet(o, e) ? 'checked' : ''}><span class="dot" style="background:${o.color}"></span>${esc(o.name)}</label>`).join('')}</div></details>` : ''}
          <button class="btn danger small" data-del="1" title="Remove from this list">Delete</button></div>`).join('') : '<p class="muted small">No dates in this set yet.</p>';
      };
      draw();
      list.addEventListener('change', (e) => {
        const row = e.target.closest('[data-id]'); if (!row) return;
        const ev = st.events.find((x) => x.id === row.dataset.id); if (!ev) return;
        const also = e.target.dataset.also;
        if (also) {
          const o = S.sets.find((x) => x.id === also);
          if (!o) return;
          if (!ev.text.trim()) { e.target.checked = false; toast('Type the event first.'); return; }
          if (e.target.checked) {
            if (!inSet(o, ev)) { ev.link = ev.link || uid(); o.events.push({ id: uid(), m: ev.m, d: ev.d, y: ev.y, text: ev.text, link: ev.link }); }
          } else o.events = o.events.filter((x) => !sameEv(x, ev));
          const sm = row.querySelector('summary'); if (sm) sm.textContent = alsoCount(ev) ? `Also in ${alsoCount(ev)}` : 'Also in…';
          return;
        }
        const copies = linked(ev);
        const k = e.target.dataset.k;
        const apply = (x) => {
          if (k === 'm') x.m = +e.target.value;
          if (k === 'd') x.d = clamp(parseInt(e.target.value, 10) || 1, 1, 31);
          if (k === 'text') x.text = e.target.value;
          if (k === 'y') x.y = /^\d{4}$/.test(e.target.value.trim()) ? +e.target.value : null;
        };
        apply(ev); copies.forEach(apply); // edits follow the copies in other lists
      });
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-del]'); if (!b) return;
        st.events = st.events.filter((x) => x.id !== b.closest('[data-id]').dataset.id);
        draw();
      });
      $('#ssAdd', m).addEventListener('click', () => {
        const pg = page();
        const ev = { id: uid(), m: pg.kind === 'grid' ? pg.month : 0, d: 1, y: null, text: '' };
        st.events.push(ev);
        draw();
        const row = list.querySelector(`[data-id="${ev.id}"] [data-k=text]`);
        if (row) { row.scrollIntoView({ block: 'nearest' }); row.focus(); }
      });
      $('#ssImport', m).addEventListener('click', async () => {
        const f = await api.pickText('Import dates into this set (CSV)', ['csv', 'txt']);
        if (!f) return;
        const have = new Set(st.events.map((e) => `${e.m}|${e.d}|${e.text.toLowerCase()}`));
        const add = csvToEvents(f.text).filter((e) => !have.has(`${e.m}|${e.d}|${e.text.toLowerCase()}`));
        st.events.push(...add);
        toast(add.length ? `Added ${add.length} date${add.length > 1 ? 's' : ''}.` : 'No new dates found in that file.');
        draw();
      });
      $('#ssExport', m).addEventListener('click', async () => {
        const target = await api.saveDialog({ title: 'Export calendar set', defaultPath: `${st.name}.csv`, filters: [{ name: 'CSV', extensions: ['csv'] }] });
        if (!target) return;
        const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
        const csv = 'Month,Day,Year,Event\r\n' + sorted().map((e) => [e.m + 1, e.d, e.y == null ? '' : e.y, q(e.text)].join(',')).join('\r\n') + '\r\n';
        await api.writePath(target, new TextEncoder().encode('﻿' + csv));
        toast('Set exported.');
      });
      $('#ssDelete', m).addEventListener('click', async () => {
        closeModal();
        const ok = await confirmModal(`Delete “${st.name}”?`, 'This removes the set from the app and from every calendar that uses it. Export it first if you might want it back.', 'Delete set', true);
        if (!ok) { editSet(id); return; }
        S.sets = S.sets.filter((x) => x.id !== id);
        mutate(() => { const c = calCfg(); c.sets = c.sets.filter((x) => x !== id); }, { keepSel: true });
        saveSets();
      });
      $('#ssDone', m).addEventListener('click', () => {
        st.name = $('#ssName', m).value.trim() || 'Untitled set';
        st.color = $('#ssColor', m).value;
        st.events = st.events.filter((e) => e.text.trim());
        closeModal();
        saveSets();
        markThumbsDirty();
        render(false);
      });
      if (isNew) setTimeout(() => { $('#ssName', m).focus(); $('#ssName', m).select(); }, 0);
    });
  }

  // ------------------------------------------------------------------ date panel: events, photo editing and the date's own look
  function openDayModal(day) {
    const pg = page();
    if (pg.kind !== 'grid') return;
    const M = window.Cal.MONTHS[pg.month];
    const nDays = window.Cal.daysIn(pg.year, pg.month);
    const orig = (pg.dayPhotos || {})[day] || null;
    let curPhoto = orig ? JSON.parse(JSON.stringify(orig)) : null;
    let photoTouched = false;
    const sty = JSON.parse(JSON.stringify((pg.dayStyles || {})[day] || {}));
    const c = calCfg();
    const builtins = window.Cal.builtinDates(S.project, pg.year, true).filter((h) => h.m === pg.month && h.d === day && h.groupOn);
    const onDate = (e) => e.m === pg.month && e.d === day && (e.y == null || e.y === '' || +e.y === pg.year);
    // one row per event; an event that sits in several lists shows once, with each of its lists ticked
    const rows = [];
    S.sets.forEach((st) => st.events.forEach((e) => {
      if (!onDate(e)) return;
      const key = e.link || `${(e.text || '').trim().toLowerCase()}|${e.y == null || e.y === '' ? '' : e.y}`;
      let row = rows.find((r) => r.key === key);
      if (!row) { row = { key, id: uid(), text: e.text, y: e.y, link: e.link || null, sets: [] }; rows.push(row); }
      if (!row.sets.includes(st.id)) row.sets.push(st.id);
    }));
    const wd = new Date(pg.year, pg.month, day).toLocaleDateString(undefined, { weekday: 'long' });
    const chips = (row) => S.sets.map((st) => {
      const on = row.sets.includes(st.id), here = calCfg().sets.includes(st.id);
      return `<button type="button" class="list-chip ${on ? 'on' : ''} ${here ? '' : 'off-cal'}" data-set="${st.id}" title="${here ? '' : 'This list is not on this calendar. '}${on ? 'Click to take this event off' : 'Click to add this event to'} ${esc(st.name)}"><span class="dot" style="background:${st.color}"></span>${esc(st.name)}</button>`;
    }).join('');
    const fontOpts = (sel) => `<option value="">Same as the page</option>` + FONTS.map((f) => `<option style="font-family:'${f}'" value="${f}" ${f === sel ? 'selected' : ''}>${f}</option>`).join('');
    const pct = (k, lo, hi, step) => `<input type="range" data-s="${k}" min="${lo}" max="${hi}" step="${step}">`;
    const mo = $('#modal');
    mo.classList.add('wide', 'dm-modal');
    openModal(`<div class="dm">
      <div class="dm-left">
        <div class="dm-ed" id="dmEd"><div class="dm-stage" id="dmStage"></div><div class="dm-ctl pe-ctl" id="dmCtl"></div></div>
        <div class="dm-empty" id="dmEmpty" hidden><p>No photo on this date yet.</p><button class="btn primary" id="dmPickOpen">Choose a photo…</button><p class="muted small">You can also drag a photo from the library onto the date on the page.</p></div>
        <div class="dm-pick" id="dmPick" hidden><div class="row gap"><input id="dmPickQ" class="grow" placeholder="Search by file name"><button class="btn ghost small" id="dmPickBack">Back</button></div><div class="dm-pick-grid" id="dmPickGrid"></div></div>
      </div>
      <div class="dm-right">
        <div class="dm-head"><button class="btn ghost small" id="dmPrev" title="Previous date" ${day <= 1 ? 'disabled' : ''}>‹</button><h2>${wd}, ${M} ${day}, ${pg.year}</h2><button class="btn ghost small" id="dmNext" title="Next date" ${day >= nDays ? 'disabled' : ''}>›</button></div>
        <div class="dm-preview"><canvas id="dmPv"></canvas></div>
        <div class="row gap wrap dm-photo-btns" id="dmPhotoBtns"></div>
        <details class="dm-sec" open><summary>Events</summary>
          ${pg.cal && pg.cal.holidays === false ? '<p class="muted small">Built-in dates are turned off for this page.</p>' : ''}
          ${builtins.length ? builtins.map((h) => `<label class="check small dm-bi"><input type="checkbox" data-hide="${h.key}" ${h.hidden ? '' : 'checked'}> ${esc(h.name)} <span class="muted">(unticking hides it on every calendar in this project)</span></label>`).join('') : ''}
          <div id="dmEvents"></div>
          <button class="btn ghost small" id="dmAdd"><svg><use href="#i-plus"/></svg>Add event</button>
        </details>
        <details class="dm-sec" open><summary>Look of this date</summary>
          <div class="dm-style" id="dmStyle">
            <h4>Date</h4>
            <div class="row gap"><label class="grow">Text <input data-s="numText" placeholder="${day}" title="What prints in the corner. Leave blank for the date number."></label><label class="check small dm-inl"><input type="checkbox" data-s="numShow"> Show</label></div>
            <div class="row gap"><label>Color <input type="color" data-s="numColor"></label><label class="grow">Opacity ${pct('numAlpha', 0, 1, 0.05)}</label><label class="grow">Size ${pct('numScale', 0.5, 3, 0.05)}</label></div>
            <div class="row gap"><label class="grow">Font <select data-s="numFont"></select></label><label>Spot <select data-s="numPos"><option value="tr">Top right</option><option value="tl">Top left</option><option value="tc">Top center</option><option value="c">Center</option></select></label><label class="check small dm-inl"><input type="checkbox" data-s="numBold"> Bold</label></div>
            <div class="row gap"><label>Label behind it <input type="color" data-s="badgeColor"></label><label class="grow">Label opacity ${pct('badgeAlpha', 0, 1, 0.05)}</label></div>
            <h4>Event lettering</h4>
            <div class="row gap"><label>Color <input type="color" data-s="eventColor" title="Recolors every event on this date"></label><label class="grow">Opacity ${pct('evAlpha', 0, 1, 0.05)}</label><label class="grow">Size ${pct('evScale', 0.6, 2, 0.05)}</label></div>
            <div class="row gap"><label class="grow">Font <select data-s="evFont"></select></label></div>
            <div class="row gap"><label>Band behind events <input type="color" data-s="bandColor"></label><label class="grow">Band opacity ${pct('bandAlpha', 0, 1, 0.05)}</label></div>
            <h4>Box background</h4>
            <div class="row gap"><label>Color <input type="color" data-s="cellColor"></label><label class="grow">Opacity ${pct('cellAlpha', 0, 1, 0.05)}</label></div>
            <p class="muted small">The labels behind the date and the events show on dates with a photo.</p>
            <label class="check small dm-inl"><input type="checkbox" id="dsAll"> Use this look on every date this month (each date keeps its own text)</label>
            <button class="link" id="dsReset">Reset this date to the page style</button>
          </div>
        </details>
        <div class="actions"><button class="btn ghost" id="dmCancel">Cancel</button><button class="btn primary" id="dmDone">Done</button></div>
      </div></div>`, (m) => {
      // ---------------- events
      const list = $('#dmEvents', m);
      const draw = () => {
        const ss = includedSets();
        list.innerHTML = rows.map((e, i) => `<div class="ev-block" data-i="${i}"><div class="row gap ev-row"><input data-k="text" class="grow ev-text" value="${esc(e.text)}" placeholder="Event, like Anna's birthday"><label class="check small" style="flex-direction:row;gap:4px;align-items:center"><input type="checkbox" data-k="yearly" ${e.y == null || e.y === '' ? 'checked' : ''}> Every year</label><button class="btn danger small" data-del="${i}">Delete</button></div>`
          + (S.sets.length > 1 ? `<div class="list-chips"><span class="muted small">Lists:</span>${chips(e)}</div>` : '') + (e.sets.some((id) => calCfg().sets.includes(id)) ? '' : '<p class="muted small warn-line">None of this event\'s lists are on this calendar, so it will not print here.</p>') + '</div>').join('')
          || `<p class="muted small">${ss.length ? 'No events on this date yet.' : 'No calendar sets are ticked under Events. Adding an event here puts it in a new set called My events.'}</p>`;
      };
      draw();
      list.addEventListener('input', (e) => { const r = e.target.closest('[data-i]'); if (r && e.target.dataset.k === 'text') { rows[+r.dataset.i].text = e.target.value; queuePv(); } });
      list.addEventListener('change', (e) => {
        const r = e.target.closest('[data-i]'); if (!r) return;
        const row = rows[+r.dataset.i];
        if (e.target.dataset.k === 'yearly') row.y = e.target.checked ? null : pg.year;
      });
      list.addEventListener('click', (e) => {
        const b = e.target.closest('[data-del]'); if (b) { rows.splice(+b.dataset.del, 1); draw(); queuePv(); return; }
        const chip = e.target.closest('[data-set]');
        if (chip) {
          const row = rows[+chip.closest('[data-i]').dataset.i];
          const sid = chip.dataset.set;
          if (row.sets.includes(sid)) { if (row.sets.length > 1) row.sets = row.sets.filter((x) => x !== sid); else toast('An event needs at least one list. Use Delete to remove it.'); }
          else row.sets.push(sid);
          draw(); queuePv();
        }
      });
      $('#dmAdd', m).addEventListener('click', () => {
        const ss = includedSets();
        let target = ss.find((x) => x.id === S.lastSet) || ss[0];
        if (!target) {
          target = S.sets.find((x) => x.name === 'My events') || newSet('My events');
          const cc = calCfg(); if (!cc.sets.includes(target.id)) cc.sets.push(target.id);
          saveSets();
        }
        rows.push({ key: uid(), id: uid(), y: null, text: '', link: null, sets: [target.id] });
        draw();
        const ins = $$('.ev-text', m); ins[ins.length - 1].focus();
      });
      const hideChanges = {};
      m.querySelectorAll('[data-hide]').forEach((cb) => cb.addEventListener('change', () => { hideChanges[cb.dataset.hide] = !cb.checked; queuePv(); }));
      // the sets and built-in dates as they would be after Done, for the preview
      const setsAfter = () => {
        const sets = S.sets.map((st) => ({ ...st, events: st.events.filter((e) => !onDate(e)) }));
        rows.filter((r) => r.text.trim()).forEach((r) => r.sets.forEach((sid) => {
          const st = sets.find((x) => x.id === sid);
          if (st) st.events.push({ id: 'pv', m: pg.month, d: day, y: r.y, text: r.text.trim() });
        }));
        return sets;
      };
      const calAfter = () => {
        const cc = JSON.parse(JSON.stringify(calCfg()));
        Object.entries(hideChanges).forEach(([k, hide]) => { cc.hidden = cc.hidden.filter((x) => x !== k); if (hide) cc.hidden.push(k); });
        return cc;
      };

      // ---------------- preview of the date box
      const pv = $('#dmPv', m);
      let pvQueued = false;
      function queuePv() { if (pvQueued) return; pvQueued = true; requestAnimationFrame(() => { pvQueued = false; drawPv(); }); }
      function drawPv() {
        if (!pv.isConnected) return;
        const L = window.Cal.layout(S.project, pg);
        const cell = L.cells.find((cc) => cc.day === day);
        if (!cell) return;
        const pad = 0.12;
        const bx = cell.x - pad, by = cell.y - pad, bw = cell.w + 2 * pad, bh = cell.h + 2 * pad;
        const ppi = Math.min(330 / bw, 250 / bh);
        const dpr = DPR();
        pv.style.width = Math.round(bw * ppi) + 'px'; pv.style.height = Math.round(bh * ppi) + 'px';
        pv.width = Math.round(bw * ppi * dpr); pv.height = Math.round(bh * ppi * dpr);
        const ctx = pv.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, -bx * ppi * dpr, -by * ppi * dpr);
        const tmp = { ...pg, dayPhotos: { ...(pg.dayPhotos || {}) }, dayStyles: { ...(pg.dayStyles || {}) } };
        if (curPhoto) tmp.dayPhotos[day] = curPhoto; else delete tmp.dayPhotos[day];
        if (Object.keys(sty).length) tmp.dayStyles[day] = sty; else delete tmp.dayStyles[day];
        const keepSets = window.CalSets;
        window.CalSets = setsAfter();
        try { R.renderPage(ctx, { ...S.project, calendar: calAfter() }, tmp, ppi * dpr, editorEnv()); } finally { window.CalSets = keepSets; }
      }

      // ---------------- photo: inline editor, empty state, library picker
      const cellNow = dayCell(day);
      const aspect = cellNow.w / cellNow.h;
      let ed = null;
      const show = (which) => { $('#dmEd', m).hidden = which !== 'ed'; $('#dmEmpty', m).hidden = which !== 'empty'; $('#dmPick', m).hidden = which !== 'pick'; };
      const photoBtns = () => {
        $('#dmPhotoBtns', m).innerHTML = curPhoto
          ? '<button class="btn ghost small" id="dmReplace">Replace photo…</button><button class="btn danger small" id="dmRemove">Remove photo</button>'
          : '<button class="btn ghost small" id="dmReplace">Add a photo…</button>';
      };
      async function mountEditor() {
        if (ed) { ed.destroy(); ed = null; }
        if (!curPhoto) { show('empty'); photoBtns(); queuePv(); return; }
        show('ed');
        photoBtns();
        await whenPreviewsReady([curPhoto.path]);
        const src = preview.get(curPhoto.path);
        if (!$('#dmStage', m) || !$('#dmStage', m).isConnected) return;
        if (!src || src.state !== 'ok') { $('#dmStage', m).innerHTML = `<p class="dm-err">Couldn't open ${esc(baseName(curPhoto.path))}. The file may have moved.</p>`; queuePv(); return; }
        ed = window.PhotoEditor.mount({ photo: curPhoto, src, aspect, stage: $('#dmStage', m), controls: $('#dmCtl', m), compact: true,
          onChange: (out) => { if (photoTouched) curPhoto = out; queuePv(); } });
      }
      const left = $('.dm-left', m);
      ['pointerdown', 'input', 'change', 'wheel'].forEach((ev) => left.addEventListener(ev, (e) => { if (e.target.closest('#dmEd')) photoTouched = true; }, true));
      let pickList = [];
      function renderPick() {
        const qv = $('#dmPickQ', m).value.trim().toLowerCase();
        const L = (S.libList && S.libList.length ? S.libList : lib0().photos).filter((p) => !qv || baseName(p.path).toLowerCase().includes(qv));
        pickList = L.slice(0, 600);
        const used = usedSet();
        $('#dmPickGrid', m).innerHTML = pickList.length ? pickList.map((p, i) => `<button class="dm-pt${used.has(p.path) ? ' used' : ''}" data-pi="${i}" title="${esc(baseName(p.path))}"><img loading="lazy" decoding="async" src="${thumbUrl(p.path)}"></button>`).join('')
          + (L.length > pickList.length ? `<p class="muted small">Showing the first ${pickList.length} of ${L.length}. Type part of a file name to narrow it down.</p>` : '')
          : `<p class="muted small">${lib0().photos.length ? 'No photos match.' : 'The photo library is empty. Add a folder in the Photos panel first.'}</p>`;
      }
      function openPick() { if (ed) { ed.destroy(); ed = null; } show('pick'); renderPick(); $('#dmPickQ', m).focus(); }
      $('#dmPickOpen', m).addEventListener('click', openPick);
      $('#dmPickQ', m).addEventListener('input', renderPick);
      $('#dmPickBack', m).addEventListener('click', () => mountEditor());
      $('#dmPickGrid', m).addEventListener('click', (e) => {
        const b = e.target.closest('[data-pi]'); if (!b) return;
        const p = pickList[+b.dataset.pi]; if (!p) return;
        curPhoto = newPhoto(p.path);
        photoTouched = true;
        mountEditor();
      });
      $('#dmPhotoBtns', m).addEventListener('click', (e) => {
        if (e.target.closest('#dmReplace')) openPick();
        if (e.target.closest('#dmRemove')) { curPhoto = null; photoTouched = true; mountEditor(); }
      });

      // ---------------- the date's own look
      const box = $('#dmStyle', m);
      $$('select[data-s=numFont], select[data-s=evFont]', box).forEach((sel) => { sel.innerHTML = fontOpts(''); });
      const merged = () => ({ ...window.Cal.defaults(), ...(pg.cal || {}), ...sty });
      function syncStyle() {
        const v = merged();
        $$('[data-s]', box).forEach((el) => {
          const k = el.dataset.s;
          if (el.type === 'checkbox') el.checked = v[k] !== false;
          else if (k === 'numText') el.value = sty.numText || '';
          else if (k === 'numFont' || k === 'evFont') el.value = sty[k] || '';
          else el.value = v[k] == null ? '' : v[k];
        });
      }
      syncStyle();
      const readStyle = (el) => {
        const k = el.dataset.s;
        if (el.type === 'checkbox') sty[k] = el.checked;
        else if (el.type === 'range') sty[k] = +el.value;
        else if (k === 'numText' || k === 'numFont' || k === 'evFont') { if (el.value.trim()) sty[k] = el.value; else delete sty[k]; }
        else sty[k] = el.value;
        queuePv();
      };
      box.addEventListener('input', (e) => { if (e.target.dataset.s) readStyle(e.target); });
      box.addEventListener('change', (e) => { if (e.target.dataset.s) readStyle(e.target); });
      $('#dsReset', m).addEventListener('click', () => { Object.keys(sty).forEach((k) => delete sty[k]); syncStyle(); queuePv(); });
      let styleAll = false;
      $('#dsAll', m).addEventListener('change', (e) => { styleAll = e.target.checked; });

      // ---------------- save
      const save = () => {
        // rewrite this date's events in every list; rows that sit in several lists share a link id
        S.sets.forEach((st) => { st.events = st.events.filter((e) => !onDate(e)); });
        rows.filter((r) => r.text.trim()).forEach((r) => {
          const link = r.sets.length > 1 ? r.link || uid() : null;
          r.sets.forEach((sid) => {
            const st = S.sets.find((x) => x.id === sid);
            if (!st) return;
            const ev = { id: uid(), m: pg.month, d: day, y: r.y, text: r.text.trim() };
            if (link) ev.link = link;
            st.events.push(ev);
          });
          const here = r.sets.find((sid) => calCfg().sets.includes(sid));
          if (here) S.lastSet = here;
        });
        saveSets();
        const photoOut = photoTouched ? (ed ? ed.output() : curPhoto) : orig;
        mutate(() => {
          const cc = calCfg();
          Object.entries(hideChanges).forEach(([k, hide]) => { cc.hidden = cc.hidden.filter((x) => x !== k); if (hide) cc.hidden.push(k); });
          pg.dayPhotos = pg.dayPhotos || {};
          if (photoOut) pg.dayPhotos[day] = photoOut; else delete pg.dayPhotos[day];
          pg.dayStyles = pg.dayStyles || {};
          const look = { ...sty };
          if (styleAll) {
            const shared = { ...look }; delete shared.numText;
            for (let d = 1; d <= nDays; d++) {
              const own = (pg.dayStyles[d] || {}).numText;
              const next = { ...shared };
              if (d === day ? look.numText : own) next.numText = d === day ? look.numText : own;
              if (Object.keys(next).length) pg.dayStyles[d] = next; else delete pg.dayStyles[d];
            }
          } else if (Object.keys(look).length) pg.dayStyles[day] = look; else delete pg.dayStyles[day];
        }, { keepSel: true });
        markThumbsDirty();
      };
      $('#dmDone', m).addEventListener('click', () => { save(); closeModal(); });
      $('#dmCancel', m).addEventListener('click', closeModal);
      $('#dmPrev', m).addEventListener('click', () => { save(); closeModal(); openDayModal(day - 1); });
      $('#dmNext', m).addEventListener('click', () => { save(); closeModal(); openDayModal(day + 1); });
      modalCleanup = () => { if (ed) { ed.destroy(); ed = null; } };
      mountEditor();
      queuePv();
    });
  }

  function parseCsv(text) {
    const rows = [];
    let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim()));
  }
  function showEvents() { showTab('events'); }

  function makeGridPage(month, year, bg) {
    const b = bg ? JSON.parse(JSON.stringify(bg)) : { type: 'preset', id: 'cream-paper' };
    if (b.type === 'preset' || b.type === 'image') b.flipV = !b.flipV;
    return {
      id: uid(), kind: 'grid', name: `${window.Cal.MONTHS[month]} ${year} dates`, month, year, cal: window.Cal.defaults(),
      dayPhotos: {}, slots: [], texts: [], bg: b, style: defaultStyle(), layoutId: 'grid', fullBleed: false, layoutShadow: false,
    };
  }

  // ------------------------------------------------------------------ page tabs + storyboard
  function renderPageTabs() {
    const el = $('#pageTabs');
    const short = (n) => {
      const m = MONTHS.findIndex((mm) => n.startsWith(mm));
      return m >= 0 ? MONTHS[m].slice(0, 3) : n;
    };
    el.innerHTML = S.project.pages.map((p, i) => `<button data-p="${i}" class="${i === S.pageIndex ? 'on' : ''}${p.kind === 'grid' ? ' gridtab' : ''}" title="${esc(p.name)}">${p.kind === 'grid' ? '▦' : esc(short(p.name))}</button>`).join('');
  }
  $('#pageTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goPage(+b.dataset.p); });

  const thumbState = new Map();
  let thumbsTimer = null;
  let thumbsAllDirty = true;
  function markThumbsDirty() { thumbsAllDirty = true; queueThumbs(); }
  function queueThumbs() { clearTimeout(thumbsTimer); thumbsTimer = setTimeout(drawThumbs, 250); }
  function renderStoryboard() {
    const strip = $('#storyStrip');
    const ids = S.project.pages.map((p) => p.id).join(',');
    if (strip.dataset.ids !== ids) {
      strip.innerHTML = S.project.pages.map((p, i) => `<button class="story-item" draggable="true" data-p="${i}"><canvas></canvas><span>${esc(p.name)}</span></button>`).join('');
      strip.dataset.ids = ids;
      thumbsAllDirty = true;
    } else {
      $$('.story-item', strip).forEach((el, i) => { el.querySelector('span').textContent = S.project.pages[i].name; });
    }
    $$('.story-item', strip).forEach((el, i) => el.classList.toggle('on', i === S.pageIndex));
    const on = strip.querySelector('.story-item.on');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    queueThumbs();
  }
  function drawThumbs() {
    const strip = $('#storyStrip');
    const items = $$('.story-item', strip);
    const H = 78;
    const { w, h } = S.project.size;
    const tw = Math.round((H * w) / h);
    const env = { getPhoto: getMini, getBackground: getBackgroundMini, getSticker, editor: true, guides: false, isMissing: () => false };
    items.forEach((el, i) => {
      const pg = S.project.pages[i];
      if (!pg) return;
      const key = JSON.stringify(pg) + w + 'x' + h + pagePaths(pg).map((p) => (getMini(p) ? 1 : 0)).join('') + (pg.bg && pg.bg.id ? (getBackgroundMini(pg.bg.id) ? 'b' : '-') : '');
      if (!thumbsAllDirty && thumbState.get(pg.id) === key) return;
      thumbState.set(pg.id, key);
      const c = el.querySelector('canvas');
      const dpr = DPR();
      c.width = Math.round(tw * dpr); c.height = Math.round(H * dpr);
      c.style.width = tw + 'px'; c.style.height = H + 'px';
      const ctx = c.getContext('2d');
      R.renderPage(ctx, S.project, pg, (H / h) * dpr, env);
    });
    thumbsAllDirty = false;
  }
  $('#storyStrip').addEventListener('click', (e) => { const b = e.target.closest('.story-item'); if (b) goPage(+b.dataset.p); });
  let dragPage = -1;
  $('#storyStrip').addEventListener('dragstart', (e) => {
    const b = e.target.closest('.story-item'); if (!b) return;
    dragPage = +b.dataset.p;
    e.dataTransfer.setData('application/x-pls-page', String(dragPage));
    e.dataTransfer.effectAllowed = 'move';
  });
  $('#storyStrip').addEventListener('dragover', (e) => {
    if (dragPage < 0) return;
    e.preventDefault();
    $$('.story-item').forEach((el) => el.classList.toggle('dragover', el === e.target.closest('.story-item')));
  });
  $('#storyStrip').addEventListener('drop', (e) => {
    const b = e.target.closest('.story-item');
    $$('.story-item').forEach((el) => el.classList.remove('dragover'));
    if (!b || dragPage < 0) return;
    e.preventDefault();
    const to = +b.dataset.p, from = dragPage;
    dragPage = -1;
    if (to === from) return;
    mutate(() => {
      const [pg] = S.project.pages.splice(from, 1);
      S.project.pages.splice(to, 0, pg);
      S.pageIndex = to;
    });
  });
  $('#storyStrip').addEventListener('dragend', () => { dragPage = -1; });

  function goPage(i) {
    if (i < 0 || i >= S.project.pages.length) return;
    S.pageIndex = i;
    S.sel = null;
    render(true);
    renderLayouts();
  }

  // ------------------------------------------------------------------ library
  function usedSet() {
    const u = new Set();
    S.project.pages.forEach((p) => {
      p.slots.forEach((s) => s.photo && u.add(s.photo.path));
      Object.values(p.dayPhotos || {}).forEach((ph) => ph && u.add(ph.path));
    });
    return u;
  }
  function libraryList() {
    const lib = S.project.library;
    const used = usedSet();
    const f = $('#libFilter').value;
    let list = lib.photos.filter((p) => (f === 'all' ? true : f === 'used' ? used.has(p.path) : !used.has(p.path)));
    const so = $('#libSort').value;
    if (so === 'name') list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    else if (so === 'taken-asc') list.sort((a, b) => a.taken - b.taken);
    else list.sort((a, b) => b.taken - a.taken);
    return list;
  }
  function renderLibrary() {
    const lib = S.project.library;
    S.libList = libraryList();
    const used = usedSet();
    const grid = $('#libGrid');
    const byDate = $('#libSort').value !== 'name';
    const MSHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
    const groupKey = (p) => { const d = new Date(p.taken); return d.getFullYear() * 12 + d.getMonth(); };
    const counts = new Map();
    if (byDate) S.libList.forEach((p) => counts.set(groupKey(p), (counts.get(groupKey(p)) || 0) + 1));
    let lastKey = null;
    let html = '';
    S.libList.forEach((p, i) => {
      const d = new Date(p.taken);
      if (byDate) {
        const k = groupKey(p);
        if (k !== lastKey) { html += `<div class="lib-month">${MSHORT[d.getMonth()]} ${d.getFullYear()}<span>${counts.get(k)}</span></div>`; lastKey = k; }
      }
      const src = p.source === 'camera' ? 'date taken' : p.source === 'google' ? 'date from Google Photos' : 'file date (no camera date found)';
      const short = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
      html += `<div class="thumb${used.has(p.path) ? ' is-used' : ''}${S.libSel.has(p.path) ? ' sel' : ''}" draggable="true" data-i="${i}" data-src="${src}"><img loading="lazy" decoding="async" src="${thumbUrl(p.path)}"><span class="used"><svg><use href="#i-check"/></svg></span><span class="tdate">${short}</span></div>`;
    });
    grid.innerHTML = html;
    const usedCount = lib.photos.filter((p) => used.has(p.path)).length;
    $('#libCount').textContent = lib.photos.length ? `${lib.photos.length} photos (${usedCount} used)${S.libList.length !== lib.photos.length ? `, showing ${S.libList.length}` : ''}` : 'No photos yet';
    $('#libEmpty').hidden = lib.photos.length > 0;
    $('#btnClearSel').hidden = !S.libSel.size;
    $('#btnFillSel').textContent = S.libSel.size ? `Fill page with selected (${S.libSel.size})` : 'Fill page with selected';
    $('#folderChips').innerHTML = lib.folders.map((f, i) => `<span class="chip" title="${esc(f.path)}"><svg><use href="#i-folder"/></svg><span>${esc(baseName(f.path) || f.path)}</span><button data-refresh="${i}" title="Rescan folder"><svg><use href="#i-refresh"/></svg></button><button data-rmfolder="${i}" title="Remove folder from library"><svg><use href="#i-x"/></svg></button></span>`).join('')
      + (lib.photos.length > 1 ? '<button class="chip dupes" id="btnDupes" title="Find copies of the same photo in the library and keep one of each">Remove duplicates…</button>' : '');
  }
  function updateUsedMarks() {
    const used = usedSet();
    $$('#libGrid .thumb').forEach((el) => {
      const p = S.libList[+el.dataset.i];
      if (p) el.classList.toggle('is-used', used.has(p.path));
    });
    const lib = S.project.library;
    if (lib.photos.length) {
      const usedCount = lib.photos.filter((p) => used.has(p.path)).length;
      $('#libCount').textContent = `${lib.photos.length} photos (${usedCount} used)${S.libList.length !== lib.photos.length ? `, showing ${S.libList.length}` : ''}`;
    }
  }
  /** Fill in content fingerprints (first 64 KB plus size) for photos that don't have one yet. */
  async function ensureFp(photos) {
    const need = photos.filter((p) => !p.fp);
    for (let i = 0; i < need.length; i += 200) {
      const chunk = need.slice(i, i + 200);
      const fps = await api.photoFp(chunk.map((p) => p.path));
      chunk.forEach((p) => { if (fps[p.path]) p.fp = fps[p.path]; });
    }
  }
  /**
   * Add photos to the library, skipping any that are already there: same path, or the same picture stored somewhere else
   * (matched by file size, then confirmed by content fingerprint). Also drops repeats inside the batch itself.
   * Returns { added, dupes }.
   */
  async function mergePhotos(list) {
    const lib = S.project.library;
    const havePath = new Set(lib.photos.map((p) => p.path));
    const seenPath = new Set();
    const fresh = list.filter((p) => !havePath.has(p.path) && !seenPath.has(p.path) && seenPath.add(p.path));
    if (!fresh.length) return { added: 0, dupes: 0 };
    // only files whose size matches another file need a fingerprint
    const bySize = new Map();
    const note = (p) => { const k = p.size; if (!bySize.has(k)) bySize.set(k, []); bySize.get(k).push(p); };
    lib.photos.forEach(note);
    fresh.forEach(note);
    const toCheck = [];
    bySize.forEach((g) => { if (g.length > 1 && g.some((p) => fresh.includes(p))) toCheck.push(...g); });
    await ensureFp(toCheck);
    const haveFp = new Set(lib.photos.filter((p) => p.fp).map((p) => p.fp));
    let added = 0, dupes = 0;
    fresh.forEach((p) => {
      if (p.fp && haveFp.has(p.fp)) { dupes++; return; }
      lib.photos.push(p);
      if (p.fp) haveFp.add(p.fp);
      added++;
    });
    return { added, dupes };
  }
  /** Find copies of the same picture already in the library; keep one of each and point pages at it. */
  async function findDuplicates() {
    const lib = S.project.library;
    const bySize = new Map();
    lib.photos.forEach((p) => { if (!bySize.has(p.size)) bySize.set(p.size, []); bySize.get(p.size).push(p); });
    const cand = [];
    bySize.forEach((g) => { if (g.length > 1) cand.push(...g); });
    if (cand.length) {
      toast(`Checking ${cand.length} possible matches…`, 60000);
      await ensureFp(cand);
    }
    const groups = new Map();
    cand.forEach((p) => { if (!p.fp) return; if (!groups.has(p.fp)) groups.set(p.fp, []); groups.get(p.fp).push(p); });
    return [...groups.values()].filter((g) => g.length > 1);
  }
  async function removeDuplicates() {
    const groups = await findDuplicates();
    if (!groups.length) { toast('No duplicate photos found in the library.'); markDirty(); return; }
    const used = usedSet();
    const extra = groups.reduce((a, g) => a + g.length - 1, 0);
    const mb = groups.reduce((a, g) => a + (g.length - 1) * (g[0].size || 0), 0) / 1048576;
    const ok = await confirmModal('Remove duplicate photos',
      `Found <b>${extra}</b> extra ${extra === 1 ? 'copy' : 'copies'} of ${groups.length} photo${groups.length === 1 ? '' : 's'} (${mb < 1 ? 'under 1 MB' : `about ${Math.round(mb)} MB`}). One copy of each stays in the library, preferring the one already on a page, then the one added first. Pages that use a removed copy switch to the kept one. Your files are not deleted; they're only taken out of this library.`,
      `Remove ${extra}`, false);
    if (!ok) { markDirty(); return; }
    const order = new Map(lib0().photos.map((p, i) => [p.path, i]));
    const drop = new Map(); // removed path -> kept path
    groups.forEach((g) => {
      const keep = g.slice().sort((a, b) => (used.has(b.path) - used.has(a.path)) || (order.get(a.path) - order.get(b.path)))[0];
      g.forEach((p) => { if (p !== keep) drop.set(p.path, keep.path); });
    });
    mutate(() => {
      const lib = S.project.library;
      lib.photos = lib.photos.filter((p) => !drop.has(p.path));
      S.project.pages.forEach((pg) => {
        pg.slots.forEach((sl) => { if (sl.photo && drop.has(sl.photo.path)) sl.photo.path = drop.get(sl.photo.path); });
        Object.values(pg.dayPhotos || {}).forEach((ph) => { if (ph && drop.has(ph.path)) ph.path = drop.get(ph.path); });
      });
    }, { keepSel: true });
    renderLibrary();
    toast(`Removed ${drop.size} duplicate ${drop.size === 1 ? 'copy' : 'copies'} from the library.`);
  }
  const lib0 = () => S.project.library;
  function mergeMsg(found, added, dupes) {
    const already = found - added - dupes;
    const bits = [`${added} new`];
    if (dupes) bits.push(`${dupes} duplicate${dupes === 1 ? '' : 's'} of photos already in the library skipped`);
    if (already) bits.push(`${already} already listed`);
    return `Found ${found} photo${found === 1 ? '' : 's'}: ${bits.join(', ')}.`;
  }
  async function addFolder(dir, recursive) {
    toast('Scanning folder…', 60000);
    const list = await api.scanFolder(dir, recursive);
    const lib = S.project.library;
    if (!lib.folders.some((f) => f.path === dir)) lib.folders.push({ path: dir, recursive });
    if (list.length) toast(`Checking ${list.length} photos for duplicates…`, 60000);
    const { added, dupes } = await mergePhotos(list);
    toast(mergeMsg(list.length, added, dupes), 6000);
    markDirty();
    renderLibrary();
  }
  async function importDroppedFiles(files) {
    const paths = [];
    for (const f of files) { try { const p = api.pathForFile(f); if (p) paths.push(p); } catch (_) { /* not a file */ } }
    const zips = paths.filter((p) => /\.zip$/i.test(p));
    if (zips.length) await importZips(zips);
    const rest = paths.filter((p) => !/\.zip$/i.test(p));
    if (!rest.length) return [];
    const infos = await api.photoInfo(rest);
    if (infos.length) { const r = await mergePhotos(infos); if (r.dupes) toast(mergeMsg(infos.length, r.added, r.dupes), 6000); markDirty(); renderLibrary(); }
    return infos.map((i) => i.path);
  }

  /** Unpack photo zips (like a Google Photos album download) next to the user's Pictures and add them as library folders. */
  async function importZips(zips) {
    let stop = null;
    openModal(`<h2>Importing photos</h2><p class="sub" id="zName"></p><div class="progress" id="zProg"><div style="width:0%"></div></div><p class="small muted" id="zStat">Reading the zip…</p>`, (m) => {
      stop = api.onZipProgress((p) => { $('#zProg div', m).style.width = `${Math.round((p.done / Math.max(1, p.total)) * 100)}%`; $('#zStat', m).textContent = `${p.done} of ${p.total} files`; });
    });
    const done = [];
    try {
      for (const z of zips) {
        const nm = $('#zName'); if (nm) nm.textContent = baseName(z);
        const r = await api.importZip(z);
        if (r.error) { toast(`${baseName(z)}: ${r.error}`, 6000); continue; }
        done.push(r);
      }
    } finally { if (stop) stop(); closeModal(); }
    for (const r of done) await addFolder(r.dir, true);
    if (done.length) toast(`Imported ${done.reduce((a, r) => a + r.photos, 0)} photos. The files are in ${done.length > 1 ? 'Pictures › Photo Layout Studio imports' : done[0].dir}.`, 7000);
  }
  $('#btnImportZip').addEventListener('click', async () => {
    const zips = await api.pickZip();
    if (zips.length) importZips(zips);
  });

  $('#btnOpenFolder').addEventListener('click', async () => {
    const dir = await api.pickFolder();
    if (dir) addFolder(dir, $('#chkRecursive').checked);
  });
  $('#btnAddPhotos').addEventListener('click', async () => {
    const list = await api.pickPhotos();
    if (list.length) { const r = await mergePhotos(list); toast(mergeMsg(list.length, r.added, r.dupes), 6000); markDirty(); renderLibrary(); }
  });
  $('#folderChips').addEventListener('click', async (e) => {
    if (e.target.closest('#btnDupes')) { removeDuplicates(); return; }
    const r = e.target.closest('[data-refresh]');
    const x = e.target.closest('[data-rmfolder]');
    const lib = S.project.library;
    if (r) { const f = lib.folders[+r.dataset.refresh]; addFolder(f.path, f.recursive); }
    if (x) {
      const f = lib.folders[+x.dataset.rmfolder];
      lib.folders.splice(+x.dataset.rmfolder, 1);
      const sep = f.path.includes('\\') ? '\\' : '/';
      const prefix = f.path.endsWith(sep) ? f.path : f.path + sep;
      const used = usedSet();
      lib.photos = lib.photos.filter((p) => !p.path.startsWith(prefix) || used.has(p.path));
      markDirty();
      renderLibrary();
    }
  });
  $('#libGrid').addEventListener('error', (e) => {
    if (e.target.tagName !== 'IMG') return;
    const holder = e.target.parentNode;
    e.target.remove();
    if (holder && !holder.querySelector('.bad')) holder.insertAdjacentHTML('beforeend', '<span class="bad">Can\'t preview</span>');
  }, true);
  $('#libSort').addEventListener('change', renderLibrary);
  $('#libFilter').addEventListener('change', renderLibrary);
  $('#thumbSize').addEventListener('input', (e) => { $('#libGrid').style.setProperty('--thumb', e.target.value + 'px'); localStorage.setItem('pls.thumb', e.target.value); });
  { const ts = localStorage.getItem('pls.thumb'); if (ts) { $('#thumbSize').value = ts; $('#libGrid').style.setProperty('--thumb', ts + 'px'); } }
  $('#btnClearSel').addEventListener('click', () => { S.libSel.clear(); renderLibrary(); });

  $('#libGrid').addEventListener('click', (e) => {
    const t = e.target.closest('.thumb');
    if (!t) return;
    const i = +t.dataset.i;
    const p = S.libList[i].path;
    if (e.shiftKey && S.libAnchor != null) {
      const [a, b] = [Math.min(S.libAnchor, i), Math.max(S.libAnchor, i)];
      if (!e.ctrlKey) S.libSel.clear();
      for (let k = a; k <= b; k++) S.libSel.add(S.libList[k].path);
    } else if (e.ctrlKey || e.metaKey) {
      if (S.libSel.has(p)) S.libSel.delete(p); else S.libSel.add(p);
      S.libAnchor = i;
    } else if (TOUCH) {
      if (S.libSel.has(p)) S.libSel.delete(p); else S.libSel.add(p);
      S.libAnchor = i;
      if (S.libSel.size) $('#hintBar').textContent = `${S.libSel.size} selected. Tap a photo spot or a date on the page to place ${S.libSel.size === 1 ? 'it' : 'them one at a time'}, or use Fill page with selected.`;
    } else {
      const only = S.libSel.size === 1 && S.libSel.has(p);
      S.libSel.clear();
      if (!only) S.libSel.add(p);
      S.libAnchor = i;
    }
    $$('#libGrid .thumb').forEach((el) => el.classList.toggle('sel', S.libSel.has(S.libList[+el.dataset.i].path)));
    $('#btnClearSel').hidden = !S.libSel.size;
    $('#btnFillSel').textContent = S.libSel.size ? `Fill page with selected (${S.libSel.size})` : 'Fill page with selected';
  });
  $('#libGrid').addEventListener('dblclick', (e) => {
    const t = e.target.closest('.thumb');
    if (!t) return;
    const p = S.libList[+t.dataset.i].path;
    const sel = S.sel && S.sel.type === 'slot' ? S.sel.index : -1;
    const target = sel >= 0 && !page().slots[sel].photo ? sel : -1;
    placePhotos([p], target);
  });
  $('#libGrid').addEventListener('dragstart', (e) => {
    const t = e.target.closest('.thumb');
    if (!t) return;
    const p = S.libList[+t.dataset.i].path;
    let paths = S.libSel.has(p) ? [p, ...[...S.libSel].filter((x) => x !== p)] : [p];
    paths = paths.slice(0, 80);
    e.dataTransfer.setData('application/x-pls', JSON.stringify(paths));
    e.dataTransfer.effectAllowed = 'copy';
    const img = t.querySelector('img');
    if (img) e.dataTransfer.setDragImage(img, 40, 40);
  });
  $('#btnFillSel').addEventListener('click', () => {
    if (!S.libSel.size) { toast('Select photos in the library first (Ctrl+click or Shift+click to pick several).'); return; }
    const ordered = S.libList.filter((p) => S.libSel.has(p.path)).map((p) => p.path);
    placePhotos(ordered, -1);
  });
  $('#btnAutofill').addEventListener('click', () => {
    if (page().kind === 'grid') { toast('On a date page, drag a photo onto the date you want it on.'); return; }
    const used = usedSet();
    const empty = page().slots.filter((s) => !s.photo).length;
    if (!empty) { toast('This page has no empty spots.'); return; }
    const next = libraryList().filter((p) => !used.has(p.path)).slice(0, empty).map((p) => p.path);
    if (!next.length) { toast('No unused photos left in the library.'); return; }
    placePhotos(next, -1);
  });
  $('#panel').addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  $('#panel').addEventListener('drop', async (e) => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    const paths = await importDroppedFiles(e.dataTransfer.files);
    if (paths.length) toast(`Added ${paths.length} photo${paths.length > 1 ? 's' : ''} to the library.`);
  });

  // ------------------------------------------------------------------ layouts panel
  function layoutSVG(slots, free, opts = {}) {
    const { w, h } = S.project.size;
    const st = page().style;
    const fake = { size: { w, h } };
    const pg = { fullBleed: !!opts.fullBleed, style: { margin: opts.fullBleed ? 0 : Math.max(0.25, st.margin), gutter: Math.max(0.12, st.gutter) } };
    let rects = '';
    slots.forEach((s) => {
      const r = R.slotRect(fake, pg, { ...s, kind: free ? 'free' : 'tile' });
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      rects += `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="${s.frame === 'polaroid' ? '#fff' : '#b9b0a6'}" ${s.frame === 'polaroid' ? 'stroke="#b9b0a6" stroke-width="0.06"' : ''} transform="rotate(${s.rot || 0} ${cx} ${cy})"/>`;
      if (s.frame === 'polaroid') {
        const pad = Math.min(r.w, r.h) * 0.06;
        rects += `<rect x="${r.x + pad}" y="${r.y + pad}" width="${r.w - 2 * pad}" height="${r.h - pad - Math.max(pad * 3.2, r.h * 0.16)}" fill="#b9b0a6" transform="rotate(${s.rot || 0} ${cx} ${cy})"/>`;
      }
    });
    return `<svg viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#f2eee8"/>${rects}</svg>`;
  }
  function renderLayouts() {
    const isGrid = page().kind === 'grid';
    $('#layoutGrid').hidden = isGrid; $('#layoutChips').hidden = isGrid; $('.gen-box').hidden = isGrid;
    $('#layoutGridNote').hidden = !isGrid;
    if (isGrid) return;
    const chips = ['all', 'airy', 'cover', '1', '2', '3', '4', '5', '6', '7', '8-10', '12+', 'free'];
    const label = { all: 'All', airy: 'Airy (white space)', cover: 'Cover collages', free: 'Free-form', '8-10': '8–10', '12+': '12+' };
    const nOnPage = page().slots.filter((s) => s.photo).length;
    $('#layoutChips').innerHTML = chips.map((c) => `<span class="chip ${S.layoutFilter === c ? 'on' : ''}" data-f="${c}">${label[c] || c}${String(nOnPage) === c ? ' ★' : ''}</span>`).join('');
    const f = S.layoutFilter;
    const list = LAY.list.filter((l) => {
      if (f === 'all') return !l.cover;
      if (f === 'airy') return !!l.airy;
      if (f === 'cover') return !!l.cover;
      if (f === 'free') return !!l.free && !l.airy;
      if (f === '8-10') return l.count >= 8 && l.count <= 10;
      if (f === '12+') return l.count >= 11;
      return l.count === +f;
    });
    const pg = page();
    const inList = LAY.list.some((l) => l.id === pg.layoutId);
    const curCard = !inList && pg.slots.length
      ? `<button class="layout-card current curgen" data-cur="1" title="The layout on this page now">${layoutSVG(pg.slots, pg.slots.every((x) => x.kind === 'free'), { fullBleed: pg.fullBleed })}<span class="lname">This page's layout · ${pg.slots.length}</span></button>` : '';
    $('#layoutGrid').innerHTML = curCard + list.map((l) => `<button class="layout-card" data-id="${l.id}" title="${esc(l.name)}">${layoutSVG(l.slots, l.free, l)}<span class="lname">${esc(l.name)} · ${l.count}</span></button>`).join('');
    if (!$('#mosaicCount').dataset.touched) $('#mosaicCount').value = Math.max(nOnPage, 2) > 2 ? nOnPage : 12;
    highlightCurrentLayout();
  }
  function highlightCurrentLayout() {
    $$('#layoutGrid .layout-card').forEach((el) => el.classList.toggle('current', el.dataset.id === page().layoutId));
  }
  $('#layoutChips').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) { S.layoutFilter = c.dataset.f; renderLayouts(); } });
  $('#layoutGrid').addEventListener('click', (e) => {
    const b = e.target.closest('.layout-card');
    if (b && !b.dataset.cur) applyLayout(LAY.byId(b.dataset.id));
  });
  $('#mosaicCount').addEventListener('input', (e) => { e.target.dataset.touched = '1'; });
  $('#btnMosaic').addEventListener('click', () => {
    const n = clamp(parseInt($('#mosaicCount').value, 10) || 12, 2, 60);
    const seed = 1 + Math.floor(Math.random() * 99999);
    applyLayout(LAY.mosaic(n, seed, innerAspect()));
  });
  $('#btnSmartFit').addEventListener('click', async () => {
    if (page().kind === 'grid') return;
    const photos = page().slots.filter((s) => s.photo).map((s) => s.photo);
    if (!photos.length) { toast('Put some photos on the page first, then Smart fit arranges them without cropping.'); return; }
    await whenPreviewsReady(photos.map((p) => p.path));
    const aspects = photos.map((p) => {
      const a = aspectOf.get(p.path) || 1.5;
      return (p.rot90 || 0) % 180 ? 1 / a : a;
    });
    const lay = LAY.smartFit(aspects, innerAspect());
    if (lay) applyLayout(lay, true);
  });

  function applyLayout(layout, resetPhotos = false) {
    if (!layout) return;
    const pg = page();
    if (pg.kind === 'grid') { toast('Layouts apply to photo pages. This is a calendar date page.'); return; }
    const photos = pg.slots.filter((s) => s.photo).map((s) => s.photo);
    let dropped = 0;
    mutate(() => {
      pg.layoutId = layout.id;
      pg.fullBleed = !!layout.fullBleed;
      pg.layoutShadow = !!layout.shadow;
      pg.slots = slotsFromLayout(layout);
      if (layout.airy) pg.style.margin = Math.max(pg.style.margin, 0.375);
      photos.forEach((ph, i) => {
        if (pg.slots[i]) pg.slots[i].photo = resetPhotos ? { ...ph, zoom: 1, ox: 0, oy: 0, fit: 'cover' } : { ...ph, ox: 0, oy: 0 };
        else dropped++;
      });
      S.sel = null;
    });
    if (dropped) toast(`${dropped} photo${dropped > 1 ? 's were' : ' was'} taken off this page because the layout has fewer spots. Undo (Ctrl+Z) brings them back.`, 5000);
    highlightCurrentLayout();
  }

  // ------------------------------------------------------------------ backgrounds panel
  function renderBackgrounds() {
    $('#swatches').innerHTML = SWATCHES.map((c) => `<button class="swatch" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('') +
      '<span class="swatch picker" title="Pick any color"><input type="color" id="bgPicker" value="#ffffff"></span>';
    const cats = [];
    S.bgManifest.forEach((b) => { if (!cats.includes(b.category)) cats.push(b.category); });
    $('#bgCats').innerHTML = cats.map((c) => `<h3>${esc(c)}</h3><div class="bg-grid">${S.bgManifest.filter((b) => b.category === c).map((b) => `<button class="bg-tile${b.user ? ' mine' : ''}" data-bg="${b.id}"><img loading="lazy" src="${bgThumb(b)}"><span class="nm">${esc(b.name)}</span></button>`).join('')}</div>`).join('');
    highlightCurrentBg();
  }
  function highlightCurrentBg() {
    if (!S.project) return;
    const bg = page().bg;
    $$('#bgCats .bg-tile').forEach((el) => el.classList.toggle('current', bg.type === 'preset' && bg.id === el.dataset.bg));
    $('#btnFlipV').classList.toggle('on', !!bg.flipV);
    $('#btnFlipH').classList.toggle('on', !!bg.flipH);
  }
  $('#bgCats').addEventListener('click', (e) => {
    const t = e.target.closest('.bg-tile');
    if (t) mutate(() => { page().bg = { type: 'preset', id: t.dataset.bg, flipV: $('#chkShowFlipped').checked }; }, { keepSel: true });
  });
  $('#swatches').addEventListener('click', (e) => {
    const s = e.target.closest('[data-color]');
    if (s) mutate(() => { page().bg = { type: 'color', color: s.dataset.color }; }, { keepSel: true });
  });
  let pickerBefore = null;
  $('#swatches').addEventListener('input', (e) => {
    if (e.target.id !== 'bgPicker') return;
    if (!pickerBefore) pickerBefore = snapshot();
    page().bg = { type: 'color', color: e.target.value };
    drawEditor();
  });
  $('#swatches').addEventListener('change', (e) => {
    if (e.target.id !== 'bgPicker') return;
    if (pickerBefore) pushHistory(pickerBefore);
    pickerBefore = null;
    render(false);
  });
  $('#btnBgAll').addEventListener('click', () => {
    const bg = JSON.parse(JSON.stringify(page().bg));
    mutate(() => S.project.pages.forEach((p) => { p.bg = JSON.parse(JSON.stringify(bg)); }), { keepSel: true });
    markThumbsDirty();
    toast('Background applied to every page.');
  });
  $('#btnFlipV').addEventListener('click', () => mutate(() => { const b = page().bg; b.flipV = !b.flipV; }, { keepSel: true }));
  $('#btnFlipH').addEventListener('click', () => mutate(() => { const b = page().bg; b.flipH = !b.flipH; }, { keepSel: true }));
  $('#chkShowFlipped').addEventListener('change', (e) => $('#bgCats').classList.toggle('flipped', e.target.checked));
  $('#btnBgExport').addEventListener('click', showBgExport);
  function showBgExport() {
    const { w, h } = S.project.size;
    const cur = page().bg;
    openModal(`<h2>Save background images</h2>
      <p class="sub">Saves full-page images (${w} × ${h} in at 300 dpi) that you can use as a full-page background in any photo book or print service, for example under the calendar grid. Each one comes in a normal and an upside-down version.</p>
      <div class="radios" style="flex-direction:column;align-items:flex-start;gap:8px">
        <label><input type="radio" name="bx" value="cur" ${cur.type === 'preset' ? 'checked' : 'disabled'}> This page's background${cur.type === 'preset' ? ` (${esc((S.bgManifest.find((b) => b.id === cur.id) || {}).name || '')})` : ' (pick a watercolor first)'}</label>
        <label><input type="radio" name="bx" value="used" ${cur.type === 'preset' ? '' : 'checked'}> Every background used in this project</label>
        <label><input type="radio" name="bx" value="all"> All ${S.bgManifest.length} watercolor backgrounds</label>
      </div>
      <div class="progress" hidden id="bxProg"><div></div></div><p class="small" id="bxStatus"></p>
      <div class="actions"><button class="btn ghost" id="bxClose">Close</button><button class="btn primary" id="bxGo">Choose folder and save</button></div>`, (m) => {
      $('#bxClose', m).addEventListener('click', closeModal);
      $('#bxGo', m).addEventListener('click', async () => {
        const which = m.querySelector('input[name=bx]:checked').value;
        let ids = which === 'cur' ? [cur.id] : which === 'all' ? S.bgManifest.map((b) => b.id)
          : [...new Set(S.project.pages.filter((p) => p.bg.type === 'preset').map((p) => p.bg.id))];
        ids = ids.filter((id) => S.bgManifest.some((b) => b.id === id));
        if (!ids.length) { $('#bxStatus', m).textContent = 'No watercolor backgrounds to save.'; return; }
        const dir = await api.pickExportFolder();
        if (!dir) return;
        $('#bxGo', m).disabled = true; $('#bxProg', m).hidden = false;
        const dpi = 300, W = Math.round(w * dpi), H = Math.round(h * dpi);
        let done = 0;
        for (const id of ids) {
          const meta = S.bgManifest.find((b) => b.id === id);
          const src = await loadBgFull(id);
          for (const flipV of [false, true]) {
            $('#bxStatus', m).textContent = `Saving ${meta.name}${flipV ? ' (upside down)' : ''}…`;
            const c = document.createElement('canvas'); c.width = W; c.height = H;
            const ctx = c.getContext('2d');
            R.drawBackground(ctx, S.project, { bg: { type: 'preset', id, flipV } }, dpi, { getBackground: () => src, getPhoto: () => null });
            const blob = await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.92));
            const buf = setJpegDpi(await blob.arrayBuffer(), dpi);
            await api.writeFile(dir, `${meta.name}${flipV ? ' - upside down' : ''}.jpg`, buf);
            c.width = c.height = 0;
            done++;
            $('#bxProg div', m).style.width = `${(done / (ids.length * 2)) * 100}%`;
          }
        }
        $('#bxStatus', m).innerHTML = `Saved ${done} images to <b>${esc(dir)}</b>.`;
        const open = document.createElement('button'); open.className = 'btn ghost'; open.textContent = 'Open folder';
        open.addEventListener('click', () => api.openPath(dir));
        $('.actions', m).prepend(open);
        $('#bxGo', m).disabled = false;
      });
    });
  }
  $('#btnBgImage').addEventListener('click', async () => {
    const p = await api.pickImage();
    if (p) mutate(() => { page().bg = { type: 'image', path: p }; }, { keepSel: true });
  });

  // ------------------------------------------------------------------ text panel
  $('#txtFont').innerHTML = FONTS.map((f) => `<option style="font-family:'${f}'" value="${f}">${f}</option>`).join('');
  function curText() { return S.sel && S.sel.type === 'text' ? page().texts[S.sel.index] : null; }
  function addText(title, fromTools) {
    const pg = page();
    pg.texts = pg.texts || [];
    const t = title
      ? { fx: 0.1, fy: 0.03, fw: 0.8, fh: 0.13, text: pg.name.toUpperCase(), font: 'Century Gothic', size: Math.round(S.project.size.h * 5), color: '#2c2a28', align: 'center', bold: false, italic: false, letter: 18, shadow: false, bg: 'transparent' }
      : { fx: 0.3, fy: 0.42, fw: 0.4, fh: 0.12, text: 'Your text here', font: 'Georgia', size: Math.round(S.project.size.h * 3.2), color: '#2c2a28', align: 'center', bold: false, italic: false, letter: 0, shadow: false, bg: 'transparent' };
    pg.texts.push(t);
    S.sel = { type: 'text', index: pg.texts.length - 1 };
    if (!fromTools) showTab('text');
  }
  $('#btnAddText').addEventListener('click', () => { mutate(() => addText(false), { keepSel: true }); setTimeout(() => { $('#txtContent').focus(); $('#txtContent').select(); }, 0); });
  $('#btnAddTitle').addEventListener('click', () => mutate(() => addText(true), { keepSel: true }));
  function syncTextPanel() {
    const t = curText();
    $('#textEditor').hidden = !t;
    $('#textHint').hidden = !!t;
    if (!t) return;
    if (document.activeElement !== $('#txtContent')) $('#txtContent').value = t.text;
    $('#txtFont').value = t.font;
    $('#txtSize').value = t.size;
    $('#txtColor').value = t.color;
    $('#txtBold').classList.toggle('on', !!t.bold);
    $('#txtItalic').classList.toggle('on', !!t.italic);
    $$('.alignbtn').forEach((b) => b.classList.toggle('on', b.dataset.align === (t.align || 'center')));
    $('#txtLetter').value = t.letter || 0;
    $('#txtShadow').checked = !!t.shadow;
    $('#txtBgOn').checked = t.bg && t.bg !== 'transparent';
    if (t.bg && t.bg !== 'transparent') $('#txtBg').value = t.bg;
  }
  let textBefore = null;
  function textField(sel, evt, apply) {
    $(sel).addEventListener('focus', () => { textBefore = snapshot(); });
    $(sel).addEventListener(evt, (e) => {
      const t = curText(); if (!t) return;
      if (!textBefore) textBefore = snapshot();
      apply(t, e.target);
      drawEditor(); queueThumbs();
    });
    $(sel).addEventListener('change', () => { if (textBefore) pushHistory(textBefore); textBefore = null; });
  }
  textField('#txtContent', 'input', (t, el) => { t.text = el.value; });
  textField('#txtFont', 'change', (t, el) => { t.font = el.value; });
  textField('#txtSize', 'input', (t, el) => { t.size = clamp(+el.value || 12, 4, 600); });
  textField('#txtColor', 'input', (t, el) => { t.color = el.value; });
  textField('#txtLetter', 'input', (t, el) => { t.letter = +el.value; });
  textField('#txtShadow', 'change', (t, el) => { t.shadow = el.checked; });
  textField('#txtBgOn', 'change', (t, el) => { t.bg = el.checked ? $('#txtBg').value : 'transparent'; });
  textField('#txtBg', 'input', (t, el) => { if ($('#txtBgOn').checked) t.bg = el.value; });
  $('#txtBold').addEventListener('click', () => { const t = curText(); if (t) mutate(() => { t.bold = !t.bold; }, { keepSel: true }); });
  $('#txtItalic').addEventListener('click', () => { const t = curText(); if (t) mutate(() => { t.italic = !t.italic; }, { keepSel: true }); });
  $$('.alignbtn').forEach((b) => b.addEventListener('click', () => { const t = curText(); if (t) mutate(() => { t.align = b.dataset.align; }, { keepSel: true }); }));
  $('#btnDelText').addEventListener('click', () => { if (!curText()) return; mutate(() => { page().texts.splice(S.sel.index, 1); S.sel = null; }); });

  // ------------------------------------------------------------------ page panel
  $('#sizePreset').innerHTML = SIZE_PRESETS.map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
  function syncPagePanel() {
    const { w, h } = S.project.size;
    const pre = SIZE_PRESETS.find((p) => p.w === w && p.h === h);
    $('#sizePreset').value = pre ? pre.id : 'custom';
    $('#sizeW').value = w; $('#sizeH').value = h;
    $('#dpiSel').value = String(S.project.dpi);
    $('#pxInfo').textContent = `Exports at ${Math.round(w * S.project.dpi)} × ${Math.round(h * S.project.dpi)} pixels.`;
    $('#sizeLabel').textContent = `${w} × ${h} in · ${S.project.pages.length} page${S.project.pages.length > 1 ? 's' : ''}`;
    const st = page().style;
    $('#stMargin').value = st.margin; $('#oMargin').textContent = page().fullBleed ? 'edge to edge' : fmtIn(st.margin);
    $('#stGutter').value = st.gutter; $('#oGutter').textContent = fmtIn(st.gutter);
    $('#stBorder').value = st.borderW; $('#oBorder').textContent = st.borderW ? fmtIn(st.borderW) : 'none';
    $('#stBorderColor').value = st.borderColor;
    $('#stRadius').value = st.radius; $('#oRadius').textContent = st.radius ? fmtIn(st.radius) : 'square';
    $('#stShadow').checked = !!st.shadow;
    if (document.activeElement !== $('#pageName')) $('#pageName').value = page().name;
    const isGrid = page().kind === 'grid';
    $('#styleSection').hidden = isGrid;
    $('#calSettings').hidden = !isGrid;
    if (isGrid) {
      const pg = page(), c = pg.cal;
      $('#calMonth').value = pg.month; $('#calYear').value = pg.year; $('#calWeek').value = c.weekStart;
      $('#calHol').checked = !!c.holidays; $('#calMini').checked = !!c.minis; $('#calLines').checked = !!c.gridLines;
      $('#calFont').value = c.font; $('#calHead').value = c.headColor; $('#calNum').value = c.numColor;
      $('#calEv').value = c.eventColor; $('#calCell').value = c.cellColor; $('#calAlpha').value = c.cellAlpha;
    }
    $('#bleedIn').value = S.project.safe == null ? 0.25 : S.project.safe;
    $('#spiralIn').value = S.project.spiral == null ? 0.375 : S.project.spiral;
    $('#projName').value = S.project.name;
  }
  function setSize(w, h) {
    if (!(w >= 2 && h >= 2 && w <= 40 && h <= 40)) return;
    mutate(() => {
      S.project.size = { w, h };
      S.project.pages.forEach((p) => { if (/^mosaic/.test(p.layoutId)) { /* keep generated slots */ } });
    });
    markThumbsDirty();
    renderLayouts();
  }
  $('#sizePreset').addEventListener('change', (e) => {
    const p = SIZE_PRESETS.find((x) => x.id === e.target.value);
    if (p && p.w) setSize(p.w, p.h);
  });
  $('#sizeW').addEventListener('change', () => setSize(+$('#sizeW').value, S.project.size.h));
  $('#sizeH').addEventListener('change', () => setSize(S.project.size.w, +$('#sizeH').value));
  $('#dpiSel').addEventListener('change', (e) => { mutate(() => { S.project.dpi = +e.target.value; }, { keepSel: true }); });
  $('#bleedIn').addEventListener('change', (e) => { mutate(() => { S.project.safe = clamp(+e.target.value || 0, 0, 1); }, { keepSel: true }); });
  $('#spiralIn').addEventListener('change', (e) => { mutate(() => { S.project.spiral = clamp(+e.target.value || 0, 0, 1.5); }, { keepSel: true }); });
  let styleBefore = null;
  function styleField(sel, key, conv) {
    const el = $(sel);
    el.addEventListener('pointerdown', () => { styleBefore = snapshot(); });
    el.addEventListener('focus', () => { styleBefore = styleBefore || snapshot(); });
    el.addEventListener('input', () => {
      if (!styleBefore) styleBefore = snapshot();
      const pg = page();
      pg.style[key] = conv(el);
      if (key === 'margin') pg.fullBleed = false;
      drawEditor(); buildOverlay(); syncPagePanel();
    });
    el.addEventListener('change', () => { if (styleBefore) pushHistory(styleBefore); styleBefore = null; queueThumbs(); });
  }
  styleField('#stMargin', 'margin', (el) => +el.value);
  styleField('#stGutter', 'gutter', (el) => +el.value);
  styleField('#stBorder', 'borderW', (el) => +el.value);
  styleField('#stBorderColor', 'borderColor', (el) => el.value);
  styleField('#stRadius', 'radius', (el) => +el.value);
  styleField('#stShadow', 'shadow', (el) => el.checked);
  $('#btnStyleAll').addEventListener('click', () => {
    const st = { ...page().style };
    const fb = page().fullBleed;
    mutate(() => S.project.pages.forEach((p) => { p.style = { ...st }; if (!p.layoutId.startsWith('1-bleed')) p.fullBleed = fb && p.fullBleed; }), { keepSel: true });
    markThumbsDirty();
    toast('Spacing and style applied to every page.');
  });
  $('#calMonth').innerHTML = MONTHS.map((m, i) => `<option value="${i}">${m}</option>`).join('');
  $('#calFont').innerHTML = FONTS.map((f) => `<option style="font-family:'${f}'" value="${f}">${f}</option>`).join('');
  let calBefore = null;
  function calField(sel, evt, apply) {
    const el = $(sel);
    el.addEventListener('pointerdown', () => { calBefore = snapshot(); });
    el.addEventListener('focus', () => { calBefore = calBefore || snapshot(); });
    el.addEventListener(evt, () => {
      const pg = page(); if (pg.kind !== 'grid') return;
      if (!calBefore) calBefore = snapshot();
      apply(pg, el);
      drawEditor(); buildOverlay();
    });
    el.addEventListener('change', () => {
      if (calBefore) pushHistory(calBefore); calBefore = null;
      const pg = page();
      if (pg.kind === 'grid' && (sel === '#calMonth' || sel === '#calYear')) { pg.name = `${MONTHS[pg.month]} ${pg.year} dates`; }
      render(false); syncPagePanel(); queueThumbs();
    });
  }
  calField('#calMonth', 'change', (pg, el) => { pg.month = +el.value; });
  calField('#calYear', 'change', (pg, el) => { pg.year = clamp(parseInt(el.value, 10) || pg.year, 1900, 2200); });
  calField('#calWeek', 'change', (pg, el) => { pg.cal.weekStart = +el.value; });
  calField('#calHol', 'change', (pg, el) => { pg.cal.holidays = el.checked; });
  calField('#calMini', 'change', (pg, el) => { pg.cal.minis = el.checked; });
  calField('#calLines', 'change', (pg, el) => { pg.cal.gridLines = el.checked; });
  calField('#calFont', 'change', (pg, el) => { pg.cal.font = el.value; });
  calField('#calHead', 'input', (pg, el) => { pg.cal.headColor = el.value; });
  calField('#calNum', 'input', (pg, el) => { pg.cal.numColor = el.value; });
  calField('#calEv', 'input', (pg, el) => { pg.cal.eventColor = el.value; });
  calField('#calCell', 'input', (pg, el) => { pg.cal.cellColor = el.value; });
  calField('#calAlpha', 'input', (pg, el) => { pg.cal.cellAlpha = +el.value; });
  $('#btnEvents').addEventListener('click', showEvents);
  $('#btnCalClearDays').addEventListener('click', () => {
    const pg = page();
    if (pg.kind !== 'grid' || !pg.dayStyles || !Object.keys(pg.dayStyles).length) { toast('No date on this page has its own look.'); return; }
    mutate(() => { delete pg.dayStyles; }, { keepSel: true });
    markThumbsDirty();
    toast('Every date on this page is back to the page style.');
  });
  $('#btnCalAll').addEventListener('click', () => {
    const c = { ...page().cal };
    mutate(() => S.project.pages.forEach((p) => { if (p.kind === 'grid') p.cal = { ...c }; }), { keepSel: true });
    markThumbsDirty();
    toast('Calendar style applied to every date page.');
  });
  $('#btnAddGrid').addEventListener('click', () => {
    const cur = page();
    let month = 0, year = new Date().getFullYear() + 1;
    if (cur.kind === 'grid') { month = (cur.month + 1) % 12; year = cur.year + (cur.month === 11 ? 1 : 0); }
    else {
      const mi = MONTHS.findIndex((m) => cur.name.startsWith(m));
      const yr = (cur.name.match(/(\d{4})/) || [])[1];
      if (mi >= 0) month = mi;
      if (yr) year = +yr;
      else { const g = S.project.pages.find((p) => p.kind === 'grid'); if (g) year = g.year; }
    }
    mutate(() => {
      S.project.pages.splice(S.pageIndex + 1, 0, makeGridPage(month, year, cur.kind === 'grid' ? { ...cur.bg, flipV: !cur.bg.flipV } : cur.bg));
      S.pageIndex++;
      S.sel = null;
    });
    renderLayouts();
  });
  $('#pageName').addEventListener('change', (e) => mutate(() => { page().name = e.target.value.trim() || page().name; }, { keepSel: true }));
  function addPage(dup) {
    mutate(() => {
      const cur = page();
      const np = dup ? { ...JSON.parse(JSON.stringify(cur)), id: uid(), name: cur.name + ' copy' } : makePage(`Page ${S.project.pages.length + 1}`, '4-grid', cur.bg.type === 'preset' ? cur.bg.id : null, cur.style);
      if (!dup) { np.bg = JSON.parse(JSON.stringify(cur.bg)); if (cur.kind === 'grid') np.bg.flipV = !np.bg.flipV; }
      S.project.pages.splice(S.pageIndex + 1, 0, np);
      S.pageIndex++;
      S.sel = null;
    });
    renderLayouts();
  }
  $('#btnAddPage').addEventListener('click', () => addPage(false));
  $('#btnAddPage2').addEventListener('click', () => addPage(false));
  $('#btnDupPage').addEventListener('click', () => addPage(true));
  $('#btnMoveLeft').addEventListener('click', () => movePage(-1));
  $('#btnMoveRight').addEventListener('click', () => movePage(1));
  function movePage(d) {
    const i = S.pageIndex, j = i + d;
    if (j < 0 || j >= S.project.pages.length) return;
    mutate(() => { const [p] = S.project.pages.splice(i, 1); S.project.pages.splice(j, 0, p); S.pageIndex = j; });
  }
  $('#btnDelPage').addEventListener('click', async () => {
    if (S.project.pages.length < 2) { toast('A project needs at least one page.'); return; }
    const ok = await confirmModal('Delete this page?', `“${esc(page().name)}” and its layout will be removed. You can undo this with Ctrl+Z.`, 'Delete page', true);
    if (!ok) return;
    mutate(() => { S.project.pages.splice(S.pageIndex, 1); S.pageIndex = Math.min(S.pageIndex, S.project.pages.length - 1); S.sel = null; });
    renderLayouts();
  });

  // ------------------------------------------------------------------ stickers
  // preferred chip order; any other category in the manifest is appended after these
  const STK_CATS = ['All', 'Birds', 'Botanical', 'Moths & Bugs', 'Winter', 'Holidays', 'Spring', 'Summer', 'Fall', 'Accents'];
  let stkCat = 'All';
  function renderStickers() {
    const man = (S.stkManifest || []).filter((m) => !m.hidden);
    const cats = STK_CATS.concat(man.map((m) => m.category).filter((c, i, arr) => c && !STK_CATS.includes(c) && arr.indexOf(c) === i));
    const searching = !!($('#stkSearch').value || '').trim();
    $('#stkCats').innerHTML = cats.filter((c) => c === 'All' || man.some((m) => m.category === c))
      .map((c) => `<span class="chip ${c === stkCat && !searching ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</span>`).join('');
    const q = ($('#stkSearch').value || '').trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    // typing searches every category; the chips filter when the box is empty
    const list = man.filter((m) => (words.length ? true : stkCat === 'All' || m.category === stkCat) && words.every((w) => `${m.name} ${m.category} ${m.id.replace(/-/g, ' ')} ${(m.tags || []).join(' ')}`.toLowerCase().includes(w)));
    $('#stkGrid').innerHTML = (list.length ? '' : `<p class="stk-none">No stickers match “${esc(q)}”.</p>`) + list.map((m) => `<button class="stk-tile${m.user ? ' mine' : ''}" draggable="true" data-sid="${m.id}"><img loading="lazy" src="${stkThumb(m)}" alt=""><span class="nm">${esc(m.name)}</span></button>`).join('');
  }
  function addSticker(sid, fx, fy) {
    const meta = stickerMeta(sid);
    if (!meta) return;
    const pg = page();
    if (!pg.stickers) pg.stickers = [];
    const { w, h } = S.project.size;
    const asp = meta.h / meta.w;
    // about 2.6 in on the long side, smaller for wide dividers
    let fw = Math.min(2.6 / w, (2.6 / asp) / w);
    if (asp < 0.4) fw = 4.5 / w;
    if (meta.width > 0) fw = Math.min(1, meta.width / w);
    const n = pg.stickers.length;
    mutate(() => {
      pg.stickers.push({ sid, fx: fx == null ? 0.5 + ((n % 5) - 2) * 0.05 : fx, fy: fy == null ? 0.5 + ((n % 3) - 1) * 0.06 : fy, fw, rot: 0, opacity: 1, tint: null, flip: false, behind: false });
      S.sel = { type: 'sticker', index: pg.stickers.length - 1 };
    }, { keepSel: true, full: false });
    void h;
  }
  $('#stkSearch').addEventListener('input', () => renderStickers());
  $('#stkCats').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) { stkCat = c.dataset.cat; $('#stkSearch').value = ''; renderStickers(); } });
  $('#stkGrid').addEventListener('click', (e) => { const b = e.target.closest('.stk-tile'); if (b) addSticker(b.dataset.sid); });
  $('#stkGrid').addEventListener('dragstart', (e) => {
    const b = e.target.closest('.stk-tile');
    if (!b) return;
    e.dataTransfer.setData('application/x-pls-stk', b.dataset.sid);
    e.dataTransfer.effectAllowed = 'copy';
  });
  $('#btnStkClear').addEventListener('click', async () => {
    const pg = page();
    if (!(pg.stickers || []).length) { toast('No stickers on this page.'); return; }
    if (await confirmModal('Remove stickers', `Take all ${pg.stickers.length} stickers off this page?`, 'Remove', true)) mutate(() => { pg.stickers = []; S.sel = null; });
  });

  // ------------------------------------------------------------------ imported art
  let BUILTIN_STK = [], BUILTIN_BG = [];
  /** Built-in art plus imported art. An imported piece named after a built-in one (replaces) takes its place under the
      built-in id, so pages that already use the old piece show the new art. */
  function mergeArt() {
    const merge = (builtins, mine) => {
      const ids = new Set(builtins.map((b) => b.id));
      const rep = new Map((mine || []).filter((m) => m.replaces && ids.has(m.replaces)).map((m) => [m.replaces, m]));
      return builtins.map((b) => {
        const r = rep.get(b.id);
        return r ? { ...b, file: r.file, thumb: r.thumb, w: r.w || b.w, h: r.h || b.h, v: r.v, user: true, replacedBy: r.id } : b;
      }).concat((mine || []).filter((m) => !(m.replaces && ids.has(m.replaces))).map((m) => ({ ...m, user: true })));
    };
    S.stkManifest = merge(BUILTIN_STK, S.userArt.stickers);
    S.bgManifest = merge(BUILTIN_BG, S.userArt.backgrounds);
  }
  /** an imported file named exactly like a built-in piece (bird-chickadee.png) replaces that piece */
  function markReplacements(items) {
    const stk = new Set(BUILTIN_STK.map((b) => b.id)), bg = new Set(BUILTIN_BG.map((b) => b.id));
    items.forEach((it) => {
      const key = String(it.id || it.stem || '').trim().toLowerCase();
      if (!key) return;
      const inS = stk.has(key), inB = bg.has(key);
      if (inS && (it.type !== 'background' || !inB)) { it.replaces = key; it.type = 'sticker'; } else if (inB) { it.replaces = key; it.type = 'background'; }
    });
  }
  const artSlug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'art';
  const artHash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const canvasBlob = (c, type, q) => new Promise((res) => c.toBlob((b) => res(b), type, q));
  async function blobBytes(b) { return new Uint8Array(await b.arrayBuffer()); }
  function stepDown(c, maxSide) {
    let cur = c;
    while (Math.max(cur.width, cur.height) > maxSide * 2) { const n = document.createElement('canvas'); n.width = Math.round(cur.width / 2); n.height = Math.round(cur.height / 2); const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
    const k = Math.min(1, maxSide / Math.max(cur.width, cur.height));
    const t = document.createElement('canvas'); t.width = Math.max(1, Math.round(cur.width * k)); t.height = Math.max(1, Math.round(cur.height * k));
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(cur, 0, 0, t.width, t.height);
    return t;
  }
  /** Clear a plain white or paper background that touches the edges, keeping white highlights inside the art. */
  function keyOutWhite(ctx, W, H) {
    const im = ctx.getImageData(0, 0, W, H), d = im.data, n = W * H;
    const dist = new Float32Array(n);
    for (let i = 0; i < n; i++) dist[i] = Math.max(255 - d[i * 4], 255 - d[i * 4 + 1], 255 - d[i * 4 + 2]) / 255;
    const LO = 0.035, HI = 0.17;
    const mark = new Uint8Array(n), q = new Int32Array(n);
    let qh = 0, qt = 0;
    const push = (i) => { if (!mark[i] && dist[i] < HI) { mark[i] = 1; q[qt++] = i; } };
    for (let x = 0; x < W; x++) { push(x); push((H - 1) * W + x); }
    for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
    while (qh < qt) { const i = q[qh++], x = i % W; if (x > 0) push(i - 1); if (x < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < n - W) push(i + W); }
    if (qt < n * 0.02) return false; // no white surround to remove
    for (let i = 0; i < n; i++) {
      if (!mark[i]) continue;
      const a = Math.min(1, Math.max(0, (dist[i] - LO) / (HI - LO)));
      if (a <= 0) { d[i * 4 + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) d[i * 4 + c] = Math.max(0, Math.min(255, 255 - (255 - d[i * 4 + c]) / a)); // unmix the paper white
      d[i * 4 + 3] = Math.round(a * 255);
    }
    ctx.putImageData(im, 0, 0);
    return true;
  }
  function isOpaque(ctx, W, H) {
    const d = ctx.getImageData(0, 0, W, H).data;
    for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) return false;
    return true;
  }
  /** crop to the visible art with a small clear margin */
  function trimAlpha(c) {
    const x = c.getContext('2d'), W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (d[(y * W + xx) * 4 + 3] > 10) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.025);
    const nx = Math.max(0, x0 - pad), ny = Math.max(0, y0 - pad), nw = Math.min(W, x1 + pad + 1) - nx, nh = Math.min(H, y1 + pad + 1) - ny;
    if (nx === 0 && ny === 0 && nw === W && nh === H) return c;
    const o = document.createElement('canvas'); o.width = nw; o.height = nh;
    o.getContext('2d').drawImage(c, nx, ny, nw, nh, 0, 0, nw, nh);
    return o;
  }
  async function processArt(it, opts) {
    const img = new Image();
    img.src = fileUrl(it.src);
    await img.decode();
    const svg = /\.svg$/i.test(it.src);
    const w0 = img.naturalWidth || 1200, h0 = img.naturalHeight || 1200, L = Math.max(w0, h0);
    if (it.type === 'sticker') {
      const k = svg ? 2400 / L : Math.min(1, 3000 / L);
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0, c.width, c.height);
      let keyed = false;
      if (opts.removeWhite && isOpaque(x, c.width, c.height)) keyed = keyOutWhite(x, c.width, c.height);
      const t = trimAlpha(c);
      if (!t) throw new Error('the image is empty');
      return { full: await blobBytes(await canvasBlob(t, 'image/webp', 0.92)), thumb: await blobBytes(await canvasBlob(stepDown(t, 220), 'image/webp', 0.9)), w: t.width, h: t.height, keyed, small: L < 1200 && !svg };
    }
    const k = svg ? 3300 / L : Math.min(1, 3600 / L);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    return { full: await blobBytes(await canvasBlob(c, 'image/jpeg', 0.92)), thumb: await blobBytes(await canvasBlob(stepDown(c, 320), 'image/jpeg', 0.86)), w: c.width, h: c.height, small: L < 2000 && !svg };
  }
  const artCats = (type) => [...new Set((type === 'sticker' ? S.stkManifest : S.bgManifest).map((m) => m.category).filter(Boolean))];

  async function openArtImport(defType, preset) {
    const word = defType === 'sticker' ? 'stickers' : 'backgrounds';
    let scan = null;
    openModal(`<h2>Import ${word}</h2>
      <p class="sub">${defType === 'sticker'
        ? 'PNG with a transparent background works best (about 2000 to 3000 px on the long side). WebP, SVG and JPG work too. A JPG on white paper can have its white background removed.'
        : 'JPG or PNG at 3300 × 2550 px fits an 11 × 8.5 in page at 300 dpi. Other sizes are cropped to fill the page.'}
        A zip art pack with a <code>pack.json</code> brings its own names, categories and tags, and can hold stickers and backgrounds together.</p>
      <div id="aiStep1"><div class="ai-drop" id="aiDrop">Drop files, folders or a zip here</div>
        <div class="row gap"><button class="btn primary" id="aiFiles">Choose files or a zip…</button><button class="btn ghost" id="aiFolder">Choose a folder…</button></div></div>
      <div id="aiStep2" hidden></div>
      <div class="actions"><button class="btn ghost" id="aiCancel">Cancel</button><button class="btn primary" id="aiGo" hidden>Import</button></div>`, (m) => {
      const showScan = async (paths) => {
        if (!paths || !paths.length) return;
        $('#aiStep1', m).innerHTML = '<p class="muted">Reading…</p>';
        scan = await api.artScan(paths);
        markReplacements(scan.items);
        scan.items.forEach((it) => { if (!it.type) it.type = defType; });
        const nRep = scan.items.filter((i) => i.replaces).length;
        const st = scan.items.filter((i) => i.type === 'sticker'), bg = scan.items.filter((i) => i.type === 'background');
        const needCat = (arr) => arr.some((i) => !i.category && !i.replaces);
        const catField = (type, label, def) => `<label>${label} <input class="ai-cat" data-type="${type}" list="aiCats-${type}" value="${esc(def)}"><datalist id="aiCats-${type}">${artCats(type).map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>`;
        $('#aiStep1', m).hidden = true;
        const s2 = $('#aiStep2', m);
        s2.hidden = false;
        s2.innerHTML = `<div class="ai-sum"><b>${st.length} sticker${st.length === 1 ? '' : 's'}</b> and <b>${bg.length} background${bg.length === 1 ? '' : 's'}</b> found${scan.packs.length ? ` in ${scan.packs.map((p) => `“${esc(p.name)}”`).join(', ')}` : ''}.${nRep ? ` <b>${nRep}</b> ${nRep === 1 ? 'is named' : 'are named'} after built-in pieces and will replace them, so pages already using those pieces switch to the new art.` : ''}</div>
          ${scan.items.length ? `<div class="ai-thumbs">${scan.items.slice(0, 24).map((i) => `<img src="${fileUrl(i.src)}" title="${esc(i.name)}${i.category ? ` (${esc(i.category)})` : ''}">`).join('')}${scan.items.length > 24 ? `<span class="muted small">+${scan.items.length - 24} more</span>` : ''}</div>` : ''}
          ${needCat(st) ? catField('sticker', 'Category for stickers without one', preset && defType === 'sticker' ? preset : 'My Stickers') : ''}
          ${needCat(bg) ? catField('background', 'Category for backgrounds without one', preset && defType === 'background' ? preset : 'My Backgrounds') : ''}
          ${st.length ? '<label class="check small"><input type="checkbox" id="aiWhite" checked> Remove plain white backgrounds from stickers that have no transparency (art drawn or scanned on white paper)</label>' : ''}
          ${scan.errors.length ? `<div class="ai-err small"><b>Skipped:</b><br>${scan.errors.slice(0, 6).map(esc).join('<br>')}${scan.errors.length > 6 ? `<br>and ${scan.errors.length - 6} more` : ''}</div>` : ''}
          <div class="progress" id="aiProg" hidden><div style="width:0%"></div></div><p class="small muted" id="aiStat"></p>`;
        const go = $('#aiGo', m);
        go.hidden = !scan.items.length;
        go.textContent = `Import ${scan.items.length}`;
      };
      $('#aiFiles', m).addEventListener('click', async () => showScan(await api.artPick('files')));
      $('#aiFolder', m).addEventListener('click', async () => showScan(await api.artPick('folder')));
      const drop = $('#aiDrop', m);
      drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('over'));
      drop.addEventListener('drop', (e) => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('over'); showScan([...e.dataTransfer.files].map((f) => api.pathForFile(f)).filter(Boolean)); });
      $('#aiCancel', m).addEventListener('click', () => { api.artDone(); closeModal(); });
      $('#aiGo', m).addEventListener('click', async () => {
        if (!scan || !scan.items.length) return;
        const go = $('#aiGo', m);
        go.disabled = true; $('#aiCancel', m).disabled = true;
        const fallback = {};
        $$('.ai-cat', m).forEach((inp) => { fallback[inp.dataset.type] = inp.value.trim() || (inp.dataset.type === 'sticker' ? 'My Stickers' : 'My Backgrounds'); });
        const removeWhite = !!($('#aiWhite', m) || {}).checked;
        $('#aiProg', m).hidden = false;
        const res = await runArtImport(scan.items, { fallback, removeWhite }, (i, n) => { $('#aiProg div', m).style.width = `${Math.round((i / n) * 100)}%`; $('#aiStat', m).textContent = `${i} of ${n}`; });
        await api.artDone();
        closeModal();
        afterArtImport(res, defType);
      });
    });
  }
  async function runArtImport(items, opts, progress) {
    const ua = S.userArt;
    const res = { stickers: 0, backgrounds: 0, updated: 0, replaced: 0, failed: [], keyed: 0, small: 0, lastCat: {} };
    const now = Date.now().toString(36);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      progress(i, items.length);
      try {
        const out = await processArt(it, opts);
        const isStk = it.type === 'sticker';
        const id = it.replaces ? `u-${isStk ? '' : 'bg-'}r-${artSlug(it.replaces)}` : `u-${isStk ? '' : 'bg-'}${it.pack ? `${artSlug(it.pack)}--${artSlug(it.id || it.name)}` : `${artSlug(it.name)}-${artHash(it.src)}`}`;
        const file = isStk ? `stickers/${id}.webp` : `backgrounds/${id}.jpg`;
        const thumb = isStk ? `thumbs/${id}.webp` : `thumbs/${id}.jpg`;
        await api.artSave(file, out.full);
        await api.artSave(thumb, out.thumb);
        const entry = { id, name: it.name, category: it.category || opts.fallback[it.type] || (isStk ? 'My Stickers' : 'My Backgrounds'), file, thumb, w: out.w, h: out.h, tags: it.tags || [], v: now };
        if (it.credit) entry.credit = it.credit;
        if (it.pack) entry.pack = it.pack;
        if (isStk && it.width) entry.width = it.width;
        if (it.replaces) {
          const orig = (isStk ? BUILTIN_STK : BUILTIN_BG).find((b) => b.id === it.replaces) || {};
          entry.replaces = it.replaces; entry.name = orig.name || entry.name; entry.category = orig.category || entry.category;
          res.replaced++;
        }
        const list = isStk ? ua.stickers : ua.backgrounds;
        const at = list.findIndex((x) => x.id === id);
        if (at >= 0) { list[at] = entry; res.updated++; } else list.push(entry);
        const cache = isStk ? stkCache : bgCache;
        cache.delete(id); if (it.replaces) cache.delete(it.replaces);
        if (isStk) res.stickers++; else res.backgrounds++;
        if (out.keyed) res.keyed++;
        if (out.small) res.small++;
        res.lastCat[it.type] = entry.category;
      } catch (err) {
        res.failed.push(`${it.name}: ${err && err.message ? err.message : 'could not be read'}`);
      }
    }
    progress(items.length, items.length);
    await api.artManifestWrite({ stickers: ua.stickers, backgrounds: ua.backgrounds });
    mergeArt();
    return res;
  }
  function afterArtImport(res, defType) {
    if (res.lastCat.sticker) { stkCat = res.lastCat.sticker; if ($('#stkSearch')) $('#stkSearch').value = ''; }
    renderStickers();
    renderBackgrounds();
    markThumbsDirty();
    render(false);
    const parts = [];
    if (res.stickers) parts.push(`${res.stickers} sticker${res.stickers === 1 ? '' : 's'}`);
    if (res.backgrounds) parts.push(`${res.backgrounds} background${res.backgrounds === 1 ? '' : 's'}`);
    let msg = parts.length ? `Imported ${parts.join(' and ')}${res.updated ? ` (${res.updated} updated from an earlier import)` : ''}.` : 'Nothing was imported.';
    if (res.replaced) msg += ` ${res.replaced} replaced built-in art with the same name (right-click one to put the original back).`;
    if (res.keyed) msg += ` White backgrounds removed from ${res.keyed}.`;
    if (res.small) msg += ` ${res.small} ${res.small === 1 ? 'is' : 'are'} on the small side and may look soft when printed large.`;
    if (res.failed.length) msg += ` ${res.failed.length} could not be read (${res.failed.slice(0, 2).join('; ')}).`;
    toast(msg, 9000);
    if (defType === 'background' && res.lastCat.background) {
      const h = [...$$('#bgCats h3')].find((x) => x.textContent === res.lastCat.background);
      if (h) h.scrollIntoView({ block: 'start' });
    }
  }
  /** rename, recategorize, retag or delete one imported sticker or background */
  function editUserArt(type, id) {
    const list = type === 'sticker' ? S.userArt.stickers : S.userArt.backgrounds;
    const it = list.find((x) => x.id === id) || list.find((x) => x.replaces === id);
    if (!it) return;
    if (it.replaces) {
      const orig = (type === 'sticker' ? BUILTIN_STK : BUILTIN_BG).find((b) => b.id === it.replaces) || {};
      const origThumb = type === 'sticker' ? stkThumb(orig) : bgThumb(orig);
      openModal(`<h2>${esc(orig.name || it.name)}</h2><p class="sub">Your imported art is standing in for this built-in ${type}. Pages that use it show your version.</p>
        <div class="ai-swap"><figure><img src="${userUrl(it.thumb, it.v)}"><figcaption>Yours</figcaption></figure><figure><img src="${origThumb}"><figcaption>Original</figcaption></figure></div>
        <div class="actions"><button class="btn ghost" id="aeRestore">Put the original back</button><span class="grow"></span><button class="btn primary" id="aeCancel">Close</button></div>`, (m) => {
        $('#aeCancel', m).addEventListener('click', closeModal);
        $('#aeRestore', m).addEventListener('click', async () => {
          await api.artDelete([it.file, it.thumb]);
          const at = list.indexOf(it);
          if (at >= 0) list.splice(at, 1);
          await api.artManifestWrite({ stickers: S.userArt.stickers, backgrounds: S.userArt.backgrounds });
          const cache = type === 'sticker' ? stkCache : bgCache;
          cache.delete(it.id); cache.delete(it.replaces);
          closeModal(); mergeArt(); renderStickers(); renderBackgrounds(); markThumbsDirty(); render(false);
          toast(`${orig.name || 'The original'} is back to the original art.`);
        });
      });
      return;
    }
    const W = S.project.size.w;
    openModal(`<h2>Imported ${type}</h2>
      <div class="ai-edit"><img src="${userUrl(it.thumb, it.v)}"><div class="grid2">
        <label>Name <input id="aeName" value="${esc(it.name)}"></label>
        <label>Category <input id="aeCat" list="aeCats" value="${esc(it.category)}"><datalist id="aeCats">${artCats(type).map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>
        <label>Search tags <input id="aeTags" value="${esc((it.tags || []).join(', '))}" placeholder="winter, chickadee, january"></label>
        ${type === 'sticker' ? `<label>Starting width (inches) <input id="aeWidth" type="number" min="0.3" max="${W}" step="0.1" value="${it.width || ''}" placeholder="automatic"></label>` : ''}
      </div></div>
      ${it.credit ? `<p class="small muted">From ${esc(it.credit)}</p>` : ''}
      <div class="actions"><button class="btn danger" id="aeDel">Delete</button><span class="grow"></span><button class="btn ghost" id="aeCancel">Cancel</button><button class="btn primary" id="aeSave">Save</button></div>`, (m) => {
      $('#aeCancel', m).addEventListener('click', closeModal);
      $('#aeSave', m).addEventListener('click', async () => {
        it.name = $('#aeName', m).value.trim() || it.name;
        it.category = $('#aeCat', m).value.trim() || it.category;
        it.tags = $('#aeTags', m).value.split(',').map((t) => t.trim()).filter(Boolean);
        if (type === 'sticker') { const wv = parseFloat($('#aeWidth', m).value); if (wv > 0) it.width = wv; else delete it.width; }
        await api.artManifestWrite({ stickers: S.userArt.stickers, backgrounds: S.userArt.backgrounds });
        mergeArt(); closeModal(); renderStickers(); renderBackgrounds();
      });
      $('#aeDel', m).addEventListener('click', async () => {
        const used = S.project.pages.filter((pg) => (type === 'sticker' ? (pg.stickers || []).some((k) => k.sid === id) : pg.bg.type === 'preset' && pg.bg.id === id)).length;
        const ok = await confirmModal(`Delete “${it.name}”?`, used ? `It is used on ${used} page${used === 1 ? '' : 's'} of this project and will disappear from ${used === 1 ? 'it' : 'them'}. This can't be undone.` : `This removes it from the picker and from your computer. Projects that use it won't show it anymore.`, 'Delete', true);
        if (!ok) return;
        await api.artDelete([it.file, it.thumb]);
        const at = list.indexOf(it);
        if (at >= 0) list.splice(at, 1);
        await api.artManifestWrite({ stickers: S.userArt.stickers, backgrounds: S.userArt.backgrounds });
        (type === 'sticker' ? stkCache : bgCache).delete(id);
        mergeArt(); renderStickers(); renderBackgrounds(); markThumbsDirty(); render(false);
        toast(`Deleted ${it.name}.`);
      });
    });
  }
  $('#btnStkImport').addEventListener('click', () => openArtImport('sticker', stkCat !== 'All' ? stkCat : null));
  $('#btnBgImport').addEventListener('click', () => openArtImport('background'));
  document.addEventListener('contextmenu', (e) => {
    const t = e.target.closest && e.target.closest('.stk-tile.mine, .bg-tile.mine');
    if (!t) return;
    e.preventDefault();
    hpHide();
    if (t.classList.contains('stk-tile')) editUserArt('sticker', t.dataset.sid); else editUserArt('background', t.dataset.bg);
  });

  // ------------------------------------------------------------------ docked panel controls
  $$('#panel .tab').forEach((tab) => {
    const dock = tab.querySelector(':scope > .dock');
    if (!dock) return;
    tab.addEventListener('scroll', () => dock.classList.toggle('stuck', tab.scrollTop > 0 && dock.getBoundingClientRect().top <= tab.getBoundingClientRect().top + 1), { passive: true });
  });

  // ------------------------------------------------------------------ hover preview
  // Rest the pointer on a photo, sticker or background tile and a larger view floats beside the panel.
  const HOVER_MS = 900;
  const hp = document.createElement('div');
  hp.id = 'hoverPv';
  hp.hidden = true;
  document.body.appendChild(hp);
  let hpTimer = null, hpEl = null;
  function hpInfo(el) {
    if (el.matches('#libGrid .thumb')) {
      const p = (S.libList || [])[+el.dataset.i];
      if (!p) return null;
      const d = new Date(p.taken);
      return { src: thumbUrl(p.path, 900), title: p.name, sub: `${d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })} (${el.dataset.src || 'date'})`, photo: true };
    }
    if (el.matches('.stk-tile')) {
      const m = stickerMeta(el.dataset.sid);
      return m && { src: stkSrc(m), title: m.name, sub: m.user ? `${m.category}${m.credit ? `, ${m.credit}` : ''}. Imported: right-click to rename, recategorize or delete.` : `${m.category}. Click to add, or drag onto the page.` };
    }
    if (el.matches('.bg-tile')) {
      const b = (S.bgManifest || []).find((x) => x.id === el.dataset.bg);
      return b && { src: bgSrc(b), title: b.name, sub: b.user ? `${b.category}. Imported: right-click to rename, recategorize or delete.` : b.category, photo: true, bg: true };
    }
    return null;
  }
  function hpPlace() {
    if (!hpEl || hp.hidden) return;
    const r = hpEl.getBoundingClientRect();
    const pr = $('#panel').getBoundingClientRect();
    const h = hp.offsetHeight, w = hp.offsetWidth;
    hp.style.left = `${Math.min(window.innerWidth - w - 10, pr.right + 14)}px`;
    hp.style.top = `${clamp(r.top + r.height / 2 - h / 2, 66, window.innerHeight - h - 10)}px`;
  }
  function hpShow(el) {
    const info = hpInfo(el);
    if (!info) return;
    hp.className = info.photo ? 'photo' : '';
    hp.innerHTML = `<img alt=""><div class="cap"><b>${esc(info.title)}</b><span>${esc(info.sub)}</span></div>`;
    const img = hp.querySelector('img');
    if (info.bg) img.style.aspectRatio = `${S.project.size.w} / ${S.project.size.h}`, img.style.objectFit = 'cover', img.style.width = '440px';
    img.onload = hpPlace;
    img.src = info.src;
    hp.hidden = false;
    hpPlace();
    requestAnimationFrame(() => hp.classList.add('on'));
  }
  function hpHide() {
    clearTimeout(hpTimer); hpTimer = null; hpEl = null;
    if (!hp.hidden) { hp.classList.remove('on'); hp.hidden = true; hp.innerHTML = ''; }
  }
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest && e.target.closest('#libGrid .thumb, #stkGrid .stk-tile, #bgCats .bg-tile');
    if (t === hpEl) return;
    hpHide();
    if (t && e.pointerType !== 'touch') { hpEl = t; hpTimer = setTimeout(() => hpShow(t), HOVER_MS); }
  });
  ['pointerdown', 'dragstart', 'keydown'].forEach((ev) => window.addEventListener(ev, hpHide, true));
  window.addEventListener('blur', hpHide);
  window.addEventListener('wheel', hpHide, { passive: true, capture: true });
  // a scroll moves the tile away from a preview that is already open; a pending one just waits for the pointer to settle
  $$('#panel .tab').forEach((tab) => tab.addEventListener('scroll', () => { if (!hp.hidden) hpHide(); }, { passive: true }));

  // ------------------------------------------------------------------ tabs, top bar
  function showTab(name) {
    $$('#rail [data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === name));
    $$('#panel .tab').forEach((s) => { s.hidden = s.dataset.tab !== name; });
    if (name === 'layouts') renderLayouts();
    if (name === 'events') renderEventsPanel();
    if (name === 'stickers') renderStickers();
  }
  $('#rail').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tab) showTab(b.dataset.tab);
    if (b.dataset.action === 'help') showHelp();
  });
  function syncPanels() { renderLibrary(); renderLayouts(); syncPagePanel(); syncTextPanel(); highlightCurrentBg(); renderEventsPanel(); }

  $('#projName').addEventListener('change', (e) => mutate(() => { S.project.name = e.target.value.trim() || 'My Layout'; }, { keepSel: true }));
  $('#sizeLabel').addEventListener('click', () => showTab('page'));
  $('#btnUndo').addEventListener('click', undo);
  $('#btnRedo').addEventListener('click', redo);
  $('#zoomIn').addEventListener('click', () => { S.zoomIdx = Math.min(ZOOMS.length - 1, S.zoomIdx + 1); render(true); });
  $('#zoomOut').addEventListener('click', () => { S.zoomIdx = Math.max(0, S.zoomIdx - 1); render(true); });
  $('#zoomLabel').addEventListener('dblclick', () => { S.zoomIdx = 2; render(true); });
  $('#advToggle').addEventListener('change', (e) => { S.advanced = e.target.checked; render(false); });
  $('#guideToggle').addEventListener('change', (e) => { S.guides = e.target.checked; drawEditor(); });
  $('#prevPage').addEventListener('click', () => goPage(S.pageIndex - 1));
  $('#nextPage').addEventListener('click', () => goPage(S.pageIndex + 1));
  window.addEventListener('resize', () => render(true));

  // ------------------------------------------------------------------ project files
  function loadProject(p, path) {
    if (!p || !Array.isArray(p.pages) || !p.size) throw new Error('This file is not a Photo Layout Studio project.');
    p.library = p.library || { folders: [], photos: [] };
    p.calendar = p.calendar || { groups: {}, hidden: [], sets: [] };
    p.calendar.groups = p.calendar.groups || {}; p.calendar.hidden = p.calendar.hidden || []; p.calendar.sets = p.calendar.sets || [];
    let setsChanged = false;
    (p.calendar.embedded || []).forEach((st) => { if (!S.sets.some((x) => x.id === st.id)) { S.sets.push(JSON.parse(JSON.stringify(st))); setsChanged = true; } });
    delete p.calendar.embedded;
    if (Array.isArray(p.events) && p.events.length) {
      const st = { id: uid(), name: 'My events', color: SET_COLORS[S.sets.length % SET_COLORS.length], events: p.events.map((e) => ({ ...e, id: e.id || uid() })) };
      S.sets.push(st);
      p.calendar.sets.push(st.id);
      setsChanged = true;
    }
    delete p.events;
    window.CalSets = S.sets;
    if (setsChanged) api.setsWrite(S.sets).catch(() => {});
    p.pages.forEach((pg) => {
      pg.id = pg.id || uid(); pg.style = { ...defaultStyle(), ...(pg.style || {}) }; pg.texts = pg.texts || []; pg.bg = pg.bg || { type: 'color', color: '#ffffff' };
      pg.slots = pg.slots || [];
      if (pg.kind === 'grid') { pg.cal = { ...window.Cal.defaults(), ...(pg.cal || {}) }; pg.dayPhotos = pg.dayPhotos || {}; }
      pg.slots.forEach((sl) => { if (sl.photo && sl.photo.bw && !sl.photo.filter) { sl.photo.filter = 'bw'; delete sl.photo.bw; } });
    });
    p.dpi = p.dpi || 300;
    p.bleed = p.bleed == null ? 0.125 : p.bleed;
    S.project = p;
    S.projectPath = path || null;
    S.pageIndex = 0;
    S.sel = null;
    S.history = []; S.future = [];
    S.libSel.clear();
    S.dirty = false;
    thumbState.clear();
    $('#storyStrip').dataset.ids = '';
    render(true);
    syncPanels();
    updateTitle();
  }
  function projectForDisk() {
    const c = S.project.calendar || {};
    const embedded = S.sets.filter((st) => (c.sets || []).includes(st.id));
    return { ...S.project, calendar: { ...c, embedded } };
  }
  async function saveProject(saveAs) {
    const json = JSON.stringify(projectForDisk(), null, 1);
    const p = await api.saveProject(json, S.projectPath, saveAs, S.project.name);
    if (p) { const wasAs = saveAs && S.projectPath && p !== S.projectPath; S.projectPath = p; S.dirty = false; updateTitle(); autosave(); toast(wasAs ? `Saved as ${baseName(p)}. You are now working in the new copy.` : 'Project saved.'); }
  }
  async function openProject() {
    const r = await api.openProject();
    if (!r) return;
    try { loadProject(JSON.parse(r.json), r.path); toast(`Opened ${baseName(r.path)}.`); } catch (err) { toast(String(err.message || err), 5000); }
  }
  $('#btnSave').addEventListener('click', (e) => saveProject(e.shiftKey));
  $('#btnSaveAs').addEventListener('click', () => saveProject(true));
  $('#btnOpen').addEventListener('click', openProject);
  $('#btnNew').addEventListener('click', () => showNewProject(true));

  function showNewProject(cancelable) {
    let tpl = 'calendar';
    const sizeOpts = SIZE_PRESETS.filter((p) => p.w).map((p) => `<option value="${p.id}">${p.name}</option>`).join('');
    const nextYear = new Date().getFullYear() + (new Date().getMonth() >= 6 ? 1 : 0);
    openModal(`
      <h2>New project</h2>
      <p class="sub">Each page exports as one finished image, ready to print or upload to any print service as a single full-page photo.</p>
      <div class="tpl-grid">
        <button class="tpl on" data-tpl="calendar"><b>Wall calendar</b><span>Cover plus 12 month photo pages, 11 × 8.5 in, with watercolor backgrounds already picked.</span></button>
        <button class="tpl" data-tpl="pages"><b>Photo pages</b><span>Any number of pages at one size. Good for books, cards or a set of prints.</span></button>
        <button class="tpl" data-tpl="single"><b>Single collage</b><span>One page, any size. Good for a poster or a framed print.</span></button>
      </div>
      <div class="form-grid">
        <label>Project name <input id="npName" value="Calendar ${nextYear}"></label>
        <label id="npYearL">Calendar year <input id="npYear" value="${nextYear}"></label>
        <label id="npDatesL" class="check" style="flex-direction:row;align-items:center;gap:6px;grid-column:1/3"><input type="checkbox" id="npDates" checked> Include calendar date pages (a month grid after each photo page, with holidays, your events and photos on dates)</label>
        <label id="npSizeL" hidden>Page size <select id="npSize">${sizeOpts}</select></label>
        <label id="npCountL" hidden>Number of pages <input id="npCount" type="number" min="1" max="60" value="10"></label>
      </div>
      <div id="npSetsL" style="margin-top:12px">${S.sets.length ? `<label>Calendar sets to include</label><div class="np-sets">${S.sets.map((st) => `<label class="check" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" class="npSet" value="${st.id}" ${(S.project && (S.project.calendar || {}).sets || []).includes(st.id) ? 'checked' : ''}><span class="dot" style="background:${st.color}"></span>${esc(st.name)} <span class="muted small">(${st.events.length})</span></label>`).join('')}</div>` : '<p class="muted small">Tip: under Events you can save calendar sets (one per family, group or person) and reuse them on any calendar.</p>'}</div>
      <label class="check" style="flex-direction:row;align-items:center;gap:6px;margin-top:12px"><input type="checkbox" id="npKeep" ${S.project && S.project.library.photos.length ? 'checked' : ''}> Keep the current photo library</label>
      <div class="actions">${cancelable ? '<button class="btn ghost" id="npCancel">Cancel</button>' : ''}<button class="btn primary" id="npCreate">Create</button></div>`, (m) => {
      const sync = () => {
        $$('.tpl', m).forEach((b) => b.classList.toggle('on', b.dataset.tpl === tpl));
        $('#npYearL', m).hidden = tpl !== 'calendar';
        $('#npDatesL', m).hidden = tpl !== 'calendar';
        $('#npSetsL', m).hidden = tpl !== 'calendar';
        $('#npSizeL', m).hidden = tpl === 'calendar';
        $('#npCountL', m).hidden = tpl !== 'pages';
        const nm = $('#npName', m);
        if (/^((\S+ )?Calendar \d{4}|My Collage|My Photo Pages)$/.test(nm.value)) nm.value = tpl === 'calendar' ? `Calendar ${$('#npYear', m).value}` : tpl === 'single' ? 'My Collage' : 'My Photo Pages';
      };
      $$('.tpl', m).forEach((b) => b.addEventListener('click', () => { tpl = b.dataset.tpl; sync(); }));
      if (cancelable) $('#npCancel', m).addEventListener('click', closeModal);
      $('#npKeep', m).disabled = !(S.project && S.project.library.photos.length);
      $('#npCreate', m).addEventListener('click', () => {
        const pre = SIZE_PRESETS.find((p) => p.id === $('#npSize', m).value) || SIZE_PRESETS[0];
        const size = tpl === 'calendar' ? { w: 11, h: 8.5 } : { w: pre.w, h: pre.h };
        const proj = makeProject({
          template: tpl === 'calendar' ? 'calendar' : 'pages', name: $('#npName', m).value.trim() || 'My Layout',
          w: size.w, h: size.h, year: tpl === 'calendar' ? $('#npYear', m).value.trim() : '', count: tpl === 'single' ? 1 : +$('#npCount', m).value,
          keepLibrary: $('#npKeep', m).checked, datePages: tpl === 'calendar' && $('#npDates', m).checked,
          sets: tpl === 'calendar' ? $$('.npSet', m).filter((c) => c.checked).map((c) => c.value) : [],
        });
        closeModal();
        loadProject(proj, null);
        S.dirty = true;
        markDirty();
        if (!proj.library.photos.length) showTab('photos');
      });
    });
  }

  // ------------------------------------------------------------------ export
  function loadFull(path) {
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => res({ img, w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => res(null);
      img.src = fileUrl(path);
    });
  }
  async function loadBgFull(id) {
    const meta = S.bgManifest.find((b) => b.id === id);
    if (!meta) return null;
    const cached = bgCache.get(id);
    if (cached && cached.state === 'ok') return cached;
    return new Promise((res) => {
      const img = new Image();
      img.onload = () => res({ img, w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => res(null);
      img.src = bgSrc(meta);
    });
  }
  function setJpegDpi(buf, dpi) {
    const b = new Uint8Array(buf);
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46 && b[8] === 0x49 && b[9] === 0x46) {
      b[13] = 1; b[14] = dpi >> 8; b[15] = dpi & 255; b[16] = dpi >> 8; b[17] = dpi & 255;
    }
    return b;
  }
  /**
   * Print layout of each exported page: the trim size plus bleed on every side, plus room outside the bleed for crop marks.
   * All values in inches. trim/bleed are boxes measured from the lower left corner (the PDF's TrimBox and BleedBox).
   */
  function printGeom(pr) {
    const { w, h } = S.project.size;
    const b = pr && pr.bleed > 0 ? pr.bleed : 0;
    const marks = !!(pr && pr.marks);
    const markStart = b + (b ? 1 / 32 : 1 / 16), markLen = 0.25;
    const outer = marks ? markStart + markLen + 1 / 16 : b;
    return {
      b, marks, markStart, markLen, outer, w, h,
      W: w + 2 * outer, H: h + 2 * outer,
      trim: outer > 0 ? [outer, outer, outer + w, outer + h] : null,
      bleed: outer > 0 ? [outer - b, outer - b, outer + w + b, outer + h + b] : null,
    };
  }
  const geomPx = (g, dpi) => ({ w: Math.round(g.w * dpi) + 2 * Math.round(g.outer * dpi), h: Math.round(g.h * dpi) + 2 * Math.round(g.outer * dpi) });
  /** Grow a finished page by the bleed (edges mirrored outward, so the trimmed page matches the screen exactly) and add crop marks. */
  function addBleed(c, dpi, g) {
    const W = c.width, H = c.height, bp = Math.round(g.b * dpi), op = Math.round(g.outer * dpi);
    const o = document.createElement('canvas');
    o.width = W + 2 * op; o.height = H + 2 * op;
    const x = o.getContext('2d');
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, o.width, o.height);
    x.drawImage(c, op, op);
    if (bp > 0) {
      const strip = (tx, ty, sx, sy, sw, sh, dx, dy, fx, fy) => { x.save(); x.translate(tx, ty); x.scale(fx, fy); x.drawImage(c, sx, sy, sw, sh, dx, dy, sw, sh); x.restore(); };
      strip(op, op, 0, 0, bp, H, 0, 0, -1, 1); // left
      strip(op + W, op, W - bp, 0, bp, H, -bp, 0, -1, 1); // right
      strip(op, op, 0, 0, W, bp, 0, 0, 1, -1); // top
      strip(op, op + H, 0, H - bp, W, bp, 0, -bp, 1, -1); // bottom
      strip(op, op, 0, 0, bp, bp, 0, 0, -1, -1); // corners
      strip(op + W, op, W - bp, 0, bp, bp, -bp, 0, -1, -1);
      strip(op, op + H, 0, H - bp, bp, bp, 0, -bp, -1, -1);
      strip(op + W, op + H, W - bp, H - bp, bp, bp, -bp, -bp, -1, -1);
    }
    if (g.marks) {
      const lw = Math.max(1, Math.round((dpi * 0.5) / 72)); // 0.5 pt
      const st = Math.round(g.markStart * dpi), len = Math.round(g.markLen * dpi), hw = Math.floor(lw / 2);
      const L = op, T = op, Rr = op + W, B = op + H;
      x.fillStyle = '#000000';
      [T, B].forEach((yy) => { x.fillRect(L - st - len, yy - hw, len, lw); x.fillRect(Rr + st, yy - hw, len, lw); });
      [L, Rr].forEach((xx) => { x.fillRect(xx - hw, T - st - len, lw, len); x.fillRect(xx - hw, B + st, lw, len); });
    }
    return o;
  }
  async function renderFull(pg, dpi, fmt, quality, warnings, print) {
    const W = Math.round(S.project.size.w * dpi), H = Math.round(S.project.size.h * dpi);
    const photos = new Map();
    const paths = [...new Set(pg.slots.filter((s) => s.photo).map((s) => s.photo.path)
      .concat(Object.values(pg.dayPhotos || {}).filter(Boolean).map((p) => p.path))
      .concat(pg.bg.type === 'image' ? [pg.bg.path] : []))];
    for (const p of paths) {
      const r = await loadFull(p);
      if (r) photos.set(p, r); else warnings.push(`${pg.name}: couldn't open ${baseName(p)}`);
    }
    pg.slots.forEach((s, i) => {
      if (!s.photo) return;
      const src = photos.get(s.photo.path);
      if (!src) return;
      const r = R.slotRect(S.project, pg, s);
      const area = R.photoArea(s, r);
      const pl = R.imagePlacement(s.photo, src.w, src.h, area.w, area.h);
      const eff = 1 / pl.s;
      if (eff < 150) warnings.push(`${pg.name}, spot ${i + 1} (${baseName(s.photo.path)}): about ${Math.round(eff)} dpi, may print soft`);
    });
    let bgFull = null;
    if (pg.bg.type === 'preset') bgFull = await loadBgFull(pg.bg.id);
    await stickersReady([pg]);
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    R.renderPage(ctx, S.project, pg, dpi, { getPhoto: (p) => photos.get(p) || null, getBackground: () => bgFull, getSticker, editor: false, guides: false });
    const g = printGeom(print);
    const out = g.outer > 0 ? addBleed(c, dpi, g) : c;
    const blob = await new Promise((res) => out.toBlob(res, fmt === 'png' ? 'image/png' : 'image/jpeg', quality));
    if (out !== c) out.width = out.height = 0;
    c.width = c.height = 0;
    photos.forEach((v) => { v.img.src = ''; });
    let buf = await blob.arrayBuffer();
    if (fmt !== 'png') buf = setJpegDpi(buf, dpi).buffer;
    return buf;
  }
  function showExport() {
    const n = S.project.pages.length;
    const dpi = S.project.dpi;
    const { w, h } = S.project.size;
    const empties = (pages) => pages.reduce((a, p) => a + p.slots.filter((s) => !s.photo && s.frame !== 'polaroid').length, 0);
    openModal(`
      <h2>Export</h2>
      <p class="sub">Every page becomes one ${w} × ${h} in image. At a print service, use a one-photo, full-page layout for each page.</p>
      <div class="xfmt">
        <label class="xopt"><input type="radio" name="xf" value="pdf" checked><span><b>PDF, all pages</b><small>One file with every page at full resolution. Good for printing at home or sending to a print shop.</small></span></label>
        <label class="xopt"><input type="radio" name="xf" value="pdfs"><span><b>PDF, one file per page</b><small>A numbered PDF for each page, in printing order, saved in a folder. What many print shops ask for.</small></span></label>
        <label class="xopt"><input type="radio" name="xf" value="zip"><span><b>JPG package (.zip)</b><small>One zip holding a JPG of each page, ready to upload.</small></span></label>
        <label class="xopt"><input type="radio" name="xf" value="jpg"><span><b>JPG files in a folder</b><small>Each page saved as its own JPG.</small></span></label>
        <label class="xopt"><input type="radio" name="xf" value="png"><span><b>PNG files in a folder</b><small>Lossless, much larger files.</small></span></label>
      </div>
      <div class="form-grid">
        <div><label>Pages</label><div class="radios"><label><input type="radio" name="xp" value="all" checked> All ${n} pages</label><label><input type="radio" name="xp" value="cur"> This page only</label></div></div>
        <label>Resolution <select id="xDpi"><option value="200">200 dpi</option><option value="300">300 dpi</option><option value="400">400 dpi</option></select></label>
        <label>JPG quality <input type="range" id="xQ" min="70" max="100" value="95"></label>
        <label>File name <input id="xPrefix" value="${esc(S.project.name)}"></label>
        <label class="xpdf-only">PDF author <input id="xAuthor" placeholder="Optional, shown in the PDF properties" value="${esc(lsGet('pls.pdfAuthor') || '')}"></label>
      </div>
      <div class="xprint">
        <h3>For a print shop</h3>
        <div class="form-grid">
          <label>Bleed <select id="xBleed"><option value="0">None (exact page size)</option><option value="0.0625">1/16 in on each side</option><option value="0.125">1/8 in on each side</option><option value="0.1875">3/16 in on each side</option><option value="0.25">1/4 in on each side</option></select></label>
          <label class="check"><input type="checkbox" id="xMarks"> Crop marks</label>
          <label class="check" id="xBackL"><input type="checkbox" id="xBack"> Add a blank back cover at the end</label>
        </div>
        <p class="muted small">Bleed extends each page past its edges so the shop can trim it cleanly; the edges are mirrored outward, so what's inside the trim matches the screen. PDFs mark the finished size (trim box) for the shop's software.</p>
      </div>
      <p class="muted small" id="xInfo"></p>
      <div class="progress" hidden id="xProg"><div></div></div>
      <p class="small" id="xStatus"></p>
      <div class="actions"><button class="btn ghost" id="xCancel">Close</button><button class="btn primary" id="xGo">Export</button></div>`, (m) => {
      $('#xDpi', m).value = String(dpi);
      $('#xBleed', m).value = lsGet('pls.xBleed') || '0';
      $('#xMarks', m).checked = lsGet('pls.xMarks') === '1';
      $('#xBack', m).checked = lsGet('pls.xBack') === '1';
      const inch = (v) => (Math.round(v * 1000) / 1000).toString();
      const info = () => {
        const d = +$('#xDpi', m).value;
        const all = m.querySelector('input[name=xp]:checked').value === 'all';
        const f = m.querySelector('input[name=xf]:checked').value;
        const e = empties(all ? S.project.pages : [page()]);
        $('.xpdf-only', m).hidden = f !== 'pdf' && f !== 'pdfs';
        $('#xBackL', m).hidden = !all;
        const g = printGeom({ bleed: +$('#xBleed', m).value, marks: $('#xMarks', m).checked });
        const px = geomPx(g, d);
        const count = all ? n + ($('#xBack', m).checked ? 1 : 0) : 1;
        const sizeNote = g.outer > 0 ? `Each page is ${inch(g.W)} × ${inch(g.H)} in (${w} × ${h} in after trimming), ` : `Each page is ${w} × ${h} in, `;
        const grids = S.project.pages.filter((p) => p.kind === 'grid').length;
        const sheets = all && grids && count % 2 === 0 ? ` ${count} pages print on ${count / 2} sheets.` : all && grids ? ` ${count} pages: a blank back cover makes it an even ${count + 1} for ${(count + 1) / 2} sheets.` : '';
        $('#xInfo', m).textContent = `${sizeNote}${px.w} × ${px.h} pixels.${sheets}${e ? ` ${e} empty photo spot${e > 1 ? 's' : ''} will be left blank.` : ''}`;
      };
      m.addEventListener('change', info);
      info();
      $('#xCancel', m).addEventListener('click', closeModal);
      $('#xGo', m).addEventListener('click', async () => {
        const fmt = m.querySelector('input[name=xf]:checked').value;
        const all = m.querySelector('input[name=xp]:checked').value === 'all';
        const d = +$('#xDpi', m).value;
        const q = +$('#xQ', m).value / 100;
        const prefix = ($('#xPrefix', m).value.trim() || 'Pages').replace(/[<>:"/\\|?*]/g, '_');
        const pdfAuthor = $('#xAuthor', m).value.trim();
        lsSet('pls.pdfAuthor', pdfAuthor);
        const print = { bleed: +$('#xBleed', m).value, marks: $('#xMarks', m).checked };
        const back = all && $('#xBack', m).checked;
        lsSet('pls.xBleed', String(print.bleed)); lsSet('pls.xMarks', print.marks ? '1' : '0'); lsSet('pls.xBack', $('#xBack', m).checked ? '1' : '0');
        const g = printGeom(print);
        const px = geomPx(g, d);
        const pages = all ? S.project.pages.map((p, i) => [p, i]) : [[page(), S.pageIndex]];
        if (back) pages.push([{ name: 'Back cover', kind: 'blank', slots: [], texts: [], stickers: [], dayPhotos: {}, bg: { type: 'color', color: '#ffffff' }, style: defaultStyle(), layoutId: 'blank', fullBleed: false }, S.project.pages.length]);
        const pdfPage = (data) => ({ jpeg: data, px, inches: { w: g.W, h: g.H }, trim: g.trim, bleed: g.bleed });
        const fname = (pg, i, ext) => `${prefix} - ${String(i + 1).padStart(2, '0')} ${pg.name}.${ext}`.replace(/[<>:"/\\|?*]/g, '_');
        let target = null;
        if (fmt === 'pdf' || fmt === 'zip') {
          target = await api.saveDialog({
            title: fmt === 'pdf' ? 'Save PDF' : 'Save JPG package',
            defaultPath: `${prefix}${fmt === 'pdf' ? '' : ' - JPGs'}.${fmt}`,
            filters: [fmt === 'pdf' ? { name: 'PDF', extensions: ['pdf'] } : { name: 'Zip archive', extensions: ['zip'] }],
          });
        } else target = await api.pickExportFolder(); // jpg, png and one PDF per page all go into a folder
        if (!target) return;
        $('#xGo', m).disabled = true;
        $('#xProg', m).hidden = false;
        const warnings = [];
        const collected = [];
        try {
          for (let k = 0; k < pages.length; k++) {
            const [pg, i] = pages[k];
            $('#xStatus', m).textContent = `Rendering ${pg.name} (${k + 1} of ${pages.length})…`;
            const isPdf = fmt === 'pdf' || fmt === 'pdfs';
            const buf = await renderFull(pg, d, fmt === 'png' ? 'png' : 'jpg', isPdf ? Math.min(q, 0.95) : q, warnings, print);
            if (fmt === 'jpg' || fmt === 'png') await api.writeFile(target, fname(pg, i, fmt), buf);
            else if (fmt === 'pdfs') {
              const one = window.Packers.buildPdf([pdfPage(new Uint8Array(buf))], { title: `${S.project.name}: ${pg.name}`, author: pdfAuthor });
              await api.writeFile(target, fname(pg, i, 'pdf'), one);
            } else collected.push({ name: fname(pg, i, 'jpg'), data: new Uint8Array(buf) });
            $('#xProg div', m).style.width = `${((k + 1) / pages.length) * (fmt === 'pdf' || fmt === 'zip' ? 90 : 100)}%`;
          }
          if (fmt === 'pdf') {
            $('#xStatus', m).textContent = 'Writing PDF…';
            const pdf = window.Packers.buildPdf(collected.map((c) => pdfPage(c.data)), { title: S.project.name, author: pdfAuthor });
            await api.writePath(target, pdf);
          } else if (fmt === 'zip') {
            $('#xStatus', m).textContent = 'Writing zip…';
            await api.writePath(target, window.Packers.buildZip(collected));
          }
          $('#xProg div', m).style.width = '100%';
          const where = window.PLS_ANDROID ? baseName(target) : target;
          $('#xStatus', m).innerHTML = `Exported ${pages.length} page${pages.length > 1 ? 's' : ''} to <b>${esc(where)}</b>.` +
            (warnings.length ? `<br><br><b>Check these:</b><br>${warnings.slice(0, 12).map(esc).join('<br>')}${warnings.length > 12 ? `<br>…and ${warnings.length - 12} more` : ''}` : '');
          const open = document.createElement('button');
          open.className = 'btn ghost';
          open.textContent = fmt === 'pdf' || fmt === 'zip' ? 'Show file' : 'Open folder';
          open.addEventListener('click', () => (fmt === 'pdf' || fmt === 'zip' ? api.showItem(target) : api.openPath(target)));
          $('.actions', m).prepend(open);
          if (api.shareFile && (fmt === 'pdf' || fmt === 'zip')) {
            const sh = document.createElement('button');
            sh.className = 'btn ghost';
            sh.textContent = 'Share…';
            sh.addEventListener('click', () => api.shareFile(target));
            $('.actions', m).prepend(sh);
          }
        } catch (err) {
          $('#xStatus', m).textContent = 'Export failed: ' + (err.message || err);
        }
        $('#xGo', m).disabled = false;
      });
    });
  }
  $('#btnExport').addEventListener('click', showExport);

  // ------------------------------------------------------------------ preview
  let pvIndex = 0;
  let pvMode = localStorage.getItem('pls.pvMode') || 'pages';
  /** Preview items: single pages, or in "months" mode a photo page paired with the date page after it. */
  function pvItems() {
    const P = S.project.pages;
    if (pvMode !== 'months') return P.map((_, i) => [i]);
    const out = [];
    for (let i = 0; i < P.length; i++) {
      if (P[i].kind !== 'grid' && P[i + 1] && P[i + 1].kind === 'grid') { out.push([i, i + 1]); i++; } else out.push([i]);
    }
    return out;
  }
  function drawBinding(ctx, x, y, w, gap, k) {
    // wire-o binding between the two halves of a wall calendar
    ctx.save();
    ctx.fillStyle = '#2a2725';
    ctx.fillRect(x, y, w, gap);
    const pitch = 0.42 * k;
    const n = Math.floor((w - 0.4 * k) / pitch);
    const start = x + (w - (n - 1) * pitch) / 2;
    for (let i = 0; i < n; i++) {
      const cx = start + i * pitch;
      ctx.fillStyle = '#1d1b1a';
      [y - 0.16 * k, y + gap + 0.16 * k].forEach((hy) => { ctx.beginPath(); ctx.ellipse(cx, hy, 0.045 * k, 0.06 * k, 0, 0, Math.PI * 2); ctx.fill(); });
      ctx.strokeStyle = '#d9d6d2';
      ctx.lineWidth = 0.035 * k;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 0.05 * k, y - 0.16 * k); ctx.lineTo(cx - 0.05 * k, y + gap + 0.16 * k); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 0.05 * k, y - 0.16 * k); ctx.lineTo(cx + 0.05 * k, y + gap + 0.16 * k); ctx.stroke();
    }
    ctx.restore();
  }
  function drawPreview() {
    const c = $('#previewCanvas');
    const { w, h } = S.project.size;
    const items = pvItems();
    pvIndex = clamp(pvIndex, 0, items.length - 1);
    const it = items[pvIndex];
    const gap = it.length === 2 ? 0.3 : 0;
    const totalH = h * it.length + gap;
    const ppi = Math.min((window.innerWidth - 160) / w, (window.innerHeight - 150) / totalH);
    const k = ppi * DPR();
    c.style.width = Math.round(w * ppi) + 'px'; c.style.height = Math.round(totalH * ppi) + 'px';
    c.width = Math.round(w * k); c.height = Math.round(totalH * k);
    const ctx = c.getContext('2d');
    const env = { getPhoto: getPreview, getBackground, getSticker, editor: false, guides: false };
    it.forEach((pi, n) => {
      ctx.save();
      ctx.translate(0, n * (h + gap) * k);
      ctx.beginPath(); ctx.rect(0, 0, w * k, h * k); ctx.clip();
      R.renderPage(ctx, S.project, S.project.pages[pi], k, env);
      ctx.restore();
    });
    if (it.length === 2) drawBinding(ctx, 0, h * k, w * k, gap * k, k);
    [pvIndex + 1, pvIndex - 1].forEach((j) => (items[j] || []).forEach((pi) => pagePaths(S.project.pages[pi]).forEach((p) => getPreview(p))));
    const P = S.project.pages;
    const label = it.length === 2 ? P[it[0]].name : P[it[0]].name;
    $('#pvLabel').textContent = `${label}  ·  ${pvIndex + 1} of ${items.length}${pvMode === 'months' ? ' (whole months)' : ''}`;
    $$('#pvMode button').forEach((b) => b.classList.toggle('on', b.dataset.m === pvMode));
  }
  function openPreview() {
    const items = pvItems();
    pvIndex = Math.max(0, items.findIndex((it) => it.includes(S.pageIndex)));
    $('#previewBack').hidden = false;
    drawPreview();
  }
  function closePreview() { $('#previewBack').hidden = true; }
  $('#btnPreview').addEventListener('click', openPreview);
  $('#pvClose').addEventListener('click', closePreview);
  $('#pvPrev').addEventListener('click', () => { const n = pvItems().length; pvIndex = (pvIndex - 1 + n) % n; drawPreview(); });
  $('#pvNext').addEventListener('click', () => { const n = pvItems().length; pvIndex = (pvIndex + 1) % n; drawPreview(); });
  $('#pvMode').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const cur = pvItems()[pvIndex] || [0];
    pvMode = b.dataset.m;
    localStorage.setItem('pls.pvMode', pvMode);
    pvIndex = Math.max(0, pvItems().findIndex((it) => it.includes(cur[0])));
    drawPreview();
  });
  window.addEventListener('resize', () => { if (!$('#previewBack').hidden) drawPreview(); });

  // ------------------------------------------------------------------ help
  function showHelp() {
    openModal(`<h2>How it works</h2><div class="help-body">
      <h3>Build a page</h3>
      <ol><li><b>Photos</b>: Open Folder adds a folder (and its subfolders) to the library. Files stay where they are. Import photo zip unpacks a downloaded album (in Google Photos, open the album, use the ⋮ menu and choose Download all) into Pictures › Photo Layout Studio imports and adds it to the library. You can also drag a zip onto the photo list. Photos already in the library are skipped even when they come from a different folder or have a different name, since each file is matched by its content. Remove duplicates… (next to the folder list) cleans out copies that are already in the library.</li>
      <li><b>Layouts</b>: click a layout to apply it to the page you're on. Mosaic shuffles a new random collage each click, and Smart fit sizes rows to your photos so nothing gets cropped.</li>
      <li>Drag photos from the library onto spots on the page. Select several with Ctrl or Shift and drag them together, or use Fill page with selected.</li>
      <li><b>Backgrounds</b>: pick a watercolor, a botanical or seasonal print, a solid color or your own image.</li>
      <li><b>Stickers</b>: click one to drop it on the page or drag it into place. Drag its corner to size it and the round handle to turn it. The bar above the page has fade, mirror, Behind photos, and Stamp, which recolors it in one ink color.</li></ol>
      <h3>Adjust a photo</h3>
      <ul><li>Click a photo on the page to open the photo editor. Drag the crop window to pick what shows, drag a corner to size it, and try the filters (Magic color, Black & white, Sepia and more).</li>
      <li>Scroll over a photo to zoom it in place. Drag one photo onto another to swap them; each keeps its framing in its new spot.</li>
      <li>In the photo editor, Show the whole photo fits the entire picture in the spot with no cropping to the spot's shape. Drag the edges of the dashed box to trim it first.</li>
      <li>Advanced Edit lets you move and resize spots, tilt them, and add new photo spots or text. Edges snap to other spots, text boxes, stickers, the margins and the page center, with an orange guide line showing the match. Hold Alt while dragging to place freely.</li><li>Rest the pointer on a photo, sticker or background for a moment to see a larger preview.</li>
      <li>Import your own stickers (Stickers › Import…) or backgrounds (Backgrounds › Import backgrounds…) from PNG, WebP, SVG or JPG files, a folder, or a zip art pack. A pack's pack.json sets each item's name, category, search tags and starting size; without one, folder names become categories. Imported items have a small orange dot; right-click one to rename, recategorize, retag or delete it. A file named exactly like a built-in piece (for example bird-chickadee.png or birch-grove.jpg) replaces that piece everywhere it's used; right-click it to put the original back.</li></ul>
      <h3>Calendar date pages</h3>
      <ul><li>A new calendar includes a month grid (▦ in the page tabs) after each photo page, with US and Alaska holidays.</li>
      <li>Click a date to open its panel: events, the photo with its crop and filters, and the date's own look (date text, font, size, position, colors and opacity for the date, the event lettering and the box). The arrows at the top step to the next or previous date. Yearly events repeat every year.</li>
      <li>Drag a photo from the library onto a date to put it on that day. Drag a date's photo onto another date to swap them, or onto an empty date to move it.</li>
      <li>The Events panel holds your calendar sets (one per family, group or person). Sets are saved in the app, so tick whichever ones belong on each calendar. Import CSV as a set reads a simple Month, Day, Year, Event file, or a date list exported from another calendar or photo service.</li>
      <li>Built-in dates (US and Alaska holidays, observances, holy days, daylight saving, seasons, moon phases) can be switched on or off by group or one date at a time.</li>
      <li>Preview, then Whole months, shows each photo page above its date page the way the calendar hangs.</li>
      <li>Date pages start with the photo page's background flipped upside down, so the two halves meet at the fold.</li></ul>
      <h3>Printing</h3>
      <ol><li>Export as a JPG package (.zip) or a PDF of all pages at 300 dpi. For a print shop, Export can also save one numbered PDF per page, add bleed (1/8 in is standard) with the trim box marked in each PDF, add crop marks, and add a blank back cover so a wall calendar comes out to an even number of pages (cover, then each month's photo and dates, then the back).</li>
      <li>Print the PDF directly, or upload the JPGs to a print service, pick a one-photo full-page layout for each page, and drop the matching image in.</li>
      <li>Turn on Guides to see the trim line. Print services trim a little off the edge of full-page photos, so keep faces and text inside it.</li></ol>
      <h3>Shortcuts</h3>
      <p><kbd>Ctrl</kbd>+<kbd>Z</kbd> undo, <kbd>Ctrl</kbd>+<kbd>Y</kbd> redo, <kbd>Ctrl</kbd>+<kbd>S</kbd> save, <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> save as, <kbd>Ctrl</kbd>+<kbd>O</kbd> open, <kbd>Delete</kbd> removes the selected photo, sticker or text,
      <kbd>←</kbd> <kbd>→</kbd> change pages (or nudge a selected photo), <kbd>+</kbd> <kbd>−</kbd> zoom the selected photo, <kbd>Esc</kbd> deselect, <kbd>F12</kbd> developer tools.</p>
      <p class="muted small">Your work is saved automatically in the background, so the app reopens where you left off. Use Save to keep a project file you can reopen or back up.</p>
      </div><div class="actions"><button class="btn primary" id="hClose">Got it</button></div>`, (m) => $('#hClose', m).addEventListener('click', closeModal));
  }

  // ------------------------------------------------------------------ keyboard
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.type !== 'range' && document.activeElement.type !== 'checkbox';
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 's') { e.preventDefault(); saveProject(e.shiftKey); return; }
      if (k === 'o') { e.preventDefault(); openProject(); return; }
      if (typing) return;
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
      if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); return; }
      return;
    }
    if (!$('#previewBack').hidden) {
      if (k === 'escape') closePreview();
      if (k === 'arrowleft') $('#pvPrev').click();
      if (k === 'arrowright') $('#pvNext').click();
      return;
    }
    if (!$('#modalBack').hidden) { if (k === 'escape') closeModal(); return; }
    if (typing) return;
    const pg = page();
    const slot = S.sel && S.sel.type === 'slot' ? pg.slots[S.sel.index] : null;
    if (k === 'escape') { S.sel = null; render(false); return; }
    if (k === 'delete' || k === 'backspace') {
      e.preventDefault();
      if (S.sel && S.sel.type === 'text') mutate(() => { pg.texts.splice(S.sel.index, 1); S.sel = null; });
      else if (S.sel && S.sel.type === 'sticker') mutate(() => { pg.stickers.splice(S.sel.index, 1); S.sel = null; });
      else if (slot && slot.photo) mutate(() => { slot.photo = null; }, { keepSel: true });
      else if (slot && S.advanced) mutate(() => { pg.slots.splice(S.sel.index, 1); S.sel = null; });
      return;
    }
    if (S.sel && S.sel.type === 'sticker' && /^arrow/.test(k)) {
      e.preventDefault();
      const st = pg.stickers[S.sel.index];
      const d = e.shiftKey ? 0.02 : 0.004;
      mutate(() => {
        if (k === 'arrowleft') st.fx -= d * S.project.size.h / S.project.size.w;
        if (k === 'arrowright') st.fx += d * S.project.size.h / S.project.size.w;
        if (k === 'arrowup') st.fy -= d;
        if (k === 'arrowdown') st.fy += d;
      }, { keepSel: true, full: false });
      return;
    }
    if (slot && slot.photo && (k === '+' || k === '=' || k === '-')) {
      mutate(() => { slot.photo.zoom = clamp(slot.photo.zoom * (k === '-' ? 1 / 1.1 : 1.1), 1, 6); }, { keepSel: true });
      return;
    }
    if (slot && slot.photo && /^arrow/.test(k)) {
      e.preventDefault();
      const d = 0.04;
      mutate(() => {
        if (k === 'arrowleft') slot.photo.ox = clamp(slot.photo.ox - d, -1, 1);
        if (k === 'arrowright') slot.photo.ox = clamp(slot.photo.ox + d, -1, 1);
        if (k === 'arrowup') slot.photo.oy = clamp(slot.photo.oy - d, -1, 1);
        if (k === 'arrowdown') slot.photo.oy = clamp(slot.photo.oy + d, -1, 1);
      }, { keepSel: true, full: false });
      return;
    }
    if (k === 'arrowleft' || k === 'pageup') { e.preventDefault(); goPage(S.pageIndex - 1); }
    if (k === 'arrowright' || k === 'pagedown') { e.preventDefault(); goPage(S.pageIndex + 1); }
  });
  // stop the window from navigating when files are dropped outside the drop zones
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => e.preventDefault());

  // ------------------------------------------------------------------ startup
  async function init() {
    try { BUILTIN_BG = await (await fetch('assets/backgrounds/manifest.json')).json(); } catch (_) { BUILTIN_BG = []; }
    try { BUILTIN_STK = await (await fetch('assets/stickers/manifest.json')).json(); } catch (_) { BUILTIN_STK = []; }
    try { const ua = await api.artManifestRead(); S.userArt = { stickers: ua.stickers || [], backgrounds: ua.backgrounds || [] }; } catch (_) { S.userArt = { stickers: [], backgrounds: [] }; }
    mergeArt();
    try { S.sets = (await api.setsRead()) || []; } catch (_) { S.sets = []; }
    window.CalSets = S.sets;
    renderBackgrounds();
    let restored = false;
    try {
      const saved = JSON.parse(localStorage.getItem('pls.autosave') || 'null');
      if (saved && saved.project) {
        loadProject(saved.project, saved.projectPath);
        S.pageIndex = clamp(saved.pageIndex || 0, 0, S.project.pages.length - 1);
        S.dirty = !!saved.dirty;
        render(true);
        restored = true;
      }
    } catch (_) { restored = false; }
    if (!restored) {
      loadProject(makeProject({ template: 'calendar', name: `Calendar ${new Date().getFullYear() + 1}`, w: 11, h: 8.5, year: String(new Date().getFullYear() + 1) }), null);
      showNewProject(false);
    }
    showTab('photos');
  }
  window.__pls = { S, autosave, markThumbsDirty, render, applyLayout, placePhotos, mergePhotos, renderLibrary, loadProject, makeProject, renderFull, goPage, showExport, openPhotoEditor, openDayModal, setDayPhoto, showEvents, showTab, csvToEvents, newSet, saveSets, includeSet, editSet, renderEventsPanel, openPreview };
  init();
})();
