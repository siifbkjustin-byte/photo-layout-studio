'use strict';
/* Sketchbook engine: pen-and-wash primitives shared by every sticker module.
   Ink is drawn as tapered, slightly wobbly filled strokes whose weight follows the light (heavier on the shadow side).
   Washes are loose, slightly off-register fills that pool at their rims (see the wa* filters in gen_stickers.js). */
module.exports = function (A) {
  const { r, pick, f, shade, darker, D2R } = A;
  const def = (s) => A.DEFS.push(s);
  const INK = '#33271f', SEPIA = '#5d4838';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const lighter = (hex, a = 0.1) => shade(hex, a, -0.03, 0.004);
  const P = (p) => f(p[0]) + ',' + f(p[1]);
  let N = 0;
  const uid = (p) => p + (N++).toString(36);

  // ------------------------------------------------------------ light and frames
  // LV is the direction toward the shadow side, in the coordinates of the frame being drawn (light from upper left)
  let LV = [0.56, 0.83];
  function frame(x, y, deg, fn, o = {}) {
    const prev = LV, a = -deg * D2R;
    let lx = prev[0] * Math.cos(a) - prev[1] * Math.sin(a), ly = prev[0] * Math.sin(a) + prev[1] * Math.cos(a);
    if (o.flipX) lx = -lx;
    if (o.flipY) ly = -ly;
    LV = [lx, ly];
    const body = fn();
    LV = prev;
    const sc = o.scale || 1;
    return `<g transform="translate(${f(x)},${f(y)}) rotate(${f(deg)})${o.flipX || o.flipY || sc !== 1 ? ` scale(${f((o.flipX ? -1 : 1) * sc)},${f((o.flipY ? -1 : 1) * sc)})` : ''}">${body}</g>`;
  }
  const light = () => LV;

  // ------------------------------------------------------------ geometry
  const hsh = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const vn = (x) => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return (hsh(i) * (1 - u) + hsh(i + 1) * u) * 2 - 1; };
  function smooth(pts, closed = true) {
    const n = pts.length;
    if (n < 3) return 'M' + pts.map(P).join(' L') + (closed && n > 2 ? 'Z' : '');
    const Q = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    let d = 'M' + P(pts[0]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${P(p2)}`;
    }
    return d + (closed ? 'Z' : '');
  }
  const poly = (pts, closed = true) => 'M' + pts.map(P).join('L') + (closed ? 'Z' : '');
  function sampleCR(pts, closed = true, per = 8) {
    const n = pts.length, out = [];
    if (n < 3) return densify(pts, 3);
    const Q = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
      for (let k = 0; k < per; k++) {
        const t = k / per, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
      }
    }
    if (!closed) out.push(pts[n - 1]);
    return out;
  }
  function densify(pts, step = 3) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function bez(p0, p1, p2, p3, n = 30) {
    const out = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); }
    return out;
  }
  /** a gently curved path from a toward angle deg, length L, bending by bend degrees along the way */
  function arcPts(a, deg, L, bend = 0, n = 16) {
    const out = [a.slice()];
    let x = a[0], y = a[1];
    for (let i = 1; i <= n; i++) { const an = (deg + bend * (i / n)) * D2R; x += Math.cos(an) * L / n; y += Math.sin(an) * L / n; out.push([x, y]); }
    return out;
  }
  const ptAt = (pts, t) => { const x = clamp(t, 0, 1) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), k = x - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  const angAt = (pts, t) => { const i = clamp(Math.round(t * (pts.length - 1)), 0, pts.length - 2), j = Math.max(0, i - 1), k = Math.min(pts.length - 1, i + 2); return Math.atan2(pts[k][1] - pts[j][1], pts[k][0] - pts[j][0]) / D2R; };
  const rotP = (p, deg) => { const a = deg * D2R; return [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)]; };
  const polar = (c, deg, d) => [c[0] + Math.cos(deg * D2R) * d, c[1] + Math.sin(deg * D2R) * d];
  function inside(pg, x, y) {
    let c = false;
    for (let i = 0, j = pg.length - 1; i < pg.length; j = i++) { const a = pg[i], b = pg[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; }
    return c;
  }
  function bbox(pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }); return [x0, y0, x1, y1]; }
  function centroid(pts) { let x = 0, y = 0; pts.forEach((p) => { x += p[0]; y += p[1]; }); return [x / pts.length, y / pts.length]; }
  /** outline from control points [x,y,sharp?]: smooth runs joined at the sharp points. Returns a dense polygon. */
  function shapePts(ctrl, per = 6) {
    const n = ctrl.length;
    let start = ctrl.findIndex((p) => p[2]);
    if (start < 0) return sampleCR(ctrl.map((p) => [p[0], p[1]]), true, per);
    const out = [];
    let run = [ctrl[start]];
    for (let k = 1; k <= n; k++) {
      const p = ctrl[(start + k) % n];
      run.push(p);
      if (p[2]) { const s = sampleCR(run.map((q) => [q[0], q[1]]), false, per); s.pop(); out.push(...s); run = [p]; }
    }
    return out;
  }
  /** push a dense outline in and out along its normal (teeth, crenations, ragged petal edges) */
  function serrate(pts, n, depth, o = {}) {
    const m = pts.length, a0 = o.from == null ? 0 : o.from, a1 = o.to == null ? 1 : o.to;
    let area = 0;
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % m]; area += a[0] * b[1] - b[0] * a[1]; }
    const og = area > 0 ? -1 : 1, ph = r(0, 1), fwd = o.fwd == null ? 0.78 : o.fwd;
    return pts.map((p, i) => {
      const t = i / m;
      if (t < a0 || t > a1) return p;
      const a = pts[(i - 1 + m) % m], b = pts[(i + 1) % m], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      const s = (((t - a0) / (a1 - a0)) * n + ph) % 1;
      const tooth = o.round ? Math.pow(Math.abs(Math.sin(s * Math.PI)), 0.7) : (s < fwd ? s / fwd : (1 - s) / (1 - fwd));
      const fade = Math.min(1, (t - a0) / 0.04, (a1 - t) / 0.04);
      const k = depth * (tooth - 0.5) * (0.75 + 0.5 * hsh(Math.floor(((t - a0) / (a1 - a0)) * n + ph) * 7.3)) * Math.max(0, fade);
      return [p[0] + (-dy / l) * og * k, p[1] + (dx / l) * og * k];
    });
  }

  /** dense polygon from path data that uses absolute M, L, C, Q and Z */
  function flatten(d, per = 8) {
    const tk = d.match(/[MLCQZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [], out = [];
    let i = 0, cmd = 'M', cur = [0, 0];
    const num = () => parseFloat(tk[i++]);
    while (i < tk.length) {
      if (/[MLCQZ]/i.test(tk[i])) { cmd = tk[i++].toUpperCase(); if (cmd === 'Z') continue; }
      if (cmd === 'M' || cmd === 'L') { cur = [num(), num()]; out.push(cur); if (cmd === 'M') cmd = 'L'; }
      else if (cmd === 'C') { const a = [num(), num()], b = [num(), num()], c = [num(), num()]; const pts = bez(cur, a, b, c, per); pts.shift(); out.push(...pts); cur = c; }
      else if (cmd === 'Q') { const a = [num(), num()], c = [num(), num()]; for (let k = 1; k <= per; k++) { const t = k / per, u = 1 - t; out.push([u * u * cur[0] + 2 * u * t * a[0] + t * t * c[0], u * u * cur[1] + 2 * u * t * a[1] + t * t * c[1]]); } cur = c; }
      else i++;
    }
    if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.01) out.pop();
    return out;
  }
  /** weighted pen outline for a shape given as path data */
  const inkD = (d, o = {}) => contour(flatten(d), { raw: true, w: 0.9, ...o });

  // ------------------------------------------------------------ paint: gradients, washes
  function stopList(stops) { return stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join(''); }
  function grad(stops, x1, y1, x2, y2) { const id = uid('sg'); def(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${stopList(stops)}</linearGradient>`); return `url(#${id})`; }
  function radial(stops, cx, cy, rr, fx, fy) { const id = uid('sr'); def(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}"${fx == null ? '' : ` fx="${f(fx)}" fy="${f(fy)}"`}>${stopList(stops)}</radialGradient>`); return `url(#${id})`; }
  function clipD(d) { const id = uid('sc'); def(`<clipPath id="${id}"><path d="${d}"/></clipPath>`); return `url(#${id})`; }
  const wfid = (size, flat) => { const k = size < 6 ? 'S' : size < 22 ? 'M' : 'L'; return `url(#${flat && k !== 'S' ? 'wf' : 'wa'}${k}${Math.floor(r(0, 4))})`; };
  /** one watercolor wash: d = path data, fill = color or gradient. size picks the filter scale; it sits slightly off-register. */
  function wash(d, fill, o = {}) {
    const size = o.size == null ? 20 : o.size;
    const off = o.off == null ? clamp(size * 0.035, 0.2, 1.7) : o.off;
    return `<path d="${d}" fill="${fill}"${o.a == null ? '' : ` fill-opacity="${f(o.a)}"`}${o.eo ? ' fill-rule="evenodd"' : ''}${off ? ` transform="translate(${f(r(-off, off))},${f(r(-off, off))})"` : ''} filter="${wfid(size, o.flat)}"/>`;
  }
  /** soft wet-in-wet patch of color kept inside clip (a path d) */
  function glaze(d, fill, clip, o = {}) {
    const b = o.blur == null ? 3 : o.blur, k = b <= 1.5 ? 1 : b <= 3 ? 2 : b <= 6 ? 4 : 8;
    const p = `<path d="${d}" fill="${fill}"${o.a == null ? '' : ` fill-opacity="${f(o.a)}"`} filter="url(#bl${k})"/>`;
    return clip ? `<g clip-path="${clipD(clip)}">${p}</g>` : p;
  }
  /** opaque paper under a subject so pale plumage and petals do not go transparent on a photo */
  const paper = (d, o = {}) => `<path d="${d}" fill="${o.color || '#f7f2e7'}" fill-opacity="${o.a == null ? 0.94 : o.a}"/>`;

  // ------------------------------------------------------------ ink
  /** tapered pen stroke along pts (control points unless o.raw) */
  function ink(pts, o = {}) {
    const q = o.raw ? pts : pts.length > 2 ? sampleCR(pts, false, o.per || 6) : densify(pts, 2.5);
    const n = q.length;
    if (n < 2) return '';
    const s = [0];
    for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const tot = s[n - 1] || 1;
    const w = o.w == null ? 0.9 : o.w, t0 = o.t0 == null ? 0.22 : o.t0, t1 = o.t1 == null ? 0.3 : o.t1, mn = o.min == null ? 0.2 : o.min;
    const wob = o.wob == null ? Math.min(0.45, w * 0.35) : o.wob, pr = o.press == null ? 0.35 : o.press;
    const p1 = r(0, 99), p2 = r(0, 99);
    const L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const t = s[i] / tot;
      let k = 1;
      if (t < t0) k = mn + (1 - mn) * Math.sqrt(t / t0);
      else if (t > 1 - t1) k = mn + (1 - mn) * Math.sqrt((1 - t) / t1);
      k *= 1 - pr * 0.5 + pr * 0.5 * (vn(s[i] * 0.07 + p1) + 1);
      if (o.heavy) k *= o.heavy(nx, ny, t);
      const d = wob * vn(s[i] * 0.1 + p2), hw = Math.max(0.06, (w * k) / 2);
      const cx = q[i][0] + nx * d, cy = q[i][1] + ny * d;
      L.push([cx + nx * hw, cy + ny * hw]);
      R.push([cx - nx * hw, cy - ny * hw]);
    }
    return `<path d="M${L.map(P).join('L')}L${R.reverse().map(P).join('L')}Z" fill="${o.color || INK}" fill-opacity="${f(o.a == null ? 0.9 : o.a)}"/>`;
  }
  /** pen outline of a closed shape: a few overlapping strokes, heavier toward the shadow, lighter and broken in the light */
  function contour(pts, o = {}) {
    const q = o.raw ? pts : sampleCR(pts, true, o.per || 6);
    const n = q.length;
    if (n < 4) return '';
    let area = 0, per = 0;
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const og = area > 0 ? -1 : 1, lv = LV;
    const k = o.strokes || clamp(Math.round(per / 70), 2, 6);
    const w = o.w == null ? 0.95 : o.w, lit = o.lit == null ? 0.42 : o.lit, sh = o.shadow == null ? 1 : o.shadow;
    const heavy = (nx, ny) => { const d = og * (nx * lv[0] + ny * lv[1]); return d > 0 ? lit + 0.3 + sh * 0.75 * d : Math.max(lit, lit + 0.3 + 0.3 * d); };
    const start = Math.floor(r(0, n));
    let s = '';
    const cuts = [];
    for (let j = 0; j <= k; j++) cuts.push(Math.round(start + (j * n) / k + (j > 0 && j < k ? r(-0.12, 0.12) * (n / k) : 0)));
    for (let j = 0; j < k; j++) {
      const ov = Math.round(r(o.gap == null ? -0.012 : -o.gap, 0.022) * n);
      const sub = [];
      for (let i = cuts[j]; i <= cuts[j + 1] + ov; i++) sub.push(q[((i % n) + n) % n]);
      if (sub.length < 3) continue;
      s += ink(sub, { raw: true, w, heavy, t0: o.t0 == null ? 0.1 : o.t0, t1: o.t1 == null ? 0.16 : o.t1, min: 0.25, color: o.color, a: o.a, wob: o.wob, press: o.press });
    }
    return s;
  }
  /** a fine even line: veins, barbs, hatch */
  function hair(pts, o = {}) {
    return `<path d="${pts.length > 2 ? smooth(pts, false) : poly(pts, false)}" fill="none" stroke="${o.color || INK}" stroke-width="${f(o.w == null ? 0.4 : o.w)}" stroke-opacity="${f(o.a == null ? 0.55 : o.a)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  /** many short straight or slightly bowed lines in one path */
  function hairs(segs, o = {}) {
    let d = '';
    for (const [a, b, bow] of segs) { if (bow) { const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bow, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bow; d += `M${P(a)}Q${f(mx)},${f(my)} ${P(b)}`; } else d += `M${P(a)}L${P(b)}`; }
    return d ? `<path d="${d}" fill="none" stroke="${o.color || INK}" stroke-width="${f(o.w == null ? 0.4 : o.w)}" stroke-opacity="${f(o.a == null ? 0.5 : o.a)}" stroke-linecap="round"/>` : '';
  }
  /** parallel pen hatching over the shadow part of a dense polygon */
  function hatch(pg, o = {}) {
    const ang = (o.ang == null ? -52 : o.ang) * D2R, u = [Math.cos(ang), Math.sin(ang)];
    let v = [-u[1], u[0]];
    if (v[0] * LV[0] + v[1] * LV[1] < 0) v = [-v[0], -v[1]];
    let v0 = 1e9, v1 = -1e9;
    pg.forEach((p) => { const c = p[0] * v[0] + p[1] * v[1]; v0 = Math.min(v0, c); v1 = Math.max(v1, c); });
    const frac = o.frac == null ? 0.4 : o.frac, gap = o.gap || 2.2, cs = v1 - (v1 - v0) * frac, inset = o.inset == null ? 0.6 : o.inset;
    const segs = [], n = pg.length;
    for (let c = cs + r(0, gap); c < v1; c += gap * r(0.7, 1.3)) {
      const xs = [];
      for (let i = 0; i < n; i++) {
        const a = pg[i], b = pg[(i + 1) % n], da = a[0] * v[0] + a[1] * v[1] - c, db = b[0] * v[0] + b[1] * v[1] - c;
        if ((da < 0) !== (db < 0)) { const t = da / (da - db); xs.push(lerp(a[0], b[0], t) * u[0] + lerp(a[1], b[1], t) * u[1]); }
      }
      xs.sort((a, b) => a - b);
      const depth = (c - cs) / Math.max(1e-6, v1 - cs);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = xs[k] + inset, b = xs[k + 1] - inset, len = b - a;
        if (len < 1.2) continue;
        const keep = clamp((o.len == null ? 0.4 : o.len) + depth * 0.7, 0.2, 1) * r(0.7, 1);
        const mid = (a + b) / 2 + r(-0.15, 0.15) * len * (1 - keep), half = (len * keep) / 2;
        const a2 = Math.max(a, mid - half), b2 = Math.min(b, mid + half);
        segs.push([[u[0] * a2 + v[0] * c, u[1] * a2 + v[1] * c], [u[0] * b2 + v[0] * c, u[1] * b2 + v[1] * c], r(-0.04, 0.04)]);
      }
    }
    return hairs(segs, { w: o.w == null ? 0.36 : o.w, a: o.a == null ? 0.42 : o.a, color: o.color });
  }
  /** pen stipple inside a dense polygon, thicker toward the shadow */
  function stipple(pg, n, o = {}) {
    const [x0, y0, x1, y1] = bbox(pg), c = [(x0 + x1) / 2, (y0 + y1) / 2], R = Math.hypot(x1 - x0, y1 - y0) / 2 || 1;
    let d = '', made = 0, tries = 0;
    const bias = o.bias == null ? 0.8 : o.bias;
    while (made < n && tries++ < n * 30) {
      const x = r(x0, x1), y = r(y0, y1);
      if (!inside(pg, x, y)) continue;
      const sh = ((x - c[0]) * LV[0] + (y - c[1]) * LV[1]) / R;
      if (r(0, 1) > 1 - bias + bias * (sh + 0.6)) continue;
      d += `M${f(x)},${f(y)}h.01`;
      made++;
    }
    return `<path d="${d}" fill="none" stroke="${o.color || INK}" stroke-width="${f(o.w == null ? 0.7 : o.w)}" stroke-opacity="${f(o.a == null ? 0.5 : o.a)}" stroke-linecap="round"/>`;
  }
  /** loose dots from a list of points */
  function dots(pts, o = {}) {
    return `<path d="${pts.map((p) => `M${P(p)}h.01`).join('')}" fill="none" stroke="${o.color || INK}" stroke-width="${f(o.w == null ? 0.8 : o.w)}" stroke-opacity="${f(o.a == null ? 0.6 : o.a)}" stroke-linecap="round"/>`;
  }
  /** wash plus pen outline for a closed control-point shape */
  function form(pts, fill, o = {}) {
    const q = o.raw ? pts : sampleCR(pts, true, o.per || 6);
    const d = poly(q), bb = bbox(q), size = o.size || Math.min(bb[2] - bb[0], bb[3] - bb[1]) * 0.5;
    let s = '';
    if (o.paper) s += paper(d, o.paper === true ? {} : { color: o.paper });
    if (fill) s += wash(d, fill, { size, a: o.a, off: o.off, flat: o.flat });
    if (o.over) s += o.over(q, d);
    if (o.hatch) s += hatch(q, o.hatch === true ? {} : o.hatch);
    if (o.ink !== false) s += contour(q, { raw: true, w: o.w, color: o.ic, a: o.ia, lit: o.lit, gap: o.gap, strokes: o.strokes });
    return s;
  }

  // ------------------------------------------------------------ leaves
  const PROF = { lance: [0.75, 1.2], ovate: [0.5, 1.25], elliptic: [1, 1], obovate: [1.35, 0.6], linear: [0.2, 0.62], round: [0.6, 0.55], narrow: [0.8, 1.35], spoon: [1.8, 0.5], heart: [0.42, 0.95], willow: [0.9, 1.7] };
  function leafPts(L, W, o = {}) {
    const [a, b] = PROF[o.kind || 'lance'];
    const tm = a / (a + b), mx = Math.pow(tm, a) * Math.pow(1 - tm, b);
    const teeth = o.teeth || 0;
    const n = teeth ? Math.max(32, teeth * 7) : o.N || 28;
    const up = [], lo = [], mid = [];
    const fwd = 0.78, saw = (s) => (s < fwd ? s / fwd : (1 - s) / (1 - fwd));
    const ph = r(0, 9), ph2 = r(0, 9), wig = o.wig == null ? 0.05 : o.wig;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const w = (W * Math.pow(t, a) * Math.pow(1 - t, b)) / mx;
      let wu = w * (1 + wig * vn(t * 3.1 + ph)), wl = w * (1 + wig * vn(t * 3.1 + ph2));
      if (teeth && t > 0.08 && t < 0.97) {
        const k = o.tooth || 0.1;
        const j1 = 0.7 + 0.6 * hsh(Math.floor(t * teeth) + ph * 13), j2 = 0.7 + 0.6 * hsh(Math.floor(t * teeth + 0.5) + ph2 * 17);
        wu *= 1 - k / 2 + k * j1 * saw((t * teeth) % 1);
        wl *= 1 - k / 2 + k * j2 * saw((t * teeth + 0.5) % 1);
      }
      const ym = (o.bend || 0) * L * t * t;
      mid.push([t * L, ym]);
      up.push([t * L, ym - wu * (1 + (o.asym || 0))]);
      lo.push([t * L, ym + wl * (1 - (o.asym || 0))]);
    }
    return { outline: up.concat(lo.slice(1, -1).reverse()), up, lo, mid, n };
  }
  /** sketchbook leaf pointing along +x: loose two-tone wash, weighted pen outline, midrib and curved side veins.
      Options match the older vleaf: kind, teeth, tooth, bend, asym, flip, petiole, under, halfA, tipColor, baseColor, veins, veinFwd, rib, ink, inkA */
  function leaf(x, y, deg, L, W, color, o = {}) {
    return frame(x, y, deg, () => {
      const lp = leafPts(L, W, o);
      const dense = o.teeth ? lp.outline : sampleCR(lp.outline, true, 3);
      const c = shade(color, 0, 0, 0.04);
      const full = poly(dense);
      const half = (o.teeth ? poly : smooth)(lp.lo.concat(lp.mid.slice(1, -1).reverse()));
      const ia = o.inkA == null ? 0.8 : Math.min(0.9, o.inkA * 1.6);
      const iw = clamp(W * 0.075, 0.42, 1.05) * (o.inkScale || 1);
      let s = '';
      if (o.petiole) s += ink([[-o.petiole, r(-1, 1) * o.petiole * 0.08], [-o.petiole * 0.4, 0], [Math.min(4, L * 0.1), 0]], { w: Math.max(0.8, W * 0.09), color: o.petioleColor || SEPIA, t0: 0.05, t1: 0.3, min: 0.5 });
      s += wash(full, c, { size: W, a: o.a == null ? 0.88 : o.a });
      if (o.halfA !== 0) s += `<path d="${half}" fill="${o.under || darker(c, 0.09)}" fill-opacity="${o.halfA == null ? 0.5 : o.halfA}" filter="url(#bl1)" clip-path="${clipD(full)}"/>`;
      if (o.tipColor) s += `<path d="${full}" fill="${grad([[0, o.tipColor, 0], [0.45, o.tipColor, 0.1], [1, o.tipColor, 0.85]], 0, 0, L, 0)}"/>`;
      if (o.baseColor) s += `<path d="${full}" fill="${grad([[0, o.baseColor, 0.85], [0.6, o.baseColor, 0]], 0, 0, L, 0)}"/>`;
      if (o.edgeColor) s += `<path d="${full}" fill="none" stroke="${o.edgeColor}" stroke-width="${f(W * 0.5)}" stroke-opacity=".5" filter="url(#bl2)" clip-path="${clipD(full)}"/>`;
      if (o.over) s += o.over(lp, full);
      if (o.ink === false) return s;
      s += contour(dense, { raw: true, w: iw, a: ia, strokes: L > 60 ? 4 : L > 22 ? 3 : 2, color: o.ic });
      if (o.rib !== false) s += ink(lp.mid.slice(0, Math.round(lp.n * 0.95)), { w: iw * 1.05, a: ia * 0.9, t0: 0.02, t1: 0.7, min: 0.2, color: o.ic, per: 2 });
      const nv = o.veins == null ? clamp(Math.round(L / (W * 0.8)), 3, 9) : o.veins;
      const fw = o.veinFwd == null ? 0.16 : o.veinFwd;
      const segs = [];
      for (let i = 0; i < nv; i++) {
        for (const side of [0, 1]) {
          const t = 0.1 + (i + 0.5 + (side ? 0.22 : 0) + r(-0.12, 0.12)) * (0.74 / nv);
          const j = Math.round(t * lp.n), m = lp.mid[j], edge = side ? lp.lo : lp.up;
          const e = edge[Math.min(lp.n, j + Math.round(lp.n * fw))], k = r(0.7, 0.9);
          segs.push([m, [m[0] + (e[0] - m[0]) * k, m[1] + (e[1] - m[1]) * k], (side ? -1 : 1) * 0.14]);
        }
      }
      return s + hairs(segs, { w: iw * 0.5, a: ia * 0.6, color: o.ic });
    }, { flipY: o.flip });
  }
  /** leaf from a hand-shaped half outline (control points [x,y,sharp] with the base at 0,0 and the tip at 0,-1; right half, base to tip).
      veins: polylines in the same units for the right half; they are mirrored. */
  function lobedLeaf(x, y, deg, R, spec, color, o = {}) {
    return frame(x, y, deg, () => {
      const j = o.jit == null ? 0.022 : o.jit;
      const jp = (p, sx) => [(p[0] * sx + (p[0] ? r(-j, j) : 0)) * R * (sx < 0 ? (o.narrowLeft || 1) : 1), (p[1] + (p[0] ? r(-j, j) : 0)) * R, p[2]];
      const right = spec.half.map((p) => jp(p, 1)), left = spec.half.slice(1, -1).reverse().map((p) => jp(p, -1));
      let dense = shapePts(right.concat(left), 6);
      if (o.teeth) dense = serrate(dense, o.teeth, R * (o.tooth || 0.03), { from: 0.03, to: 0.97, round: o.roundTeeth });
      const full = poly(dense), c = shade(color, 0, 0, 0.03);
      const iw = clamp(R * 0.012, 0.5, 1.1) * (o.inkScale || 1);
      let s = '';
      if (o.petiole) s += ink([[r(-2, 2), o.petiole], [r(-2, 2), o.petiole * 0.5], [0, -R * 0.02]], { w: Math.max(1, R * 0.028), color: o.petioleColor || '#7a5440', t0: 0.05, t1: 0.3, min: 0.55 });
      s += wash(full, c, { size: R * 0.45, a: 0.9, flat: R > 90 });
      const cp = clipD(full);
      const halfPts = dense.slice(0, Math.round(dense.length / 2)).concat([[0, 0]]);
      s += `<path d="${poly(halfPts)}" fill="${darker(c, 0.08)}" fill-opacity=".42" filter="url(#bl2)" clip-path="${cp}"/>`;
      if (o.edgeColor) s += `<path d="${full}" fill="none" stroke="${o.edgeColor}" stroke-width="${f(R * 0.2)}" stroke-opacity="${o.edgeA || 0.55}" filter="url(#bl4)" clip-path="${cp}"/>`;
      if (o.gloss) s += `<path d="M${f(R * 0.07)},${f(-R * 0.2)}Q${f(R * 0.15)},${f(-R * 0.5)} ${f(R * 0.06)},${f(-R * 0.8)}" fill="none" stroke="#dfe8d8" stroke-width="${f(R * 0.035)}" stroke-opacity=".28" stroke-linecap="round" filter="url(#bl1)" clip-path="${cp}"/>`;
      if (o.blotch) for (let i = 0; i < o.blotch.n; i++) { const a = r(0, 360), d = r(0.15, 0.8) * R * 0.6; s += `<circle cx="${f(Math.cos(a * D2R) * d)}" cy="${f(-R * 0.5 + Math.sin(a * D2R) * d)}" r="${f(r(0.05, 0.16) * R)}" fill="${o.blotch.color}" fill-opacity="${f(r(0.25, 0.5))}" filter="url(#bl4)" clip-path="${cp}"/>`; }
      s += contour(dense, { raw: true, w: iw, strokes: clamp(Math.round(R / 22), 4, 9), a: 0.82 });
      const segs = [];
      for (const sx of [1, -1]) {
        for (const v of spec.veins || []) {
          const pts = v.pts.map((p) => [p[0] * sx * R, p[1] * R]);
          if (sx < 0 && v.mid) continue;
          s += ink(pts, { w: iw * (v.w || 0.9), t0: 0.02, t1: 0.75, min: 0.18, a: 0.75 });
          const dn = sampleCR(pts, false, 8), nb = v.branches == null ? 4 : v.branches;
          for (let k = 1; k <= nb; k++) {
            const t = k / (nb + 1.4), p = ptAt(dn, t), a = angAt(dn, t);
            for (const sd of v.mid ? [-1, 1] : [-1, 1]) { const len = R * (v.bl || 0.11) * (1 - t * 0.5) * r(0.8, 1.2), b = a + sd * r(38, 52); segs.push([p, polar(p, b, len), sd * -0.12]); }
          }
        }
      }
      return s + hairs(segs, { w: iw * 0.5, a: 0.5 });
    });
  }
  /** lobed leaf attached to a twig: at t along pts, on side sd, leaning out by spread degrees, on a petiole */
  function leafOn(pts, t, sd, R, spec, color, o = {}) {
    const p = ptAt(pts, t), th = angAt(pts, t) + sd * (o.spread == null ? r(48, 68) : o.spread), pet = o.petiole == null ? R * 0.22 : o.petiole;
    const b = polar(p, th, pet);
    return lobedLeaf(b[0], b[1], th + 90, R, spec, color, { ...o, petiole: pet });
  }
  // half outlines, right side, base (0,0) to tip (0,-1)
  const SHAPES = {
    maple: { // sugar maple: five lobes, U-shaped sinuses, a few large pointed teeth
      half: [[0, 0], [0.1, 0.045], [0.22, 0.03], [0.4, -0.05, 1], [0.31, -0.1], [0.27, -0.16], [0.36, -0.22], [0.5, -0.24, 1], [0.46, -0.31], [0.5, -0.38], [0.63, -0.47, 1], [0.5, -0.47], [0.42, -0.49], [0.4, -0.58, 1], [0.3, -0.51], [0.19, -0.44], [0.125, -0.42], [0.12, -0.5], [0.15, -0.6], [0.27, -0.69, 1], [0.19, -0.71], [0.13, -0.77], [0.07, -0.88], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.96]], mid: true, w: 1.1, branches: 5 }, { pts: [[0, 0], [0.26, -0.2], [0.6, -0.45]], branches: 4 }, { pts: [[0, 0], [0.18, -0.01], [0.37, -0.045]], branches: 2, bl: 0.07 }],
    },
    redMaple: { // red maple: three main lobes, V sinuses, finely toothed
      half: [[0, 0.01], [0.13, 0.05], [0.28, 0.02], [0.4, -0.09, 1], [0.37, -0.18], [0.42, -0.28], [0.5, -0.38], [0.62, -0.52, 1], [0.46, -0.47], [0.31, -0.43], [0.19, -0.41, 1], [0.225, -0.52], [0.21, -0.66], [0.13, -0.84], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.96]], mid: true, w: 1.1, branches: 6 }, { pts: [[0, 0], [0.26, -0.22], [0.58, -0.49]], branches: 4 }, { pts: [[0, 0], [0.18, -0.02], [0.37, -0.08]], branches: 1, bl: 0.06 }],
    },
    oak: { // white oak: rounded, uneven lobes that lean forward
      half: [[0, 0], [0.035, -0.07], [0.075, -0.115], [0.15, -0.13], [0.19, -0.175], [0.15, -0.22], [0.085, -0.25], [0.075, -0.29], [0.16, -0.31], [0.28, -0.33], [0.335, -0.39], [0.3, -0.45], [0.17, -0.47], [0.095, -0.5], [0.1, -0.545], [0.22, -0.55], [0.34, -0.585], [0.385, -0.655], [0.34, -0.715], [0.2, -0.71], [0.11, -0.725], [0.1, -0.765], [0.19, -0.775], [0.265, -0.815], [0.27, -0.875], [0.2, -0.905], [0.11, -0.885], [0.085, -0.915], [0.11, -0.955], [0.07, -0.995], [0, -1]],
      veins: [{ pts: [[0, 0.02], [0.012, -0.5], [0, -0.97]], mid: true, w: 1.2, branches: 0 }, { pts: [[0, -0.07], [0.08, -0.13], [0.16, -0.17]], branches: 0 }, { pts: [[0, -0.22], [0.15, -0.32], [0.3, -0.39]], branches: 2, bl: 0.05 }, { pts: [[0, -0.44], [0.18, -0.56], [0.35, -0.65]], branches: 2, bl: 0.06 }, { pts: [[0, -0.66], [0.13, -0.77], [0.24, -0.85]], branches: 1, bl: 0.05 }, { pts: [[0, -0.84], [0.05, -0.91], [0.08, -0.96]], branches: 0 }],
    },
    viburnum: { // highbush cranberry: three pointed lobes with coarse teeth
      half: [[0, 0.01], [0.12, 0.05], [0.27, 0.0], [0.36, -0.1], [0.44, -0.26], [0.56, -0.42], [0.66, -0.6, 1], [0.5, -0.56], [0.36, -0.52], [0.24, -0.5], [0.2, -0.56, 1], [0.24, -0.68], [0.22, -0.8], [0.12, -0.92], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.95]], mid: true, w: 1.1, branches: 5 }, { pts: [[0, 0], [0.3, -0.26], [0.62, -0.56]], branches: 4 }],
    },
    cloudberry: { // kidney-round, five shallow lobes, pleated
      half: [[0, 0.02], [0.16, 0.13], [0.36, 0.14], [0.55, 0.03], [0.62, -0.12], [0.58, -0.25], [0.6, -0.3], [0.64, -0.44], [0.56, -0.62], [0.42, -0.72], [0.34, -0.75], [0.32, -0.8], [0.24, -0.93], [0.1, -0.99], [0, -1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.95]], mid: true, branches: 4 }, { pts: [[0, 0], [0.26, -0.3], [0.5, -0.6]], branches: 4 }, { pts: [[0, 0], [0.3, -0.04], [0.56, -0.08]], branches: 3 }],
    },
    aspen: { // quaking aspen: nearly round with a short point
      half: [[0, 0.01], [0.2, 0.02], [0.42, -0.1], [0.53, -0.3], [0.52, -0.5], [0.4, -0.7], [0.22, -0.84], [0.09, -0.92], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.96]], mid: true, branches: 0 }, { pts: [[0, -0.02], [0.2, -0.16], [0.42, -0.26]], branches: 2, bl: 0.06 }, { pts: [[0, -0.2], [0.2, -0.38], [0.4, -0.52]], branches: 2, bl: 0.06 }, { pts: [[0, -0.42], [0.14, -0.6], [0.26, -0.73]], branches: 1, bl: 0.05 }, { pts: [[0, -0.64], [0.07, -0.78], [0.12, -0.86]], branches: 0 }],
    },
    birch: { // paper birch: ovate with a drawn-out tip
      half: [[0, 0], [0.16, 0.01], [0.33, -0.1], [0.4, -0.27], [0.37, -0.45], [0.28, -0.62], [0.17, -0.76], [0.08, -0.88], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.97]], mid: true, branches: 0 }, { pts: [[0, -0.05], [0.16, -0.14], [0.32, -0.19]], branches: 0 }, { pts: [[0, -0.18], [0.17, -0.3], [0.34, -0.37]], branches: 0 }, { pts: [[0, -0.32], [0.15, -0.45], [0.3, -0.53]], branches: 0 }, { pts: [[0, -0.46], [0.12, -0.59], [0.23, -0.67]], branches: 0 }, { pts: [[0, -0.6], [0.08, -0.72], [0.15, -0.79]], branches: 0 }, { pts: [[0, -0.74], [0.04, -0.83], [0.07, -0.88]], branches: 0 }],
    },
    alder: { // green alder: broad ovate, rounded base
      half: [[0, 0], [0.2, 0.0], [0.4, -0.12], [0.47, -0.32], [0.43, -0.52], [0.32, -0.7], [0.18, -0.85], [0.07, -0.95], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.97]], mid: true, branches: 0 }, { pts: [[0, -0.06], [0.2, -0.14], [0.39, -0.2]], branches: 0 }, { pts: [[0, -0.2], [0.2, -0.31], [0.41, -0.38]], branches: 0 }, { pts: [[0, -0.34], [0.18, -0.47], [0.37, -0.55]], branches: 0 }, { pts: [[0, -0.48], [0.14, -0.62], [0.28, -0.7]], branches: 0 }, { pts: [[0, -0.62], [0.09, -0.76], [0.18, -0.83]], branches: 0 }, { pts: [[0, -0.77], [0.04, -0.87], [0.08, -0.92]], branches: 0 }],
    },
    cottonwood: { // balsam poplar: long ovate, fine teeth
      half: [[0, 0], [0.18, 0.0], [0.32, -0.12], [0.36, -0.3], [0.31, -0.5], [0.22, -0.68], [0.12, -0.84], [0.05, -0.94], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.97]], mid: true, branches: 0 }, { pts: [[0, -0.04], [0.16, -0.18], [0.3, -0.3]], branches: 0 }, { pts: [[0, -0.22], [0.14, -0.38], [0.27, -0.5]], branches: 0 }, { pts: [[0, -0.42], [0.1, -0.58], [0.19, -0.69]], branches: 0 }, { pts: [[0, -0.62], [0.06, -0.76], [0.11, -0.84]], branches: 0 }],
    },
    holly: { // English holly: wavy margin drawn out into spines
      half: [[0, 0], [0.07, -0.03], [0.16, -0.05], [0.27, -0.02, 1], [0.2, -0.1], [0.16, -0.2], [0.22, -0.27], [0.37, -0.3, 1], [0.27, -0.37], [0.21, -0.47], [0.26, -0.54], [0.38, -0.59, 1], [0.26, -0.64], [0.18, -0.72], [0.2, -0.78], [0.28, -0.84, 1], [0.16, -0.86], [0.07, -0.92], [0, -1, 1]],
      veins: [{ pts: [[0, 0.02], [0, -0.5], [0, -0.97]], mid: true, w: 1.2, branches: 0 }, { pts: [[0, -0.12], [0.14, -0.2], [0.3, -0.27]], branches: 0 }, { pts: [[0, -0.4], [0.15, -0.5], [0.31, -0.57]], branches: 0 }, { pts: [[0, -0.66], [0.11, -0.76], [0.22, -0.82]], branches: 0 }],
    },
    geranium: { // wild geranium: five deeply cut lobes
      half: [[0, 0.02], [0.1, 0.1], [0.2, 0.2], [0.34, 0.22, 1], [0.3, 0.12], [0.42, 0.14, 1], [0.38, 0.03], [0.5, 0.0, 1], [0.36, -0.07], [0.2, -0.08], [0.1, -0.1], [0.24, -0.2], [0.42, -0.24], [0.58, -0.22, 1], [0.54, -0.33], [0.68, -0.4, 1], [0.55, -0.46], [0.6, -0.58, 1], [0.42, -0.5], [0.24, -0.38], [0.09, -0.22], [0.08, -0.4], [0.12, -0.6], [0.24, -0.72, 1], [0.15, -0.78], [0.18, -0.9, 1], [0.08, -0.88], [0, -1, 1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.95]], mid: true, branches: 3 }, { pts: [[0, 0], [0.3, -0.2], [0.6, -0.4]], branches: 3 }, { pts: [[0, 0], [0.2, 0.06], [0.42, 0.1]], branches: 2 }],
    },
    strawberry: { // one strawberry leaflet: obovate, coarse teeth
      half: [[0, 0], [0.12, -0.1], [0.27, -0.32], [0.36, -0.55], [0.35, -0.76], [0.24, -0.92], [0.1, -0.99], [0, -1]],
      veins: [{ pts: [[0, 0], [0, -0.5], [0, -0.97]], mid: true, branches: 0 }, { pts: [[0, -0.12], [0.12, -0.3], [0.26, -0.42]], branches: 0 }, { pts: [[0, -0.3], [0.14, -0.48], [0.31, -0.6]], branches: 0 }, { pts: [[0, -0.48], [0.14, -0.66], [0.3, -0.78]], branches: 0 }, { pts: [[0, -0.66], [0.1, -0.82], [0.2, -0.92]], branches: 0 }],
    },
  };

  // ------------------------------------------------------------ petals, stems, berries, needles
  function petal(x, y, deg, L, W, color, o = {}) {
    return frame(x, y, deg, () => {
      const lp = leafPts(L, W, { kind: o.kind || 'obovate', bend: o.bend || 0, N: 24, asym: o.asym || 0, wig: 0.07 });
      const pts = lp.outline.slice();
      if (o.notch) pts[lp.n] = [L * (1 - o.notch), lp.mid[lp.n][1]];
      if (o.wavy) for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (p[0] > L * 0.35) pts[i] = [p[0] + Math.sin(i * 1.7) * W * o.wavy, p[1] + Math.cos(i * 2.3) * W * o.wavy]; }
      const dense = sampleCR(pts, true, 3), d = poly(dense);
      const base = o.base || lighter(color, 0.14);
      const g = grad([[0, base], [o.mid == null ? 0.45 : o.mid, color], [1, o.tip || color]], 0, 0, L, 0);
      let s = wash(d, g, { size: W, a: o.a == null ? 0.93 : o.a });
      const ns = o.streaks == null ? 3 : o.streaks, segs = [];
      for (let k = 0; k < ns; k++) {
        const sp = (k / Math.max(1, ns - 1) - 0.5) * W * 0.9 + r(-0.08, 0.08) * W;
        segs.push([[L * r(0.03, 0.12), sp * 0.15], [L * r(0.5, 0.85), sp], sp > 0 ? -0.1 : 0.1]);
      }
      s += hairs(segs, { color: o.streak || darker(color, 0.24), a: o.streakA || 0.38, w: o.streakW || clamp(W * 0.035, 0.3, 0.6) });
      if (o.ink !== false) s += contour(dense, { raw: true, w: clamp(W * 0.055, 0.4, 0.9), color: o.line || darker(color, 0.36), a: o.lineA == null ? 0.78 : Math.min(0.9, o.lineA * 1.4), strokes: L > 40 ? 3 : 2, lit: 0.3 });
      return s;
    });
  }
  /** soft green or woody stem: wash plus a weighted pen line down each side (shadow side heavier, lit side broken) */
  function stem(pts, w0, w1, color, o = {}) {
    const q = pts.length > 5 ? pts : pts.length > 2 ? sampleCR(pts, false, 8) : densify(pts, 4);
    let s = `<path d="${A.taper(q, w0, w1)}" fill="${shade(color, 0, 0, 0.03)}" fill-opacity=".92" filter="${wfid(Math.max(w0, 2) * 1.2)}"/>`;
    if (o.ink === false) return s;
    const n = q.length, Lp = [], Rp = [];
    for (let i = 0; i < n; i++) {
      const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
      const w = lerp(w0, w1, i / (n - 1)) / 2;
      Lp.push([q[i][0] + nx * w, q[i][1] + ny * w]); Rp.push([q[i][0] - nx * w, q[i][1] - ny * w]);
    }
    const mi = Math.floor(n / 2), a = q[Math.max(0, mi - 2)], b = q[Math.min(n - 1, mi + 2)];
    const nd = -(b[1] - a[1]) * LV[0] + (b[0] - a[0]) * LV[1];
    const shadow = nd > 0 ? Lp : Rp, lit = nd > 0 ? Rp : Lp;
    const iw = clamp(w0 * 0.2, 0.4, 1.1), ia = o.inkA == null ? 0.8 : Math.min(0.9, o.inkA * 1.8);
    s += ink(shadow, { raw: true, w: iw, a: ia, t0: 0.04, t1: 0.2, min: 0.4, color: o.ic });
    if (w0 > 1.6) {
      const g = Math.floor(r(0.3, 0.6) * n);
      s += ink(lit.slice(0, g), { raw: true, w: iw * 0.6, a: ia * 0.8, t0: 0.05, t1: 0.4, color: o.ic });
      if (n - g > 6) s += ink(lit.slice(g + Math.ceil(n * 0.06)), { raw: true, w: iw * 0.55, a: ia * 0.75, t0: 0.3, t1: 0.3, color: o.ic });
    }
    return s;
  }
  /** woody twig with bark marks; o.nodes adds leaf scars, o.lent adds birch-style lenticels */
  function twig(pts, w0, w1, color, o = {}) {
    const q = pts.length > 5 ? pts : sampleCR(pts, false, 8);
    let s = stem(q, w0, w1, color, o);
    const segs = [], n = q.length;
    const marks = o.marks == null ? Math.round(n * 0.5) : o.marks;
    for (let k = 0; k < marks; k++) {
      const t = r(0.02, 0.9), p = ptAt(q, t), a = angAt(q, t), w = lerp(w0, w1, t) * 0.5;
      if (w < 0.9) continue;
      if (o.lent) { const off = r(-0.6, 0.6) * w; const c = polar(p, a + 90, off); segs.push([polar(c, a + 90, -w * 0.3), polar(c, a + 90, w * 0.3), 0.2]); }
      else { const c = polar(p, a + 90, r(0.1, 0.75) * w * (LV[0] * Math.cos((a + 90) * D2R) + LV[1] * Math.sin((a + 90) * D2R) > 0 ? 1 : -1)); segs.push([c, polar(c, a + r(-8, 8), r(2, 5)), 0]); }
    }
    return s + hairs(segs, { w: 0.4, a: 0.5 });
  }
  function bud(x, y, deg, L, W, color, o = {}) {
    return frame(x, y, deg, () => {
      const pts = [[0, 0], [L * 0.25, -W * 0.5], [L * 0.7, -W * 0.36], [L, 0], [L * 0.7, W * 0.36], [L * 0.25, W * 0.5]];
      let s = form(pts, color, { size: W, w: clamp(W * 0.12, 0.4, 0.8), per: 5, strokes: 2 });
      const k = o.scales == null ? 2 : o.scales;
      for (let i = 0; i < k; i++) { const t = 0.3 + i * 0.25; s += hair([[L * t, -W * 0.42 * (1 - t * 0.4)], [L * (t + 0.12), 0], [L * t, W * 0.42 * (1 - t * 0.4)]], { w: 0.35, a: 0.5 }); }
      return s;
    });
  }
  function berry(x, y, rr, color, o = {}) {
    const k = 12, ph = r(0, 9), pts = [];
    for (let i = 0; i < k; i++) { const a = (i / k) * Math.PI * 2, q = rr * (1 + 0.035 * vn(i * 0.9 + ph)) * (i % 2 ? 1 : 0.995); pts.push([x + Math.cos(a) * q * (o.sx || 1), y + Math.sin(a) * q]); }
    const dense = sampleCR(pts, true, 4), d = poly(dense);
    const g = radial([[0, lighter(color, 0.2)], [0.55, color], [1, darker(color, 0.17)]], x - rr * 0.3, y - rr * 0.35, rr * 1.45);
    const hx = x - rr * 0.36, hy = y - rr * 0.38;
    let s = '';
    if (o.shine !== false && rr > 3) {
      const hole = `M${f(hx - rr * 0.22)},${f(hy + rr * 0.1)}Q${f(hx - rr * 0.2)},${f(hy - rr * 0.2)} ${f(hx + rr * 0.2)},${f(hy - rr * 0.18)}Q${f(hx + rr * 0.02)},${f(hy - rr * 0.02)} ${f(hx - rr * 0.22)},${f(hy + rr * 0.1)}Z`;
      s += `<path d="${d}" fill="#fbf7ee" fill-opacity=".8"/>` + wash(d + hole, g, { size: rr * 1.4, eo: true, off: 0.2 });
    } else s += wash(d, g, { size: rr * 1.4, off: 0.25 });
    if (o.bloom) s += `<path d="${d}" fill="#e6ecf1" fill-opacity="${o.bloom}"/>`;
    s += contour(dense, { raw: true, w: clamp(rr * 0.13, 0.4, 1), strokes: rr > 6 ? 2 : 1, a: 0.8, lit: 0.25, gap: 0.05, color: o.ic });
    if (o.calyx) {
      const a = (o.ca == null ? r(-130, -50) : o.ca) * D2R;
      const cx = x + Math.cos(a) * rr * (o.calyx === 'tip' ? 0 : 0.72), cy = y + Math.sin(a) * rr * (o.calyx === 'tip' ? 0 : 0.72);
      const n = o.calyx === 'tri' ? 3 : 5, cr = rr * (o.calyx === 'crown' ? 0.34 : 0.24);
      if (o.calyx === 'crown') s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cr * 0.7)}" fill="${darker(color, 0.25)}" fill-opacity=".8"/>`;
      const segs = [];
      for (let i = 0; i < n; i++) { const b = (i / n) * Math.PI * 2 + a + r(-0.2, 0.2); segs.push([[cx, cy], [cx + Math.cos(b) * cr * r(0.8, 1.2), cy + Math.sin(b) * cr * r(0.8, 1.2)], 0]); }
      s += hairs(segs, { w: clamp(rr * 0.1, 0.4, 1), a: 0.8, color: '#33261c' });
    }
    return s;
  }
  /** a single conifer needle: a flat sliver with a pen line down its shaded edge */
  function needle(x, y, angDeg, len, w, color, o = {}) {
    const a = angDeg * D2R, ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    const bend = o.bend == null ? r(-0.06, 0.06) : o.bend;
    const tx = x + ca * len + nx * len * bend, ty = y + sa * len + ny * len * bend;
    const mx = x + ca * len * 0.55 + nx * len * bend * 0.4, my = y + sa * len * 0.55 + ny * len * bend * 0.4;
    const sd = nx * LV[0] + ny * LV[1] > 0 ? 1 : -1;
    let s = `<path d="M${f(x + nx * w / 2)},${f(y + ny * w / 2)}Q${f(mx + nx * w * 0.48)},${f(my + ny * w * 0.48)} ${f(tx)},${f(ty)}Q${f(mx - nx * w * 0.48)},${f(my - ny * w * 0.48)} ${f(x - nx * w / 2)},${f(y - ny * w / 2)}Z" fill="${color}" fill-opacity=".93"/>`;
    if (o.band) s += `<path d="M${f(x + ca * len * 0.1 - nx * sd * w * 0.12)},${f(y + sa * len * 0.1 - ny * sd * w * 0.12)}L${f(mx + ca * len * 0.15 - nx * sd * w * 0.1)},${f(my + sa * len * 0.15 - ny * sd * w * 0.1)}" stroke="${o.band}" stroke-width="${f(w * 0.26)}" stroke-opacity=".65" stroke-linecap="round"/>`;
    s += `<path d="M${f(x + nx * sd * w * 0.42)},${f(y + ny * sd * w * 0.42)}Q${f(mx + nx * sd * w * 0.46)},${f(my + ny * sd * w * 0.46)} ${f(tx)},${f(ty)}" fill="none" stroke="${INK}" stroke-width="${f(clamp(w * 0.16, 0.22, 0.42))}" stroke-opacity="${o.inkA == null ? 0.55 : Math.min(0.75, o.inkA * 1.8)}" stroke-linecap="round"/>`;
    return s;
  }
  /** flower from petals around a center. Options match the older vflower. */
  function flower(cx, cy, R, o) {
    return frame(cx, cy, o.tilt || 0, () => {
      let s = `<g transform="scale(1,${f(o.squash || 1)})">`;
      const layers = o.layers || 1;
      for (let l = 0; l < layers; l++) {
        const n = o.n || 5, ls = 1 - l * (o.layerShrink || 0.22);
        for (let i = 0; i < n; i++) {
          const a = (o.rot || 0) + l * (180 / n) + (i * 360) / n + r(-6, 6);
          s += petal(0, 0, a, R * ls * r(0.9, 1.07), R * ls * (o.w || 0.42) * r(0.88, 1.1), shade(o.color, l * -0.03, 0, 0.02), o);
        }
      }
      const cr = R * (o.cr || 0.24), c = o.center || 'stamens';
      if (c === 'stamens') {
        const segs = [], an = [];
        for (let i = 0; i < (o.ns || 26); i++) { const a = r(0, Math.PI * 2), l = cr * r(0.9, 1.9); segs.push([[Math.cos(a) * cr * 0.3, Math.sin(a) * cr * 0.3], [Math.cos(a) * l, Math.sin(a) * l], r(-0.1, 0.1)]); an.push([Math.cos(a) * l, Math.sin(a) * l]); }
        s += hairs(segs, { color: o.filament || '#a8803a', w: 0.45, a: 0.8 }) + dots(an, { color: o.anther || '#b98f32', w: Math.max(1.3, cr * 0.2), a: 0.95 }) + dots(an.filter((_, i) => i % 3 === 0), { w: Math.max(0.5, cr * 0.07), a: 0.5 });
        s += berry(0, 0, cr * 0.5, o.pistil || '#9aa25a', { shine: false });
      } else if (c === 'disc' || c === 'dome') {
        const cc = o.cc || '#d6a845', pts = [];
        for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pts.push([Math.cos(a) * cr * r(0.95, 1.05), Math.sin(a) * cr * r(0.95, 1.05)]); }
        const dn = sampleCR(pts, true, 4);
        s += wash(poly(dn), radial([[0, lighter(cc, 0.12)], [0.7, cc], [1, darker(cc, 0.18)]], -cr * 0.25, -cr * 0.3, cr * 1.3), { size: cr, off: 0.2 });
        s += stipple(dn, o.dots || 70, { w: Math.max(0.5, cr * 0.09), a: 0.55, color: darker(cc, 0.3), bias: 0.6 });
        s += contour(dn, { raw: true, w: clamp(cr * 0.08, 0.4, 0.8), strokes: 2, a: 0.7 });
      } else if (c === 'dark') {
        const segs = [], an = [];
        for (let i = 0; i < (o.ns || 40); i++) { const a = r(0, Math.PI * 2), d = cr * r(0.8, 1.6); segs.push([[0, 0], [Math.cos(a) * d, Math.sin(a) * d], 0]); an.push([Math.cos(a) * d, Math.sin(a) * d]); }
        s += hairs(segs, { color: '#2e2530', w: 0.45, a: 0.6 }) + dots(an, { color: '#2e2530', w: Math.max(1.2, cr * 0.22), a: 0.85 });
        s += berry(0, 0, cr * 0.75, '#4a5440', { shine: false });
      } else if (c === 'eye') {
        s += `<circle r="${f(cr)}" fill="${o.cc || '#f1e7b6'}" fill-opacity=".95"/><circle r="${f(cr * 0.45)}" fill="${o.cc2 || '#d6b04a'}"/><circle r="${f(cr)}" fill="none" stroke="${INK}" stroke-opacity=".4" stroke-width="${f(clamp(cr * 0.12, 0.25, 0.5))}"/>`;
      }
      return s + '</g>';
    });
  }

  return { INK, SEPIA, clamp, lerp, lighter, P, uid, frame, light, vn, hsh, smooth, poly, sampleCR, densify, bez, arcPts, ptAt, angAt, rotP, polar, inside, bbox, centroid, shapePts, serrate,
    flatten, inkD, leafOn, grad, radial, clipD, wfid, wash, glaze, paper, ink, contour, hair, hairs, hatch, stipple, dots, form, PROF, leafPts, leaf, lobedLeaf, SHAPES, petal, stem, twig, bud, berry, needle, flower };
};
