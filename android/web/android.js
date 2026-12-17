'use strict';
/* Android glue: loads before the app and gives it the same window.api the desktop version gets from Electron,
   backed by the Java side (PLSNative). Also handles the back button, the panel drawer on small screens and fonts. */
(function () {
  const N = window.PLSNative;
  window.PLS_ANDROID = true;
  window.PLS_TOUCH = true;
  window.PLS_BASE = '/';
  document.documentElement.classList.add('android');

  // ---------------------------------------------------------------- calls into Java
  const pending = new Map();
  let seq = 0;
  window.__plsDone = (id) => {
    const p = pending.get(id);
    if (!p) return;
    pending.delete(id);
    let r;
    try { r = JSON.parse(N.take(id)); } catch (err) { p.rej(err); return; }
    if (r.error) p.rej(new Error(r.error)); else p.res(r.value);
  };
  const call = (method, ...args) => new Promise((res, rej) => {
    const id = 'c' + (++seq);
    pending.set(id, { res, rej });
    N.call(id, method, JSON.stringify(args));
  });

  function toBytes(d) {
    if (d instanceof Uint8Array) return d;
    if (d instanceof ArrayBuffer) return new Uint8Array(d);
    if (ArrayBuffer.isView(d)) return new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    if (typeof d === 'string') return new TextEncoder().encode(d);
    return new Uint8Array(0);
  }
  function b64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  /** binary data goes over in base64 pieces into a temp file on the Java side; the call then names that file */
  async function upload(data) {
    const u8 = toBytes(data);
    const t = N.blobBegin();
    const CH = 3 * 256 * 1024; // a multiple of 3, so each piece encodes on its own
    for (let i = 0, k = 0; i < u8.length; i += CH, k++) {
      if (!N.blobAppend(t, b64(u8.subarray(i, i + CH)))) throw new Error('The file could not be handed to Android.');
      if (k % 6 === 5) await new Promise((r) => setTimeout(r, 0));
    }
    return t;
  }

  const zipListeners = new Set();
  window.__plsEvent = (name, data) => { if (name === 'zip-progress') zipListeners.forEach((cb) => { try { cb(data); } catch (_) { /* listener gone */ } }); };

  window.api = {
    pickFolder: () => call('pickFolder'),
    scanFolder: (dir, recursive) => call('scanFolder', dir, !!recursive),
    pickPhotos: () => call('pickPhotos'),
    photoInfo: (files) => call('photoInfo', files),
    pickImage: () => call('pickImage'),
    pickZip: () => call('pickZip'),
    photoFp: (files) => call('photoFp', files),
    artPick: (mode) => call('artPick', mode),
    artScan: (paths) => call('artScan', paths),
    artManifestRead: () => call('artManifestRead'),
    artManifestWrite: (m) => call('artManifestWrite', m),
    artSave: async (rel, bytes) => call('artSave', rel, await upload(bytes)),
    artDelete: (rels) => call('artDelete', rels),
    artDone: () => call('artDone'),
    importZip: (p) => call('importZip', p),
    onZipProgress: (cb) => { zipListeners.add(cb); return () => zipListeners.delete(cb); },
    saveProject: (json, currentPath, saveAs, suggested) => call('saveProject', json, currentPath || null, !!saveAs, suggested || null),
    openProject: () => call('openProject'),
    pickExportFolder: () => call('pickExportFolder'),
    writeFile: async (dir, name, data) => call('writeFile', dir, name, await upload(data)),
    fileExists: (p) => call('fileExists', p),
    saveDialog: (opts) => call('saveDialog', opts || {}),
    writePath: async (full, data) => call('writePath', full, await upload(data)),
    pickText: (title, exts) => call('pickText', title, exts),
    showItem: (p) => call('showItem', p),
    openPath: (p) => call('openPath', p),
    shareFile: (p) => call('shareFile', p),
    setsRead: () => call('setsRead'),
    setsWrite: (sets) => call('setsWrite', sets),
    appVersion: () => call('appVersion'),
    setTitle: () => {},
    pathForFile: () => '',
  };

  // ---------------------------------------------------------------- layout: the side panel becomes a drawer on small screens
  const body = () => document.body;
  const DRAWER_W = 900;
  function relayout() { requestAnimationFrame(() => window.dispatchEvent(new Event('resize'))); }
  function syncMode() {
    const b = body();
    if (!b) return;
    const wasDrawer = b.classList.contains('drawer');
    const drawer = window.innerWidth < DRAWER_W;
    b.classList.toggle('drawer', drawer);
    b.classList.toggle('short', window.innerHeight < 560);
    if (drawer && !wasDrawer && window.innerWidth < 600) b.classList.add('panel-closed');
  }
  function setPanel(open) {
    body().classList.toggle('panel-closed', !open);
    relayout();
  }
  document.addEventListener('DOMContentLoaded', () => {
    syncMode();
    // tapping the tab that's already showing folds the panel away (or brings it back)
    document.getElementById('rail').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tab]');
      if (!b) return;
      const closed = body().classList.contains('panel-closed');
      if (b.classList.contains('active') && !closed) setPanel(false);
      else if (closed) setPanel(true);
    }, true);
    // on a phone the drawer covers the page: once photos are picked, a button folds it away so a spot can be tapped
    const place = document.createElement('button');
    place.id = 'aPlace';
    place.className = 'btn primary';
    place.hidden = true;
    document.getElementById('panel').appendChild(place);
    const syncPlace = () => {
      const P = window.__pls;
      const n = P && P.S && P.S.libSel ? P.S.libSel.size : 0;
      place.hidden = !(n && body().classList.contains('drawer') && !body().classList.contains('panel-closed'));
      place.textContent = `Place ${n === 1 ? 'it' : `these ${n}`} on the page ›`;
    };
    place.addEventListener('click', () => { setPanel(false); place.hidden = true; });
    document.getElementById('libGrid').addEventListener('click', () => setTimeout(syncPlace, 0));
    document.getElementById('btnClearSel').addEventListener('click', () => setTimeout(syncPlace, 0));
    document.getElementById('rail').addEventListener('click', () => setTimeout(syncPlace, 0));
    // a tap on the page closes the drawer (and still counts as a tap on the page)
    document.getElementById('workspace').addEventListener('pointerdown', () => {
      if (body().classList.contains('drawer') && !body().classList.contains('panel-closed')) setPanel(false);
    }, true);
    loadFonts();
  });
  window.addEventListener('resize', syncMode);

  // ---------------------------------------------------------------- back button, pause
  const shown = (id) => { const e = document.getElementById(id); return !!e && !e.hidden; };
  window.__plsBack = () => {
    if (shown('previewBack') || shown('modalBack')) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return true;
    }
    if (body().classList.contains('drawer') && !body().classList.contains('panel-closed')) { setPanel(false); return true; }
    const P = window.__pls;
    if (P && P.S && P.S.sel) { P.S.sel = null; P.render(false); return true; }
    return false;
  };
  window.__plsPause = () => { try { if (window.__pls && window.__pls.autosave) window.__pls.autosave(); } catch (_) { /* nothing open yet */ } };

  // ---------------------------------------------------------------- fonts: the canvas only draws a font once it has loaded
  function loadFonts() {
    const fams = new Set();
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch (_) { continue; }
      for (const r of rules) if (r.type === CSSRule.FONT_FACE_RULE) fams.add(r.style.getPropertyValue('font-family').replace(/["']/g, '').trim());
    }
    const loads = [];
    fams.forEach((f) => ['400', '700', 'italic 400'].forEach((w) => loads.push(document.fonts.load(`${w} 20px "${f}"`).catch(() => null))));
    Promise.all(loads).then(() => {
      const P = window.__pls;
      if (P && P.markThumbsDirty) P.markThumbsDirty();
      relayout();
    });
  }
})();
