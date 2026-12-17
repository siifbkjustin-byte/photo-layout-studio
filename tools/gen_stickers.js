'use strict';
/* Procedural pen-and-wash stickers in the manner of a naturalist's sketchbook, written as SVG.
   Run: node tools/gen_stickers.js   -> build/stickers-svg/*.svg + src/assets/stickers/manifest.json
   Then paint them to WebP with tools/raster_stickers.py (inside the Electron test harness).
   Art lives in the modules required near the end of this file; tools/sketch.js holds the shared drawing engine. */
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'build', 'stickers-svg');
const ASSETS = path.join(__dirname, '..', 'src', 'assets', 'stickers');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ASSETS, { recursive: true });
const DEFS = [];

// ---------------------------------------------------------------- utilities
let seedState = 1;
function seed(s) { seedState = s >>> 0 || 1; }
function rnd() { // mulberry32
  seedState |= 0; seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const r = (a, b) => a + rnd() * (b - a);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const f = (n) => (Math.round(n * 100) / 100).toString();
const D2R = Math.PI / 180;

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  let rr = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(rr, g, b), mn = Math.min(rr, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === rr ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - rr) / d + 2 : (rr - g) / d + 4;
    h /= 6;
  }
  return [h, s, l];
}
function hslToHex(h, s, l) {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const t2 = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return '#' + [t2(h + 1 / 3), t2(h), t2(h - 1 / 3)].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
}
/** shift lightness (dl) and saturation (ds), with a little random jitter */
function shade(hex, dl = 0, ds = 0, jitter = 0.03) {
  const [h, s, l] = hexToHsl(hex);
  return hslToHex(h + r(-jitter, jitter) * 0.15, Math.max(0, Math.min(1, s + ds)), Math.max(0, Math.min(1, l + dl + r(-jitter, jitter))));
}
const darker = (hex, a = 0.16) => shade(hex, -a, 0.02, 0.005);

function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
}
function bezPts(p0, p1, p2, p3, n = 40) { const out = []; for (let i = 0; i <= n; i++) out.push(bez(p0, p1, p2, p3, i / n)); return out; }
/** filled tapered stroke along a polyline */
function taper(pts, w0, w1) {
  const L = [], R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const w = (w0 + (w1 - w0) * (i / (pts.length - 1))) / 2;
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  const all = L.concat(R.reverse());
  return 'M' + all.map((p) => f(p[0]) + ',' + f(p[1])).join(' L') + 'Z';
}
function polyPath(pts, close = true) { return 'M' + pts.map((p) => f(p[0]) + ',' + f(p[1])).join(' L') + (close ? 'Z' : ''); }
function at(pts, t) { const i = Math.min(pts.length - 1, Math.max(0, Math.round(t * (pts.length - 1)))); return pts[i]; }
function angleAt(pts, t) {
  const i = Math.min(pts.length - 2, Math.max(0, Math.round(t * (pts.length - 1))));
  return Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]) / D2R;
}

// ---------------------------------------------------------------- filters
/** watercolor wash: wobbly edge, pigment pooled at the rim (a tight line plus a wider soft band), and an optional faint bloom.
    No noise goes into the alpha channel, so there is no grain speckle. */
function washFilter(id, std, disp, freq, bloomFreq, sd, bloom) {
  return `<filter id="${id}" x="-25%" y="-25%" width="150%" height="150%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${sd}" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale="${disp}" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="A"/>
  <feGaussianBlur in="A" stdDeviation="${std}" result="Ab"/>
  <feGaussianBlur in="A" stdDeviation="${std * 3.2}" result="Aw"/>
  <feComposite in="A" in2="Ab" operator="arithmetic" k1="0" k2="1" k3="-1" k4="0" result="E"/>
  <feComposite in="A" in2="Aw" operator="arithmetic" k1="0" k2="1" k3="-1" k4="0" result="W"/>
  <feColorMatrix in="E" type="matrix" values="0 0 0 0 0.46  0 0 0 0 0.38  0 0 0 0 0.32  0 0 0 0.75 0" result="E2"/>
  <feColorMatrix in="W" type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.44  0 0 0 0 0.4  0 0 0 0.15 0" result="W2"/>
  <feBlend in="W2" in2="d" mode="multiply" result="m0"/>
  <feBlend in="E2" in2="m0" mode="multiply" result="m"/>${bloom ? `
  <feTurbulence type="fractalNoise" baseFrequency="${bloomFreq}" numOctaves="2" seed="${sd + 17}" result="n"/>
  <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 0.99  0 0 0 0 0.95  ${bloom} 0 0 0 ${-bloom * 0.44}" result="lite"/>
  <feComposite in="lite" in2="m" operator="atop" result="m2"/>
  <feComposite in="m2" in2="d" operator="in"/>` : `
  <feComposite in="m" in2="d" operator="in"/>`}
</filter>`;
}
const FILTERS = (() => {
  let s = '';
  for (let v = 0; v < 4; v++) {
    // wa*: washes with a faint bloom; wf*: flat washes for big shapes; wc*: the same looks under the ids the vintage set uses
    s += washFilter('waL' + v, 2.2, 2.6, 0.03, 0.016, 11 + v * 37, 0.4);
    s += washFilter('waM' + v, 1.15, 1.5, 0.06, 0.035, 23 + v * 41, 0.36);
    s += washFilter('waS' + v, 0.5, 0.7, 0.12, 0.09, 31 + v * 43, 0.3);
    s += washFilter('wfL' + v, 2.2, 2.6, 0.03, 0, 13 + v * 31, 0);
    s += washFilter('wfM' + v, 1.15, 1.5, 0.06, 0, 29 + v * 47, 0);
    s += washFilter('wcL' + v, 2.2, 2.4, 0.03, 0.016, 11 + v * 37, 0.3);
    s += washFilter('wcM' + v, 1.15, 1.3, 0.06, 0.035, 23 + v * 41, 0.3);
    s += washFilter('wcS' + v, 0.5, 0.6, 0.12, 0.09, 31 + v * 43, 0.25);
  }
  // blur filters use a fixed user-space region: a bounding-box region collapses on straight strokes and clips them
  for (const b of [1, 2, 4, 8]) s += `<filter id="bl${b}" filterUnits="userSpaceOnUse" x="-900" y="-900" width="1800" height="1800"><feGaussianBlur stdDeviation="${b === 1 ? 0.9 : b * 0.85}"/></filter>`;
  // aged paper tone: a little less saturation and a warm cast
  s += `<filter id="vint" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".86"/><feColorMatrix type="matrix" values="1.02 0 0 0 0.004  0 1 0 0 0.001  0 0 0.955 0 0  0 0 0 1 0"/></filter>`;
  return s;
})();

function svg(w, h, body) {
  const defs = DEFS.splice(0).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<defs>${FILTERS}${defs}</defs>
<g filter="url(#vint)">${body}</g>
</svg>`;
}

// ---------------------------------------------------------------- registry
// The first 119 ids shipped before the sketchbook redraw. Saved projects refer to stickers by id, so every one of them
// must still exist; their order here keeps the manifest stable. New ids are appended in the order they are added.
const ORIGINAL = ['spruce-branch', 'spruce-tree', 'juniper', 'pinecone', 'birch-trunks', 'birch-twig', 'maple-leaf', 'maple-leaves', 'oak-leaf', 'aspen-leaves', 'acorns', 'pumpkin', 'wheat', 'poinsettia', 'holly', 'snowflake-1', 'snowflake-2', 'snowflakes', 'ornament', 'gold-star', 'stars', 'heart', 'hearts', 'clover', 'four-leaf-clover', 'clover-scatter', 'bee', 'bees', 'butterfly', 'tulips', 'eggs', 'forget-me-nots', 'lavender', 'cattails', 'fireweed', 'daisies', 'sunflower', 'fern', 'mountains', 'laurel-wreath', 'evergreen-corner', 'vine-divider', 'ribbon-banner', 'washi-tape', 'stamp-frame', 'feather', 'juniper-plate', 'juniper-sprig-v', 'spruce-cones', 'pine-branch', 'fir-twig', 'cedar-frond', 'larch-gold', 'eucalyptus', 'olive-branch', 'mistletoe', 'holly-v', 'rowan', 'highbush-cranberry', 'lingonberry', 'blueberry', 'rose-hips', 'wild-rose', 'cloudberry', 'bunchberry', 'labrador-tea', 'lupine', 'fireweed-v', 'iris', 'forget-me-not-v', 'chamomile', 'yarrow', 'poppy', 'peony', 'anemone', 'lily-of-the-valley', 'snowdrops', 'crocus', 'daffodil', 'tulip-striped', 'pussy-willow', 'dandelion-clock', 'thistle', 'oats', 'ginkgo', 'birch-leaves', 'maple-v', 'maple-trio', 'oak-acorns', 'fern-v', 'fly-agaric', 'chanterelles', 'boletes', 'moth-emperor', 'moth-tiger', 'moth-luna', 'moth-sphinx', 'moth-slate', 'moth-cream', 'moth-silk', 'moth-banded', 'bfly-mourning-cloak', 'bfly-swallowtail', 'bfly-monarch', 'bfly-cabbage-white', 'bfly-fritillary', 'bfly-arctic-blue', 'honeybee-v', 'bumblebee-v', 'dragonfly', 'damselfly', 'ladybug', 'jewel-beetle', 'stag-beetle', 'scallop-shell', 'snail-shell', 'feather-barred', 'feather-jay', 'eggs-v'];
// Older pieces that a newer one replaces: they stay in the manifest (hidden from the picker) so existing projects still draw them.
const RETIRED = new Set(['bee', 'bees', 'butterfly', 'pinecone', 'juniper', 'eggs', 'forget-me-nots', 'fireweed', 'holly']);
const stickers = new Map();
const SRC = new Map();
function add(id, name, category, w, h, body, opts = {}) {
  if (stickers.has(id)) throw new Error('duplicate sticker id ' + id);
  SRC.set(id, { w, h, body, defs: DEFS.slice() });
  stickers.set(id, { id, name, category, w, h, hidden: RETIRED.has(id) || !!opts.hidden, svg: svg(w, h, body) });
}
/** the art of an existing sticker, scaled to fit a w x h box: retired ids borrow the drawing that replaced them */
function reuse(id, w, h, pad = 0.96) {
  const s = SRC.get(id);
  if (!s) throw new Error('reuse: no sticker ' + id);
  const k = Math.min(w / s.w, h / s.h) * pad;
  DEFS.push(...s.defs);
  return `<g transform="translate(${f((w - s.w * k) / 2)},${f((h - s.h * k) / 2)}) scale(${f(k)})">${s.body}</g>`;
}

// ---------------------------------------------------------------- art
const A = { seed, r, rnd, pick, f, shade, darker, hexToHsl, hslToHex, add, reuse, D2R, bezPts, at, angleAt, taper, polyPath, DEFS, RETIRED };
A.S = require('./sketch.js')(A);
require('./sketch_parts.js')(A);
// MODS=stickers_birds,stickers_flora limits a run to some modules while drawing (the shipped manifest is then left alone)
const ONLY_MOD = process.env.MODS ? process.env.MODS.split(',') : null;
for (const m of ['stickers_core', 'stickers_vintage', 'stickers_birds', 'stickers_flora', 'stickers_flora2', 'stickers_fauna', 'stickers_retired']) {
  if (ONLY_MOD && !ONLY_MOD.includes(m)) continue;
  if (fs.existsSync(path.join(__dirname, m + '.js'))) require('./' + m + '.js')(A);
}

// ---------------------------------------------------------------- write files
const missing = ORIGINAL.filter((id) => !stickers.has(id));
if (missing.length && !ONLY_MOD) throw new Error('original sticker ids missing: ' + missing.join(', '));
const ordered = ORIGINAL.filter((id) => stickers.has(id)).map((id) => stickers.get(id)).concat([...stickers.values()].filter((s) => !ORIGINAL.includes(s.id)));
const manifest = ordered.map(({ id, name, category, w, h, hidden }) => ({ id, name, category, file: `${id}.webp`, thumb: `thumbs/${id}.webp`, w, h, ...(hidden ? { hidden: true } : {}) }));
for (const f2 of fs.readdirSync(OUT)) fs.unlinkSync(path.join(OUT, f2));
for (const st of ordered) fs.writeFileSync(path.join(OUT, `${st.id}.svg`), st.svg);
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
if (!ONLY_MOD) fs.writeFileSync(path.join(ASSETS, 'manifest.json'), JSON.stringify(manifest, null, 1));
const cats = {};
manifest.forEach((m) => { if (!m.hidden) cats[m.category] = (cats[m.category] || 0) + 1; });
console.log(`wrote ${ordered.length} stickers (${manifest.filter((m) => m.hidden).length} hidden)`, JSON.stringify(cats));
