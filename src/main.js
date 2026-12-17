'use strict';
const { app, BrowserWindow, ipcMain, dialog, protocol, net, nativeImage, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const { pathToFileURL } = require('url');

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif', '.jfif', '.tif', '.tiff']);
const APP_DIR = __dirname;

protocol.registerSchemesAsPrivileged([
  { scheme: 'pls', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
]);

// ---------------------------------------------------------------- EXIF date (DateTimeOriginal)
function readExifDate(buf) {
  try {
    if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
    let off = 2;
    while (off + 4 < buf.length) {
      if (buf[off] !== 0xff) return null;
      const marker = buf[off + 1];
      const len = buf.readUInt16BE(off + 2);
      if (marker === 0xe1 && buf.toString('ascii', off + 4, off + 8) === 'Exif') {
        const tiff = off + 10;
        const le = buf.toString('ascii', tiff, tiff + 2) === 'II';
        const u16 = (o) => (le ? buf.readUInt16LE(o) : buf.readUInt16BE(o));
        const u32 = (o) => (le ? buf.readUInt32LE(o) : buf.readUInt32BE(o));
        const findTag = (ifdOff, tag) => {
          const n = u16(tiff + ifdOff);
          for (let i = 0; i < n; i++) {
            const e = tiff + ifdOff + 2 + i * 12;
            if (u16(e) === tag) return e;
          }
          return null;
        };
        const ifd0 = u32(tiff + 4);
        const exifPtr = findTag(ifd0, 0x8769);
        const readAscii = (e) => {
          const count = u32(e + 4);
          const valOff = count > 4 ? tiff + u32(e + 8) : e + 8;
          return buf.toString('ascii', valOff, valOff + count - 1);
        };
        let dt = null;
        if (exifPtr) {
          const e = findTag(u32(exifPtr + 8), 0x9003);
          if (e) dt = readAscii(e);
        }
        if (!dt) {
          const e = findTag(ifd0, 0x0132);
          if (e) dt = readAscii(e);
        }
        if (dt) {
          const m = dt.match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
          if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
        }
        return null;
      }
      if (marker === 0xda) return null;
      off += 2 + len;
    }
  } catch (_) { /* malformed EXIF */ }
  return null;
}

const dirCache = new Map();
async function takeoutDate(file) {
  // Google Takeout writes the date taken into a JSON file next to each photo
  const dir = path.dirname(file), base = path.basename(file);
  const candidates = [base + '.json', base + '.supplemental-metadata.json'];
  try {
    if (!dirCache.has(dir)) dirCache.set(dir, await fsp.readdir(dir));
    const names = dirCache.get(dir);
    names.forEach((n) => { if (n.endsWith('.json') && n.startsWith(base.slice(0, 40)) && !candidates.includes(n)) candidates.push(n); });
  } catch (_) { /* ignore */ }
  for (const c of candidates) {
    try {
      const j = JSON.parse(await fsp.readFile(path.join(dir, c), 'utf8'));
      const t = j.photoTakenTime && +j.photoTakenTime.timestamp;
      if (t) return t * 1000;
    } catch (_) { /* not there */ }
  }
  return null;
}

async function photoInfo(file) {
  const st = await fsp.stat(file);
  let taken = null;
  let source = 'file';
  const ext = path.extname(file).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg' || ext === '.jfif') {
    let fh;
    try {
      fh = await fsp.open(file, 'r');
      const buf = Buffer.alloc(Math.min(st.size, 256 * 1024));
      await fh.read(buf, 0, buf.length, 0);
      taken = readExifDate(buf);
      if (taken) source = 'camera';
    } catch (_) { /* ignore */ } finally { if (fh) await fh.close(); }
  }
  if (!taken) { taken = await takeoutDate(file); if (taken) source = 'google'; }
  return { path: file, name: path.basename(file), size: st.size, mtime: st.mtimeMs, taken: taken || st.mtimeMs, source };
}

/** Content fingerprint for duplicate checks: a hash of the file's first 64 KB plus its size. */
const crypto = require('crypto');
async function quickFp(file) {
  const fh = await fsp.open(file, 'r');
  try {
    const { size } = await fh.stat();
    const buf = Buffer.alloc(Math.min(size, 64 * 1024));
    await fh.read(buf, 0, buf.length, 0);
    return crypto.createHash('sha1').update(buf).digest('hex').slice(0, 20) + ':' + size;
  } finally { await fh.close(); }
}

async function scanFolder(dir, recursive, out = [], depth = 0) {
  let entries;
  try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name.startsWith('$')) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (recursive && depth < 12) await scanFolder(full, recursive, out, depth + 1);
    } else if (IMAGE_EXT.has(path.extname(e.name).toLowerCase())) {
      try { out.push(await photoInfo(full)); } catch (_) { /* unreadable */ }
    }
    if (out.length > 20000) break;
  }
  return out;
}

// ---------------------------------------------------------------- zip import
// Reads a photo zip (for example a Google Photos album "Download all") without loading the whole archive into memory.
const zlib = require('zlib');
const inflateRaw = (b) => new Promise((res, rej) => zlib.inflateRaw(b, (err, out) => (err ? rej(err) : res(out))));
async function readAt(fh, pos, len) { const b = Buffer.alloc(len); const { bytesRead } = await fh.read(b, 0, len, pos); return b.subarray(0, bytesRead); }
async function zipEntries(fh, size) {
  const tailLen = Math.min(size, 65557 + 20);
  const tail = await readAt(fh, size - tailLen, tailLen);
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tail.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('This file is not a zip archive, or it is damaged.');
  let count = tail.readUInt16LE(e + 10), cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16);
  if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) { // ZIP64
    const loc = e - 20;
    if (loc >= 0 && tail.readUInt32LE(loc) === 0x07064b50) {
      const e64 = await readAt(fh, Number(tail.readBigUInt64LE(loc + 8)), 56);
      if (e64.readUInt32LE(0) === 0x06064b50) { count = Number(e64.readBigUInt64LE(32)); cdSize = Number(e64.readBigUInt64LE(40)); cdOff = Number(e64.readBigUInt64LE(48)); }
    }
  }
  const cd = await readAt(fh, cdOff, cdSize);
  const out = [];
  let p = 0;
  for (let i = 0; i < count && p + 46 <= cd.length; i++) {
    if (cd.readUInt32LE(p) !== 0x02014b50) break;
    const flags = cd.readUInt16LE(p + 8), method = cd.readUInt16LE(p + 10);
    let comp = cd.readUInt32LE(p + 20), unc = cd.readUInt32LE(p + 24);
    const nl = cd.readUInt16LE(p + 28), xl = cd.readUInt16LE(p + 30), cl = cd.readUInt16LE(p + 32);
    let off = cd.readUInt32LE(p + 42);
    const name = cd.subarray(p + 46, p + 46 + nl).toString(flags & 0x800 ? 'utf8' : 'latin1');
    let x = p + 46 + nl;
    const xe = x + xl;
    while (x + 4 <= xe) {
      const id = cd.readUInt16LE(x), sz = cd.readUInt16LE(x + 2);
      if (id === 1) { let q = x + 4; if (unc === 0xffffffff) { unc = Number(cd.readBigUInt64LE(q)); q += 8; } if (comp === 0xffffffff) { comp = Number(cd.readBigUInt64LE(q)); q += 8; } if (off === 0xffffffff) { off = Number(cd.readBigUInt64LE(q)); } }
      x += 4 + sz;
    }
    out.push({ name, flags, method, comp, unc, off });
    p = xe + cl;
  }
  return out;
}
function safeRel(name) {
  const parts = name.replace(/\\/g, '/').split('/').filter((s) => s && s !== '.' && s !== '..').map((s) => s.replace(/[<>:"|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '') || '_');
  return parts.length ? path.join(...parts) : null;
}
async function importZip(zipPath, send) {
  const fh = await fsp.open(zipPath, 'r');
  try {
    const { size } = await fh.stat();
    const entries = (await zipEntries(fh, size)).filter((e) => !e.name.endsWith('/') && !(e.flags & 1)
      && (IMAGE_EXT.has(path.extname(e.name).toLowerCase()) || e.name.toLowerCase().endsWith('.json')));
    const images = entries.filter((e) => IMAGE_EXT.has(path.extname(e.name).toLowerCase()));
    if (!images.length) throw new Error('No photos were found in that zip.');
    const base = path.basename(zipPath, path.extname(zipPath)).replace(/[<>:"/\\|?*]/g, '_').trim() || 'Photos';
    // most album downloads wrap everything in one folder named like the zip; don't nest it twice
    const firsts = new Set(entries.map((e) => e.name.replace(/\\/g, '/').split('/')[0]));
    const strip = firsts.size === 1 && entries.every((e) => e.name.replace(/\\/g, '/').includes('/')) ? [...firsts][0].length + 1 : 0;
    const dest = path.join(app.getPath('pictures'), 'Photo Layout Studio imports', base);
    await fsp.mkdir(dest, { recursive: true });
    let done = 0, skipped = 0;
    for (const e of entries) {
      const rel = safeRel(e.name.replace(/\\/g, '/').slice(strip));
      if (!rel) continue;
      const target = path.join(dest, rel);
      if (!target.startsWith(dest + path.sep)) continue;
      try { const st = await fsp.stat(target); if (st.size === e.unc) { skipped++; done++; continue; } } catch (_) { /* new file */ }
      const lh = await readAt(fh, e.off, 30);
      if (lh.readUInt32LE(0) !== 0x04034b50) continue;
      const dataStart = e.off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28);
      const raw = await readAt(fh, dataStart, e.comp);
      let data;
      if (e.method === 0) data = raw;
      else if (e.method === 8) data = await inflateRaw(raw);
      else continue; // unsupported compression
      await fsp.mkdir(path.dirname(target), { recursive: true });
      await fsp.writeFile(target, data);
      done++;
      if (send && (done % 5 === 0 || done === entries.length)) send({ done, total: entries.length });
    }
    if (send) send({ done: entries.length, total: entries.length });
    return { dir: dest, photos: images.length, skipped };
  } finally { await fh.close(); }
}

// ---------------------------------------------------------------- imported art (stickers and backgrounds)
// Imported art lives in <userData>/library: stickers/, backgrounds/, thumbs/ and manifest.json.
const ART_EXT = new Set(['.png', '.webp', '.svg', '.jpg', '.jpeg']);
const libRoot = () => path.join(app.getPath('userData'), 'library');
const stagingRoot = () => path.join(libRoot(), 'staging');
async function extractZipTo(zipPath, dest, keep) {
  const fh = await fsp.open(zipPath, 'r');
  try {
    const { size } = await fh.stat();
    const entries = (await zipEntries(fh, size)).filter((e) => !e.name.endsWith('/') && !(e.flags & 1) && keep(e.name));
    for (const e of entries) {
      const rel = safeRel(e.name);
      if (!rel) continue;
      const target = path.join(dest, rel);
      if (!target.startsWith(dest + path.sep)) continue;
      const lh = await readAt(fh, e.off, 30);
      if (lh.readUInt32LE(0) !== 0x04034b50) continue;
      const raw = await readAt(fh, e.off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28), e.comp);
      const data = e.method === 0 ? raw : e.method === 8 ? await inflateRaw(raw) : null;
      if (!data) continue;
      await fsp.mkdir(path.dirname(target), { recursive: true });
      await fsp.writeFile(target, data);
    }
  } finally { await fh.close(); }
}
async function walkArt(dir, out = []) {
  let ents = [];
  try { ents = await fsp.readdir(dir, { withFileTypes: true }); } catch (_) { return out; }
  for (const d of ents) {
    if (d.name.startsWith('.') || d.name === '__MACOSX') continue;
    const full = path.join(dir, d.name);
    if (d.isDirectory()) await walkArt(full, out);
    else if (ART_EXT.has(path.extname(d.name).toLowerCase())) out.push(full);
  }
  return out;
}
const niceName = (file) => {
  const t = path.basename(file, path.extname(file)).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Untitled';
};
/** Read one folder (or an unpacked zip) as a pack: pack.json when present, folder names otherwise. */
async function scanArtRoot(root, out) {
  // a zip often wraps everything in one folder
  let base = root;
  try {
    const ents = (await fsp.readdir(root, { withFileTypes: true })).filter((d) => !d.name.startsWith('.') && d.name !== '__MACOSX');
    if (ents.length === 1 && ents[0].isDirectory()) base = path.join(root, ents[0].name);
  } catch (_) { /* unreadable */ }
  let pack = null;
  try { pack = JSON.parse(await fsp.readFile(path.join(base, 'pack.json'), 'utf8')); } catch (_) { pack = null; }
  if (pack && Array.isArray(pack.items)) {
    const pid = String(pack.id || pack.name || path.basename(base)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pack';
    out.packs.push({ id: pid, name: String(pack.name || pid), credit: pack.credit ? String(pack.credit) : '', count: pack.items.length });
    for (const it of pack.items) {
      const rel = it && it.file ? safeRel(String(it.file)) : null;
      const full = rel ? path.join(base, rel) : null;
      if (!full || !full.startsWith(base + path.sep) || !ART_EXT.has(path.extname(full).toLowerCase())) { out.errors.push(`Skipped ${it && it.file ? it.file : 'an item with no file'}: not a supported image.`); continue; }
      try { await fsp.access(full); } catch (_) { out.errors.push(`Missing file in pack: ${it.file}`); continue; }
      out.items.push({
        src: full, pack: pid, credit: pack.credit ? String(pack.credit) : '',
        id: it.id ? String(it.id) : null, stem: path.basename(full, path.extname(full)),
        type: it.type === 'background' ? 'background' : it.type === 'sticker' ? 'sticker' : null,
        name: it.name ? String(it.name) : niceName(full),
        category: it.category ? String(it.category) : null,
        tags: Array.isArray(it.tags) ? it.tags.map(String).slice(0, 30) : [],
        width: Number(it.width) > 0 ? Number(it.width) : null,
      });
    }
    return;
  }
  for (const full of await walkArt(base)) {
    const segs = path.relative(base, full).split(path.sep).slice(0, -1);
    let type = null, category = null;
    for (const sg of segs) {
      const l = sg.toLowerCase();
      if (l === 'stickers' || l === 'sticker') type = 'sticker';
      else if (l === 'backgrounds' || l === 'background') type = 'background';
      else category = sg;
    }
    out.items.push({ src: full, pack: null, credit: '', id: null, stem: path.basename(full, path.extname(full)), type, name: niceName(full), category, tags: [], width: null });
  }
}

// ---------------------------------------------------------------- protocol
const MIME = { '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

function registerProtocol() {
  protocol.handle('pls', async (req) => {
    const u = new URL(req.url);
    try {
      if (u.host === 'user') {
        const root = libRoot();
        const full = path.normalize(path.join(root, decodeURIComponent(u.pathname).replace(/^\/+/, '')));
        if (!full.startsWith(root + path.sep)) return new Response('forbidden', { status: 403 });
        const data = await fsp.readFile(full);
        return new Response(data, { headers: { 'content-type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
      }
      if (u.host === 'app') {
        const rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
        const full = path.normalize(path.join(APP_DIR, rel));
        if (!full.startsWith(APP_DIR)) return new Response('forbidden', { status: 403 });
        const data = await fsp.readFile(full);
        return new Response(data, { headers: { 'content-type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' } });
      }
      const p = u.searchParams.get('p');
      if (!p || !(IMAGE_EXT.has(path.extname(p).toLowerCase()) || (u.host === 'file' && path.extname(p).toLowerCase() === '.svg'))) return new Response('bad request', { status: 400 });
      if (u.host === 'file') {
        return net.fetch(pathToFileURL(p).toString());
      }
      if (u.host === 'thumb') {
        const s = Math.max(64, Math.min(1024, parseInt(u.searchParams.get('s') || '256', 10)));
        let img = null;
        if (process.platform === 'win32' || process.platform === 'darwin') {
          try { img = await nativeImage.createThumbnailFromPath(p, { width: s, height: s }); } catch (_) { img = null; }
        }
        if (!img || img.isEmpty()) {
          const full = nativeImage.createFromPath(p);
          if (full.isEmpty()) return net.fetch(pathToFileURL(p).toString());
          const sz = full.getSize();
          const k = s / Math.max(sz.width, sz.height);
          img = k < 1 ? full.resize({ width: Math.round(sz.width * k), height: Math.round(sz.height * k), quality: 'good' }) : full;
        }
        return new Response(img.toJPEG(82), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'max-age=3600' } });
      }
    } catch (err) {
      return new Response(String(err && err.message || err), { status: 404 });
    }
    return new Response('not found', { status: 404 });
  });
}

// ---------------------------------------------------------------- IPC
function registerIpc(win) {
  ipcMain.handle('pick-folder', async () => {
    if (process.env.PLS_TEST_PICK_FOLDER) return process.env.PLS_TEST_PICK_FOLDER; // automated tests only
    const r = await dialog.showOpenDialog(win, { title: 'Open photo folder', properties: ['openDirectory'] });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('scan-folder', async (_e, dir, recursive) => { dirCache.clear(); const r = await scanFolder(dir, !!recursive); dirCache.clear(); return r; });
  ipcMain.handle('pick-photos', async () => {
    const r = await dialog.showOpenDialog(win, {
      title: 'Add photos', properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Images', extensions: [...IMAGE_EXT].map((e) => e.slice(1)) }],
    });
    if (r.canceled) return [];
    const out = [];
    for (const f of r.filePaths) { try { out.push(await photoInfo(f)); } catch (_) { /* skip */ } }
    return out;
  });
  // ---- imported art
  ipcMain.handle('art-pick', async (_e, mode) => {
    if (process.env.PLS_TEST_PICK) return JSON.parse(process.env.PLS_TEST_PICK); // automated tests only
    const r = mode === 'folder'
      ? await dialog.showOpenDialog(win, { title: 'Choose a folder of art', properties: ['openDirectory', 'multiSelections'] })
      : await dialog.showOpenDialog(win, { title: 'Choose art to import', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Images and art packs', extensions: ['png', 'webp', 'svg', 'jpg', 'jpeg', 'zip'] }] });
    return r.canceled ? [] : r.filePaths;
  });
  ipcMain.handle('art-scan', async (_e, paths) => {
    const out = { packs: [], items: [], errors: [] };
    await fsp.rm(stagingRoot(), { recursive: true, force: true }).catch(() => {});
    let n = 0;
    for (const p of paths || []) {
      try {
        const st = await fsp.stat(p);
        const ext = path.extname(p).toLowerCase();
        if (st.isDirectory()) await scanArtRoot(p, out);
        else if (ext === '.zip') {
          const dest = path.join(stagingRoot(), `z${n++}`);
          await fsp.mkdir(dest, { recursive: true });
          await extractZipTo(p, dest, (nm) => ART_EXT.has(path.extname(nm).toLowerCase()) || /(^|\/)pack\.json$/i.test(nm));
          await scanArtRoot(dest, out);
        } else if (ART_EXT.has(ext)) out.items.push({ src: p, pack: null, credit: '', id: null, type: null, name: niceName(p), category: null, tags: [], width: null });
        else out.errors.push(`${path.basename(p)} is not a PNG, WebP, SVG, JPG or zip file.`);
      } catch (err) { out.errors.push(`${path.basename(p)}: ${err.message}`); }
    }
    return out;
  });
  ipcMain.handle('art-manifest-read', async () => {
    try { return JSON.parse(await fsp.readFile(path.join(libRoot(), 'manifest.json'), 'utf8')); } catch (_) { return { stickers: [], backgrounds: [] }; }
  });
  ipcMain.handle('art-manifest-write', async (_e, m) => {
    await fsp.mkdir(libRoot(), { recursive: true });
    const tmp = path.join(libRoot(), 'manifest.json.tmp');
    await fsp.writeFile(tmp, JSON.stringify(m, null, 1));
    await fsp.rename(tmp, path.join(libRoot(), 'manifest.json'));
    return true;
  });
  const libPath = (rel) => {
    const root = libRoot();
    const full = path.normalize(path.join(root, String(rel)));
    if (!full.startsWith(root + path.sep) || !/^(stickers|backgrounds|thumbs)[\\/]/.test(path.relative(root, full))) throw new Error('bad path');
    return full;
  };
  ipcMain.handle('art-save', async (_e, rel, bytes) => { const full = libPath(rel); await fsp.mkdir(path.dirname(full), { recursive: true }); await fsp.writeFile(full, Buffer.from(bytes)); return true; });
  ipcMain.handle('art-delete', async (_e, rels) => { for (const rel of rels || []) { try { await fsp.unlink(libPath(rel)); } catch (_) { /* already gone */ } } return true; });
  ipcMain.handle('art-done', async () => { await fsp.rm(stagingRoot(), { recursive: true, force: true }).catch(() => {}); return true; });

  ipcMain.handle('photo-fp', async (_e, files) => {
    const out = {};
    for (const f of files || []) { try { out[f] = await quickFp(f); } catch (_) { out[f] = null; } }
    return out;
  });
  ipcMain.handle('pick-zip', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Import a photo zip', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Zip archives', extensions: ['zip'] }] });
    return r.canceled ? [] : r.filePaths;
  });
  ipcMain.handle('import-zip', async (_e, zipPath) => {
    try { return await importZip(zipPath, (p) => { if (!win.isDestroyed()) win.webContents.send('zip-progress', p); }); }
    catch (err) { return { error: String(err && err.message || err) }; }
  });
  ipcMain.handle('photo-info', async (_e, files) => {
    const out = [];
    for (const f of files) { try { out.push(await photoInfo(f)); } catch (_) { /* skip */ } }
    return out;
  });
  ipcMain.handle('pick-image', async () => {
    const r = await dialog.showOpenDialog(win, {
      title: 'Choose background image', properties: ['openFile'],
      filters: [{ name: 'Images', extensions: [...IMAGE_EXT].map((e) => e.slice(1)) }],
    });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('save-project', async (_e, json, currentPath, saveAs, suggested) => {
    let target = currentPath;
    if (!target || saveAs) {
      const safe = String(suggested || 'My Layout').replace(/[<>:"/\\|?*]/g, '_').trim() || 'My Layout';
      const dir = currentPath ? path.dirname(currentPath) : app.getPath('documents');
      const r = await dialog.showSaveDialog(win, {
        title: saveAs && currentPath ? 'Save project as' : 'Save project',
        defaultPath: path.join(dir, saveAs && currentPath ? `${safe} copy.plsproj` : `${safe}.plsproj`),
        filters: [{ name: 'Photo Layout Studio project', extensions: ['plsproj'] }],
      });
      if (r.canceled) return null;
      target = r.filePath;
    }
    await fsp.writeFile(target, json, 'utf8');
    return target;
  });
  ipcMain.handle('open-project', async () => {
    const r = await dialog.showOpenDialog(win, {
      title: 'Open project', properties: ['openFile'],
      filters: [{ name: 'Photo Layout Studio project', extensions: ['plsproj', 'json'] }],
    });
    if (r.canceled) return null;
    return { path: r.filePaths[0], json: await fsp.readFile(r.filePaths[0], 'utf8') };
  });
  ipcMain.handle('pick-export-folder', async () => {
    if (process.env.PLS_TEST_EXPORT_DIR) return process.env.PLS_TEST_EXPORT_DIR; // automated tests only
    const r = await dialog.showOpenDialog(win, { title: 'Choose export folder', properties: ['openDirectory', 'createDirectory'] });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('write-file', async (_e, dir, name, data) => {
    const safe = name.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
    const full = path.join(dir, safe);
    await fsp.writeFile(full, Buffer.from(data));
    return full;
  });
  ipcMain.handle('save-dialog', async (_e, opts) => {
    if (process.env.PLS_TEST_SAVE) return process.env.PLS_TEST_SAVE; // automated tests only
    const r = await dialog.showSaveDialog(win, { title: opts.title, defaultPath: opts.defaultPath, filters: opts.filters });
    return r.canceled ? null : r.filePath;
  });
  ipcMain.handle('write-path', async (_e, full, data) => { await fsp.writeFile(full, Buffer.from(data)); return full; });
  ipcMain.handle('pick-text', async (_e, title, exts) => {
    const r = await dialog.showOpenDialog(win, { title, properties: ['openFile'], filters: [{ name: 'Files', extensions: exts }] });
    if (r.canceled) return null;
    return { path: r.filePaths[0], text: await fsp.readFile(r.filePaths[0], 'utf8') };
  });
  const setsFile = () => path.join(app.getPath('userData'), 'calendar-sets.json');
  ipcMain.handle('sets-read', async () => { try { return JSON.parse(await fsp.readFile(setsFile(), 'utf8')); } catch (_) { return []; } });
  ipcMain.handle('sets-write', async (_e, sets) => {
    const tmp = setsFile() + '.tmp';
    await fsp.writeFile(tmp, JSON.stringify(sets, null, 1), 'utf8');
    await fsp.rename(tmp, setsFile());
    return true;
  });
  ipcMain.handle('show-item', async (_e, p) => shell.showItemInFolder(p));
  ipcMain.handle('file-exists', async (_e, p) => { try { await fsp.access(p); return true; } catch (_) { return false; } });
  ipcMain.handle('open-path', async (_e, p) => shell.openPath(p));
  ipcMain.handle('app-version', () => app.getVersion());
  ipcMain.on('set-title', (_e, t) => win.setTitle(t));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1560, height: 960, minWidth: 1100, minHeight: 700,
    title: 'Photo Layout Studio', backgroundColor: '#f4f2ef', show: false,
    icon: path.join(APP_DIR, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(APP_DIR, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  Menu.setApplicationMenu(null);
  registerIpc(win);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type === 'keyDown' && input.key === 'F12') win.webContents.toggleDevTools();
  });
  win.loadURL('pls://app/index.html');
  return win;
}

app.whenReady().then(() => {
  registerProtocol();
  createWindow();
});
app.on('window-all-closed', () => app.quit());
