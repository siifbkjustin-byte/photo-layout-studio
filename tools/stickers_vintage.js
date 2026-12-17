'use strict';
/* Vintage naturalist set: botanical plates, wildflowers, mushrooms, moths, butterflies, bugs, shells, feathers.
   Leaves, petals, stems, berries and needles come from the shared sketchbook engine (tools/sketch.js, as A.S);
   the insect wings and bodies keep their own gouache-style painting. */
module.exports = function (A) {
  const { seed, r, pick, f, shade, darker, add, D2R, bezPts, at, angleAt, taper } = A;
  const def = (s) => A.DEFS.push(s);
  const INK = '#3d3028';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lighter = (hex, a = 0.1) => shade(hex, a, -0.03, 0.004);
  const P = (p) => f(p[0]) + ',' + f(p[1]);
  let N = 0;
  const uid = (p) => p + (N++).toString(36);
  const V = (opts) => Object.assign({ paint: false }, opts || {});
  const fit = (s, w, h, k, dx = 0, dy = 0) => `<g transform="translate(${f((w / 2) * (1 - k) + dx)},${f((h / 2) * (1 - k) + dy)}) scale(${k})">${s}</g>`;
  const S = A.S;
  const { leaf: vleaf, petal: vpetal, stem: vstem, berry: vberry, needle, flower: vflower } = S;

  // ------------------------------------------------------------ painting primitives
  function stopList(stops) { return stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join(''); }
  function grad(stops, x1, y1, x2, y2) { const id = uid('lg'); def(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${stopList(stops)}</linearGradient>`); return `url(#${id})`; }
  function radial(stops, cx, cy, rr, fx, fy) { const id = uid('rg'); def(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}"${fx == null ? '' : ` fx="${f(fx)}" fy="${f(fy)}"`}>${stopList(stops)}</radialGradient>`); return `url(#${id})`; }
  function clipP(d) { const id = uid('cp'); def(`<clipPath id="${id}"><path d="${d}"/></clipPath>`); return `url(#${id})`; }
  function fid(size) { const k = size < 6 ? 'S' : size < 20 ? 'M' : 'L'; return `url(#wc${k}${Math.floor(r(0, 4))})`; }
  const inkW = (w) => clamp(w * 0.045, 0.3, 0.85);

  function smooth(pts, closed = true) {
    const n = pts.length;
    if (n < 3) return 'M' + pts.map(P).join(' L');
    const Q = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    let d = 'M' + P(pts[0]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = Q(i - 1), p1 = Q(i), p2 = Q(i + 1), p3 = Q(i + 2);
      d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${P(p2)}`;
    }
    return d + (closed ? 'Z' : '');
  }
  const poly = (pts, closed = true) => 'M' + pts.map(P).join(' L') + (closed ? 'Z' : '');
  function sampleCR(pts, closed = true, per = 8) {
    const n = pts.length, out = [];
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
  function line(a, b, color = INK, w = 0.5, op = 0.5) { return `<path d="M${P(a)} L${P(b)}" stroke="${color}" stroke-width="${f(w)}" stroke-opacity="${f(op)}" stroke-linecap="round"/>`; }
  function curve(pts, color = INK, w = 0.5, op = 0.5) { return `<path d="${smooth(pts, false)}" fill="none" stroke="${color}" stroke-width="${f(w)}" stroke-opacity="${f(op)}" stroke-linecap="round" stroke-linejoin="round"/>`; }
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

  // ------------------------------------------------------------ flowers
  function vbud(x, y, deg, L, W, color, sepal = '#6f8a5a') {
    let s = vpetal(x, y, deg, L, W, color, { kind: 'ovate', streaks: 2, base: darker(color, 0.05) });
    s += vleaf(x, y, deg - 18, L * 0.55, W * 0.28, sepal, { kind: 'narrow', veins: 0, rib: false, inkA: 0.4 });
    s += vleaf(x, y, deg + 18, L * 0.55, W * 0.28, sepal, { kind: 'narrow', veins: 0, rib: false, inkA: 0.4 });
    return s;
  }

  // ------------------------------------------------------------ conifers
  function juniperBranch(pts, o) {
    let s = vstem(pts, o.w0 || 4, o.w1 || 1.2, o.stem || '#7a5a40');
    const n = pts.length;
    for (let i = 1; i < n; i++) {
      const t = i / (n - 1);
      if (r(0, 1) > (o.density || 0.75)) continue;
      const [x, y] = pts[i];
      const base = angleAt(pts, t);
      const L = (o.nl || 20) * (1 - t * 0.35) * r(0.85, 1.12);
      for (const side of [-1, 1, pick([-1, 1])]) s += needle(x, y, base + side * r(28, 48), L, o.nw || 2.2, pick(o.cols), { band: o.band });
    }
    return s;
  }
  function scaleFrond(x, y, ang, len, depth, out, cols) {
    const a = ang * D2R;
    const bend = r(-0.12, 0.12);
    const axis = [];
    const steps = Math.max(3, Math.floor(len / 3.1));
    for (let i = 0; i <= steps; i++) { const t = i / steps; const aa = a + bend * t; axis.push([x + Math.cos(aa) * len * t, y + Math.sin(aa) * len * t]); }
    if (depth > 0) {
      let side = pick([-1, 1]);
      for (let k = 0.08; k < 0.9; k += r(0.07, 0.1)) {
        const [px, py] = axis[Math.round(k * steps)];
        scaleFrond(px, py, ang + bend * k / D2R + side * r(36, 48), len * (depth >= 2 ? 0.42 : 0.48) * (1 - k * 0.6), depth - 1, out, cols);
        side = -side;
      }
    }
    const own = [];
    for (let i = 0; i < axis.length; i++) {
      const [px, py] = axis[i];
      const t = i / steps;
      const sz = (depth === 0 ? 2.8 : depth === 1 ? 3.6 : 4.4) * (1 - t * 0.4);
      for (const sd of [-1, 1]) {
        const aa = ang + sd * 24;
        const col = pick(cols);
        own.push(`<path transform="translate(${f(px)},${f(py)}) rotate(${f(aa)})" d="M0,0 C${f(sz * 0.3)},${f(-sz * 0.9)} ${f(sz * 1.4)},${f(-sz * 0.75)} ${f(sz * 2)},0 C${f(sz * 1.4)},${f(sz * 0.75)} ${f(sz * 0.3)},${f(sz * 0.9)} 0,0Z" fill="${col}" stroke="#3a4a2c" stroke-opacity=".38" stroke-width=".3"/>`);
      }
    }
    out.push(`<path d="${poly(axis, false)}" fill="none" stroke="#6a7a46" stroke-width="${depth >= 2 ? 2.2 : depth === 1 ? 1.2 : 0.7}" stroke-opacity=".8"/>` + own.join(''));
  }

  // ------------------------------------------------------------ insects
  function insectBody(b) {
    const c = b.color, L = b.len, w = b.w;
    let s = '';
    // abdomen
    const ab = [[0, 2], [w * 0.85, 7], [w, L * 0.35], [w * 0.82, L * 0.7], [w * 0.32, L * 0.97], [0, L], [-w * 0.32, L * 0.97], [-w * 0.82, L * 0.7], [-w, L * 0.35], [-w * 0.85, 7]];
    const abd = smooth(ab);
    s += `<path d="${abd}" fill="${grad([[0, darker(c, 0.14)], [0.5, lighter(c, 0.08)], [1, darker(c, 0.14)]], -w, 0, w, 0)}" filter="${fid(w)}"/>`;
    for (let k = 1; k < 7; k++) {
      const yy = 4 + (L * k) / 7.2, ww = w * Math.sin(Math.PI * (0.18 + (k / 7) * 0.8)) * 1.02;
      if (b.bands) s += `<path d="M${f(-ww)},${f(yy)} Q0,${f(yy + 3)} ${f(ww)},${f(yy)}" stroke="${k % 2 ? b.bands : b.bands2 || b.bands}" stroke-width="${f(L / 15)}" stroke-opacity=".75" fill="none" clip-path="${clipP(abd)}"/>`;
      s += `<path d="M${f(-ww)},${f(yy)} Q0,${f(yy + 3)} ${f(ww)},${f(yy)}" stroke="${INK}" stroke-width=".5" stroke-opacity=".35" fill="none"/>`;
      if (b.dots) for (const sd of [-1, 1]) s += `<circle cx="${f(sd * ww * 0.55)}" cy="${f(yy - L / 30)}" r="${f(w * 0.12)}" fill="${b.dots}" fill-opacity=".8"/>`;
    }
    for (let i = 0; i < (b.fur || 50); i++) {
      const yy = r(6, L * 0.95), t = yy / L, ww = w * Math.sin(Math.PI * (0.1 + t * 0.85));
      const sd = pick([-1, 1]);
      s += line([sd * ww * 0.85, yy], [sd * (ww + r(1.5, 4)), yy + r(-1, 1.5)], pick([c, darker(c, 0.15), lighter(c, 0.15)]), 0.7, 0.55);
    }
    s += `${S.inkD(abd)}`;
    // thorax
    const tc = b.thorax || c, tr = w * 1.15;
    s += `<ellipse cx="0" cy="${f(-tr * 0.75)}" rx="${f(tr)}" ry="${f(tr * 1.1)}" fill="${radial([[0, lighter(tc, 0.12)], [1, darker(tc, 0.14)]], -tr * 0.2, -tr, tr * 1.4)}" filter="${fid(tr)}"/>`;
    for (let i = 0; i < 70; i++) {
      const a = r(0, Math.PI * 2), d0 = r(0.2, 1);
      const x0 = Math.cos(a) * tr * d0, y0 = -tr * 0.75 + Math.sin(a) * tr * 1.1 * d0;
      s += line([x0, y0], [x0 + Math.cos(a) * r(1.5, 3.5), y0 + Math.sin(a) * r(1.5, 3.5)], pick([tc, darker(tc, 0.18), lighter(tc, 0.18)]), 0.7, 0.5);
    }
    // head and eyes
    const hy = -tr * 1.95, hr = w * 0.62;
    s += `<circle cy="${f(hy)}" r="${f(hr)}" fill="${darker(b.head || tc, 0.1)}"/>`;
    for (const sd of [-1, 1]) s += `<circle cx="${f(sd * hr * 0.62)}" cy="${f(hy - hr * 0.1)}" r="${f(hr * 0.42)}" fill="#2a221c"/><circle cx="${f(sd * hr * 0.55)}" cy="${f(hy - hr * 0.25)}" r="${f(hr * 0.12)}" fill="#fff" fill-opacity=".5"/>`;
    // antennae
    const al = b.ant || 50, ac = b.antColor || '#4a3a2e';
    for (const sd of [-1, 1]) {
      const pts = bezPts([sd * hr * 0.35, hy - hr * 0.7], [sd * al * 0.12, hy - al * 0.55], [sd * al * 0.4, hy - al * 0.9], [sd * al * 0.55, hy - al], 16);
      s += curve(pts, ac, b.antType === 'feather' ? 1 : 0.8, 0.85);
      if (b.antType === 'feather') pts.forEach((p, i) => { if (i < 1 || i > 14) return; const t = i / 16, l = al * 0.09 * (1 - t * 0.7); const a = angleAt(pts, t) * D2R; for (const k of [-1, 1]) s += line(p, [p[0] + Math.cos(a + k * 0.9) * l, p[1] + Math.sin(a + k * 0.9) * l], ac, 0.5, 0.65); });
      if (b.antType === 'club') { const e = pts[16]; s += `<ellipse cx="${f(e[0])}" cy="${f(e[1])}" rx="${f(al * 0.04)}" ry="${f(al * 0.07)}" transform="rotate(${f(angleAt(pts, 1) + 90)} ${f(e[0])} ${f(e[1])})" fill="${ac}"/>`; }
    }
    return s;
  }
  /** one wing (right side, body at origin, head toward -y) */
  function wing(pts, o) {
    const dense = sampleCR(pts, true, 8);
    const d = smooth(pts);
    const cp = clipP(d);
    let maxD = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    dense.forEach(([x, y]) => { maxD = Math.max(maxD, Math.hypot(x, y)); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const margin = dense.filter((p) => Math.hypot(p[0], p[1]) > maxD * (o.marginAt || 0.62));
    const W = { maxD, margin, dense, x0, x1, y0, y1 };
    let s = `<g filter="${fid(maxD)}">`;
    if (o.glass) s += `<path d="${d}" fill="${o.fill[0]}" fill-opacity="${o.glass}"/>`;
    else s += `<path d="${d}" fill="${radial(o.fill.map((c, i) => [i / (o.fill.length - 1), c]), 0, 0, maxD * 1.05)}"/>`;
    s += `<g clip-path="${cp}">`;
    if (o.under) s += o.under(W);
    const sc = o.scales || 0;
    for (let i = 0; i < sc; i++) {
      const x = r(x0, x1), y = r(y0, y1), a = Math.atan2(y, x), l = r(2.5, 6) * (maxD / 110);
      s += line([x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], pick(o.scaleCols || o.fill), r(0.7, 1.7), r(0.12, 0.28));
    }
    if (o.art) s += o.art(W);
    if (o.veins !== false) {
      const vc = o.veinColor || INK, vw = o.veinW || 0.45, va = o.veinA || 0.2;
      const step = Math.max(1, Math.floor(margin.length / (o.nVeins || 9)));
      for (let i = Math.floor(step / 2); i < margin.length; i += step) {
        const m = margin[i];
        s += `<path d="M2,0 Q${f(m[0] * 0.45 - m[1] * 0.08)},${f(m[1] * 0.45 + m[0] * 0.06)} ${P(m)}" fill="none" stroke="${vc}" stroke-width="${f(vw)}" stroke-opacity="${f(va)}"/>`;
      }
    }
    s += '</g></g>';
    s += `${S.inkD(d)}`;
    if (o.fringe) {
      let cx = 0, cy = 0;
      dense.forEach((p) => { cx += p[0]; cy += p[1]; });
      cx /= dense.length; cy /= dense.length;
      margin.forEach((p, i) => {
        const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1, k = r(1.8, 3.2) * (maxD / 110);
        s += line(p, [p[0] + (dx / l) * k, p[1] + (dy / l) * k], Math.floor(i / 3) % 2 ? o.fringe[0] : o.fringe[1], 0.7, 0.6);
      });
    }
    return s;
  }
  // wing art helpers (wing coordinates)
  const band = (pts, color, w, a = 0.8) => `<path d="${smooth(pts, false)}" fill="none" stroke="${color}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const wavy = (pts, color, w, a = 0.7, amp = 2.5, waves = 9) => { const d = sampleCR(pts, false, 10); const out = d.map((p, i) => { const t = i / d.length; const q = d[Math.min(d.length - 1, i + 1)], pp = d[Math.max(0, i - 1)]; const dx = q[0] - pp[0], dy = q[1] - pp[1], l = Math.hypot(dx, dy) || 1; const k = Math.sin(t * Math.PI * 2 * waves) * amp; return [p[0] - (dy / l) * k, p[1] + (dx / l) * k]; }); return band(out, color, w, a); };
  const blob = (cx, cy, rx, ry, color, a = 0.85, deg = 0) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(deg)} ${f(cx)} ${f(cy)})" fill="${color}" fill-opacity="${f(a)}"/>`;
  const eyespot = (cx, cy, rr, cols) => cols.map((c, i) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr * (1 - i * (0.8 / cols.length)))}" fill="${c}"/>`).join('') + `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width=".5"/>`;
  const marginBand = (W, color, w, a = 0.9) => band(W.margin, color, w, a);
  const marginDots = (W, color, rr, inset = 0.86, every = 5, a = 0.9) => W.margin.filter((_, i) => i % every === 2).map((p) => `<circle cx="${f(p[0] * inset)}" cy="${f(p[1] * inset)}" r="${f(rr)}" fill="${color}" fill-opacity="${a}"/>`).join('');

  function insect(spec, w, h, cx, cy, sc = 1) {
    let half = '';
    half += wing(spec.hw, spec.hwo);
    half += wing(spec.fw, spec.fwo);
    let s = `<g transform="translate(${cx},${cy}) scale(${sc}) rotate(${spec.tilt || 0})">`;
    s += `<g>${half}</g><g transform="scale(-1,1)">${half}</g>`;
    if (spec.legs) s += spec.legs;
    s += insectBody(spec.body);
    return s + '</g>';
  }

  // wing templates (right side)
  const MOTH_FW = [[3, -10], [25, -28], [62, -48], [104, -62], [124, -64], [128, -55], [120, -30], [108, -4], [96, 14], [64, 16], [30, 10], [8, 4]];
  const MOTH_HW = [[4, 0], [30, 2], [66, 10], [92, 22], [98, 40], [88, 62], [64, 80], [38, 84], [18, 62], [7, 28]];
  const SPHINX_FW = [[3, -10], [30, -26], [80, -44], [130, -56], [148, -56], [146, -46], [118, -30], [86, -14], [54, -2], [24, 6], [6, 4]];
  const SPHINX_HW = [[4, 0], [30, -2], [58, 4], [76, 14], [74, 30], [54, 42], [28, 38], [10, 22]];
  const LUNA_FW = [[3, -10], [28, -36], [66, -70], [98, -92], [110, -95], [106, -80], [96, -48], [84, -12], [74, 10], [44, 14], [16, 8], [6, 2]];
  const LUNA_HW = [[4, 2], [36, 4], [70, 14], [90, 36], [86, 64], [66, 92], [52, 128], [44, 166], [36, 186], [28, 178], [27, 140], [22, 96], [10, 52], [4, 20]];
  const BFLY_FW = [[3, -8], [22, -34], [56, -74], [92, -100], [112, -104], [118, -94], [112, -66], [104, -30], [96, -6], [66, 0], [28, 4], [6, 2]];
  const BFLY_HW = [[4, 2], [38, 2], [76, 10], [100, 30], [106, 56], [96, 84], [70, 102], [42, 104], [22, 84], [10, 50], [4, 20]];
  const SWAL_HW = [[4, 2], [40, 4], [78, 14], [100, 36], [102, 62], [92, 80], [84, 86], [90, 122], [82, 130], [72, 96], [60, 100], [38, 98], [20, 80], [9, 46], [4, 18]];
  const BLUE_FW = [[3, -6], [22, -28], [52, -58], [78, -72], [88, -66], [86, -40], [78, -8], [52, 0], [22, 4], [6, 2]];
  const BLUE_HW = [[4, 2], [34, 2], [62, 10], [78, 30], [76, 54], [58, 70], [36, 70], [18, 54], [8, 30], [4, 12]];

  // ================================================================== CONIFERS AND EVERGREENS
  seed(501);
  (() => {
    // botanical juniper plate, upright spray with dusty blue berries
    let s = '';
    const main = bezPts([205, 585], [200, 450], [214, 250], [196, 40], 70);
    const branches = [];
    for (let i = 0; i < 9; i++) {
      const t = 0.14 + i * 0.085;
      const side = i % 2 ? -1 : 1;
      const [x, y] = at(main, t);
      const len = (150 - i * 11) * r(0.9, 1.08);
      const ang = -90 + side * r(42, 58);
      const ex = x + Math.cos(ang * D2R) * len, ey = y + Math.sin(ang * D2R) * len;
      branches.push(bezPts([x, y], [x + Math.cos(ang * D2R) * len * 0.4, y + Math.sin(ang * D2R) * len * 0.4], [ex - side * 10, ey + 14], [ex, ey], 30));
    }
    const cols = ['#3f5a4c', '#4b6656', '#566f5a', '#3a5246', '#61795f'];
    const o = { cols, nl: 22, nw: 2.3, band: '#b9c6b0', density: 0.7 };
    branches.forEach((b) => {
      s += juniperBranch(b, o);
      for (let k = 0.25; k < 0.9; k += 0.3) { const [x, y] = at(b, k); const ang = angleAt(b, k) + pick([-1, 1]) * 40; const sub = bezPts([x, y], [x + Math.cos(ang * D2R) * 20, y + Math.sin(ang * D2R) * 20], [x + Math.cos((ang + 8) * D2R) * 34, y + Math.sin((ang + 8) * D2R) * 34], [x + Math.cos((ang + 10) * D2R) * 48, y + Math.sin((ang + 10) * D2R) * 48], 12); s += juniperBranch(sub, { ...o, nl: 15, w0: 1.4, w1: 0.6 }); }
    });
    s += juniperBranch(main, { ...o, w0: 6, w1: 1.5 });
    [[0.3, 16], [0.38, -18], [0.45, 14], [0.52, -12], [0.27, -14], [0.58, 18], [0.36, 26], [0.47, -26], [0.62, -6]].forEach(([t, dx]) => { const [x, y] = at(main, t); s += vberry(x + dx, y + r(-8, 8), r(8, 10), pick(['#4b6a98', '#55739f', '#46618c']), { bloom: 0.22, calyx: 'tri' }); });
    add('juniper-plate', 'Juniper, vintage plate', 'Botanical', 420, 600, s, V());
  })();
  seed(502);
  (() => {
    let s = '';
    const main = bezPts([30, 260], [140, 230], [250, 170], [380, 80], 60);
    const cols = ['#4a6552', '#567058', '#3f5a4c'];
    s += juniperBranch(main, { cols, nl: 18, nw: 2, band: '#b9c6b0', w0: 4 });
    for (let i = 1; i < 5; i++) { const t = i / 5.5; const [x, y] = at(main, t); const ang = angleAt(main, t) + (i % 2 ? -45 : 42); const sub = bezPts([x, y], [x + Math.cos(ang * D2R) * 25, y + Math.sin(ang * D2R) * 25], [x + Math.cos((ang + 12) * D2R) * 50, y + Math.sin((ang + 12) * D2R) * 50], [x + Math.cos((ang + 15) * D2R) * 72, y + Math.sin((ang + 15) * D2R) * 72], 20); s += juniperBranch(sub, { cols, nl: 15, nw: 1.8, band: '#b9c6b0', w0: 2, w1: 0.7 }); }
    [[150, 238], [166, 230], [158, 252], [262, 172], [278, 162], [255, 158], [330, 120]].forEach(([x, y]) => { s += vberry(x, y, r(7, 8.5), '#4f6d9a', { bloom: 0.25, calyx: 'tri' }); });
    add('juniper-sprig-v', 'Juniper sprig', 'Winter', 400, 300, s, V());
  })();
  seed(503);
  (() => {
    // white spruce sprig with two hanging cones
    const main = S.bez([20, 112], [140, 84], [260, 96], [390, 58], 60);
    let s = S.spruceBranch(main, { n: 4, len: 70, band: '#c3ccbd', w0: 4.4, nl: 13 });
    s += S.cone(150, 100, -6, 126, 40, {}) + S.cone(254, 98, 7, 104, 35, {});
    add('spruce-cones', 'Spruce with cones', 'Winter', 400, 260, s, V());
  })();
  seed(504);
  (() => {
    // pine branch: long needles in bundles, one open cone
    const main = S.bez([40, 336], [124, 270], [214, 216], [318, 150], 40);
    let s = S.twig(main, 7, 3, '#7a5a40');
    [[0.35, -60], [0.6, -95], [0.82, -40], [1, -30], [0.5, 30]].forEach(([t, d]) => { const p = S.ptAt(main, t); s += S.pineTuft(p[0], p[1], S.angAt(main, t) + d); });
    s += S.cone(180, 244, -20, 108, 64, { rows: 8, across: 4, pow: 0.5, sh: 1.2, open: 0.5, cols: ['#8f6a4a', '#a07a56', '#96704e'] });
    add('pine-branch', 'Pine branch', 'Winter', 400, 380, fit(s, 400, 380, 0.95, -6, 0), V());
  })();
  seed(505);
  (() => {
    // fir twig: flat, two-ranked needles
    const main = S.bez([20, 200], [130, 170], [250, 150], [390, 110], 70);
    let s = '';
    [[0.3, -1, 86], [0.52, 1, 72]].forEach(([t, sd, L]) => { const p = S.ptAt(main, t); s += S.firSprig(S.arcPts(p, S.angAt(main, t) + sd * 42, L, sd * -10, 24), { nl: 19, w0: 2.4 }); });
    s += S.firSprig(main, {});
    add('fir-twig', 'Fir twig', 'Winter', 400, 250, s, V());
  })();
  seed(506);
  (() => {
    // cedar frond with scale leaves, after old botanical prints
    const out = [];
    scaleFrond(200, 590, -88, 530, 3, out, ['#7d9750', '#6b8746', '#8fa65e', '#5f7a40', '#879d55']);
    let s = `<g filter="url(#wcM1)">${out.join('')}</g>`;
    const stemPts = bezPts([200, 600], [199, 560], [201, 520], [200, 480], 10);
    s += vstem(stemPts, 5, 3, '#8a5f3e');
    for (let i = 0; i < 9; i++) { const x = r(120, 290), y = r(150, 420); s += vberry(x, y, r(4, 5.5), pick(['#6a7f4a', '#7a8a50']), { shine: false, calyx: 'star' }); }
    add('cedar-frond', 'Cedar frond', 'Botanical', 400, 610, s, V());
  })();
  seed(507);
  (() => {
    // larch twig in autumn gold, with its small upright cones
    const main = S.bez([20, 220], [140, 180], [260, 170], [390, 110], 40);
    let s = '';
    const gold = ['#c9a64a', '#d1b25c', '#b9963e', '#c4a052'];
    for (let i = 1; i < 9; i++) { const t = i / 9, p = S.ptAt(main, t); s += S.larchTuft(p[0], p[1] + (i % 2 ? -3 : 3), S.angAt(main, t) + (i % 2 ? -70 : 70), gold); }
    s += S.twig(main, 4, 1.5, '#7a5a40', { marks: 10 });
    [[0.33, -1], [0.66, -1]].forEach(([t]) => { const p = S.ptAt(main, t); s += S.cone(p[0], p[1] - 2, 172 + r(-12, 12), 36, 27, { rows: 5, across: 3, pow: 0.42, sh: 1.2, cols: ['#8a6a50', '#9c7a5a', '#86664e'] }); });
    add('larch-gold', 'Larch, autumn', 'Fall', 400, 280, s, V());
  })();
  seed(508);
  (() => {
    let s = '';
    const main = bezPts([200, 470], [190, 360], [215, 200], [195, 40], 40);
    s += vstem(main, 4, 1.4, '#7f7a62');
    for (let i = 1; i < 9; i++) {
      const t = i / 9.4, [x, y] = at(main, t), a = angleAt(main, t), L = 58 * (1 - t * 0.45);
      for (const sd of [-1, 1]) s += vleaf(x, y, a + sd * 72, L, L * 0.45, pick(['#8aa39c', '#7f9a93', '#94aba2']), { kind: 'round', veins: 3, inkA: 0.4, under: '#a9bcb5' });
    }
    add('eucalyptus', 'Eucalyptus', 'Botanical', 400, 480, s, V());
  })();
  seed(509);
  (() => {
    let s = '';
    const main = bezPts([20, 260], [140, 220], [260, 180], [390, 90], 40);
    s += vstem(main, 4.5, 1.5, '#8a7a5a');
    for (let i = 1; i < 12; i++) { const t = i / 12.2, [x, y] = at(main, t); const sd = i % 2 ? -1 : 1; s += vleaf(x, y, angleAt(main, t) + sd * r(30, 45), r(62, 78) * (1 - t * 0.3), 7.5, pick(['#7f8c6a', '#8a9672', '#76835f']), { kind: 'narrow', veins: 0, under: '#b9c0a5', halfA: 0.5 }); }
    [[0.35, 1], [0.42, 1], [0.62, -1]].forEach(([t, sd]) => { const [x, y] = at(main, t); s += vberry(x + 4, y + sd * 16, 9, pick(['#4e5838', '#5a4a52']), { shine: true }); });
    add('olive-branch', 'Olive branch', 'Botanical', 400, 300, s, V());
  })();

  // ================================================================== BERRIES AND HOLIDAY GREENS
  seed(520);
  (() => {
    // mistletoe: forked stems, paired leaves, white berries
    let s = '';
    const fork = (x, y, ang, len, depth) => {
      const ex = x + Math.cos(ang * D2R) * len, ey = y + Math.sin(ang * D2R) * len;
      let o = vstem([[x, y], [ex, ey]], 4 - (2 - depth), 3 - (2 - depth), '#8f9a5a');
      if (depth > 0) { o += fork(ex, ey, ang - 32, len * 0.8, depth - 1) + fork(ex, ey, ang + 32, len * 0.8, depth - 1); }
      else { for (const sd of [-1, 1]) o += vleaf(ex, ey, ang + sd * 22, 58, 15, pick(['#9aa267', '#8c9a5c', '#a6ac72']), { kind: 'obovate', veins: 2, under: '#7f8a50' }); for (let k = 0; k < 3; k++) o += vberry(ex + r(-5, 5), ey + r(-5, 5), 6.5, '#efe9d6', { bloom: 0, calyx: 'tip' }); }
      return o;
    };
    s += fork(200, 360, -90, 70, 2);
    add('mistletoe', 'Mistletoe', 'Holidays', 400, 380, s, V());
  })();
  seed(521);
  (() => {
    let s = S.twig(S.bez([130, 322], [156, 270], [176, 220], [186, 180], 20), 4.4, 2.6, '#6a5440', { marks: 4 });
    [[182, 182, -60, 150], [190, 180, 62, 154], [186, 174, 3, 124]].forEach(([x, y, d, R]) => { s += S.lobedLeaf(x, y, d, R, S.SHAPES.holly, pick(['#3f5e4a', '#476650', '#3a5545']), { gloss: true, jit: 0.02 }); });
    [[184, 172], [200, 180], [176, 190], [196, 162], [168, 176], [190, 196]].forEach(([x, y]) => { s += vberry(x, y, r(10, 12), '#a63f36', { calyx: 'star' }); });
    add('holly-v', 'Holly sprig', 'Holidays', 380, 340, s, V());
  })();
  seed(522);
  (() => {
    // rowan (mountain ash): pinnate leaves and a corymb of orange-red berries
    let s = '';
    const pinnate = (x, y, ang, L, n, col) => {
      const pts = bezPts([x, y], [x + Math.cos(ang * D2R) * L * 0.35, y + Math.sin(ang * D2R) * L * 0.35], [x + Math.cos((ang + 8) * D2R) * L * 0.7, y + Math.sin((ang + 8) * D2R) * L * 0.7], [x + Math.cos((ang + 12) * D2R) * L, y + Math.sin((ang + 12) * D2R) * L], 30);
      let o = vstem(pts, 1.8, 0.8, '#8a7a50');
      for (let k = 1; k <= n; k++) { const t = k / (n + 0.6), p = at(pts, t), a = angleAt(pts, t); for (const sd of [-1, 1]) o += vleaf(p[0], p[1], a + sd * 62, 30, 8, col, { kind: 'lance', teeth: 9, tooth: 0.18, veins: 3 }); }
      const e = at(pts, 1); o += vleaf(e[0], e[1], angleAt(pts, 1), 30, 8, col, { kind: 'lance', teeth: 9, tooth: 0.18, veins: 3 });
      return o;
    };
    s += pinnate(190, 330, -160, 170, 6, '#6f8a58') + pinnate(210, 330, -20, 170, 6, '#7a9260') + pinnate(200, 320, -100, 130, 5, '#c08a4a');
    s += vstem(bezPts([200, 380], [200, 330], [200, 290], [200, 250], 10), 4, 2.5, '#7a5a40');
    for (let i = 0; i < 34; i++) { const a = r(0, Math.PI * 2), d = Math.sqrt(r(0, 1)) * 52; const x = 200 + Math.cos(a) * d, y = 225 + Math.sin(a) * d * 0.7; s += line([200, 250], [x, y], '#8a6a4a', 0.6, 0.4); s += vberry(x, y, r(6, 7.5), pick(['#c4552f', '#b94a2e', '#cc6236']), { calyx: 'star', ca: -90 }); }
    add('rowan', 'Mountain ash berries', 'Fall', 400, 400, fit(s, 400, 400, 0.9, -6, 0), V());
  })();
  seed(523);
  (() => {
    // highbush cranberry: three-lobed leaves turning, a hanging cluster of glossy red fruit
    const st = S.bez([200, 392], [195, 300], [205, 220], [200, 150], 30);
    let s = S.twig(st, 4.5, 2.5, '#8a5f48', { marks: 6 });
    const lo = { teeth: 22, tooth: 0.035, petiole: 26, petioleColor: '#8a5a48' };
    s += S.leafOn(st, 0.38, -1, 122, S.SHAPES.viburnum, '#a9543f', { ...lo, spread: 60, edgeColor: '#7a3a34' });
    s += S.leafOn(st, 0.4, 1, 112, S.SHAPES.viburnum, '#b9763f', { ...lo, spread: 62, edgeColor: '#8a4632' });
    s += S.lobedLeaf(200, 152, 4, 92, S.SHAPES.viburnum, '#8f9a58', { teeth: 22, tooth: 0.035, edgeColor: '#a9543f' });
    const pts = []; for (let i = 0; i < 16; i++) { const a = r(0, Math.PI * 2), d = Math.sqrt(r(0, 1)) * 34; pts.push([206 + Math.cos(a) * d, 236 + Math.sin(a) * d * 0.8]); }
    pts.forEach((q) => { s += S.hair([[201, 196], [(201 + q[0]) / 2 + r(-3, 3), (196 + q[1]) / 2], q], { w: 0.5, a: 0.6, color: '#8a5a48' }); });
    pts.sort((a, b) => a[1] - b[1]).forEach((q) => { s += vberry(q[0], q[1], r(8, 10), pick(['#b33a34', '#c2473a']), { calyx: 'tip' }); });
    add('highbush-cranberry', 'Highbush cranberry', 'Fall', 400, 400, s, V());
  })();
  seed(524);
  (() => {
    let s = '';
    const main = bezPts([40, 300], [110, 240], [200, 200], [330, 150], 30);
    s += vstem(main, 3.5, 1.5, '#7a5a44');
    for (let i = 1; i < 16; i++) { const t = i / 16.5, [x, y] = at(main, t); const sd = i % 2 ? -1 : 1; s += vleaf(x, y, angleAt(main, t) + sd * r(45, 70), r(24, 30), 10, pick(['#3f5e48', '#4a6a50', '#36543f']), { kind: 'obovate', veins: 2, under: '#7f9a78', halfA: 0.4 }); }
    [[0.86, 0], [0.92, 14], [0.8, 16], [0.95, -10], [0.88, -14], [0.98, 6]].forEach(([t, dy]) => { const [x, y] = at(main, t); s += vberry(x + r(-6, 6), y + dy + 12, r(8, 9.5), pick(['#b23c36', '#c24a3e']), { calyx: 'crown' }); });
    add('lingonberry', 'Lingonberry', 'Fall', 380, 330, s, V());
  })();
  seed(525);
  (() => {
    let s = '';
    const main = [[40, 320], [110, 270], [150, 285], [210, 220], [250, 236], [320, 160], [360, 140]];
    s += vstem(sampleCR(main, false, 6), 4, 1.6, '#8a5a48');
    for (let i = 1; i < 6; i++) { const [x, y] = main[i]; for (const sd of [-1, 1]) s += vleaf(x, y, -90 + sd * r(40, 80) + (i % 2 ? 20 : -20), r(42, 54), 17, pick(['#7f9a62', '#8aa36a', '#a37a5a']), { kind: 'elliptic', veins: 4, tipColor: '#a85a48' }); }
    [[150, 300], [166, 312], [140, 318], [250, 252], [262, 266], [238, 266], [320, 178]].forEach(([x, y]) => { s += vberry(x, y, r(10, 12), pick(['#4c5f8c', '#55688f', '#4a557e']), { bloom: 0.3, calyx: 'crown', ca: r(-100, -60) }); });
    add('blueberry', 'Blueberry branch', 'Summer', 400, 360, s, V());
  })();
  seed(526);
  (() => {
    let s = '';
    const main = bezPts([30, 300], [130, 260], [230, 220], [380, 120], 40);
    s += vstem(main, 4.5, 2, '#7a4a3a');
    for (let i = 2; i < 40; i += 3) { const p = main[i], a = angleAt(main, i / 40) + pick([-1, 1]) * 70; s += needle(p[0], p[1], a, 6, 2.2, '#8a5040', { inkA: 0.4 }); }
    const hip = (x, y, d) => { let o = `<g transform="translate(${f(x)},${f(y)}) rotate(${f(d)})">`; o += line([0, -26], [0, -46], '#6a4a3a', 2, 0.9); o += `<ellipse cx="0" cy="0" rx="15" ry="22" fill="${radial([[0, '#d0703f'], [0.6, '#b9512f'], [1, '#8a3426']], -5, -7, 26)}" filter="${fid(15)}"/><ellipse cx="0" cy="0" rx="15" ry="22" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".6"/><ellipse cx="-5" cy="-8" rx="4" ry="6" fill="#fff" fill-opacity=".28"/>`; for (let k = 0; k < 5; k++) { const a = (-90 + (k - 2) * 22) * D2R; o += curve([[0, 21], [Math.cos(a + Math.PI) * 6, 26 + k], [Math.cos(a + Math.PI) * 12, 32 + r(0, 4)]], '#4a3628', 1.2, 0.8); } return o + '</g>'; };
    s += hip(150, 290, 170) + hip(185, 282, 195) + hip(300, 190, 160);
    [[0.2, -1], [0.55, 1], [0.8, -1]].forEach(([t, sd]) => { const [x, y] = at(main, t); s += vleaf(x, y, angleAt(main, t) + sd * 50, 44, 13, pick(['#a8964f', '#9c8a48', '#b08a4a']), { kind: 'elliptic', teeth: 10, tooth: 0.15, veins: 4 }); });
    add('rose-hips', 'Rose hips', 'Fall', 400, 360, s, V());
  })();

  // ================================================================== WILDFLOWERS
  seed(540);
  (() => {
    // wild rose (prickly rose)
    let s = '';
    s += vstem(bezPts([210, 470], [200, 380], [190, 300], [195, 230], 20), 5, 3.5, '#7a5a44');
    for (let k = 0; k < 7; k++) s += needle(r(192, 205), r(260, 450), pick([200, -20]) + r(-20, 20), 6, 2, '#8a5a48');
    const leafset = (x, y, ang) => { let o = ''; const pts = bezPts([x, y], [x + Math.cos(ang * D2R) * 30, y + Math.sin(ang * D2R) * 30], [x + Math.cos(ang * D2R) * 60, y + Math.sin(ang * D2R) * 60], [x + Math.cos(ang * D2R) * 90, y + Math.sin(ang * D2R) * 90], 20); o += vstem(pts, 1.6, 0.8, '#7a7a50'); [0.3, 0.6].forEach((t) => { const p = at(pts, t); for (const sd of [-1, 1]) o += vleaf(p[0], p[1], angleAt(pts, t) + sd * 55, 32, 11, '#6f8a5a', { kind: 'elliptic', teeth: 9, tooth: 0.14, veins: 4 }); }); const e = at(pts, 1); return o + vleaf(e[0], e[1], ang, 34, 12, '#6f8a5a', { kind: 'elliptic', teeth: 9, tooth: 0.14, veins: 4 }); };
    s += leafset(197, 380, -150) + leafset(200, 330, -30) + leafset(198, 290, 200);
    s += vflower(195, 175, 82, { n: 5, color: '#d39aa0', base: '#f3e2dc', tip: '#c98490', w: 0.55, notch: 0.08, kind: 'spoon', center: 'stamens', ns: 48, cr: 0.27, streaks: 4 });
    s += vbud(300, 250, -60, 40, 18, '#c97f8a');
    s += vstem(bezPts([200, 300], [240, 290], [270, 275], [295, 255], 10), 2, 1.2, '#7a5a44');
    add('wild-rose', 'Wild rose', 'Summer', 400, 480, s, V());
  })();
  seed(541);
  (() => {
    // cloudberry: lobed leaf, white flower, amber berry
    let s = '';
    s += vstem(bezPts([120, 420], [118, 360], [126, 300], [130, 250], 12), 3, 2, '#7a7050');
    s += vstem(bezPts([250, 420], [255, 360], [262, 300], [270, 250], 12), 3, 2, '#7a7050');
    const lobes = [{ a: 0, len: 1 }, { a: -50, len: 0.92 }, { a: 50, len: 0.92 }, { a: -100, len: 0.75 }, { a: 100, len: 0.75 }];
    s += S.lobedLeaf(186, 398, -8, 122, S.SHAPES.cloudberry, '#7d9a62', { petiole: 24, teeth: 44, tooth: 0.022, roundTeeth: true });
    s += vflower(130, 200, 52, { n: 5, color: '#f3eee2', base: '#f7f3ea', tip: '#e7dfcf', w: 0.6, kind: 'round', center: 'stamens', ns: 30, cr: 0.26, line: '#9a9080', streak: '#b8ae9a' });
    let b = '';
    for (let i = 0; i < 22; i++) { const a = i * 2.39996, d = Math.sqrt(i / 22) * 22; b += vberry(270 + Math.cos(a) * d, 225 + Math.sin(a) * d, 8.5, pick(['#d8954a', '#e0a35a', '#cc8a3e']), { shine: true }); }
    s += b + vleaf(270, 252, 150, 22, 6, '#7a8a50', { veins: 0 }) + vleaf(270, 252, 30, 22, 6, '#7a8a50', { veins: 0 });
    add('cloudberry', 'Cloudberry', 'Summer', 400, 430, s, V());
  })();
  seed(542);
  (() => {
    // bunchberry (dwarf dogwood)
    let s = '';
    s += vstem([[200, 420], [200, 260]], 3.5, 2.5, '#7a6a48');
    for (let i = 0; i < 6; i++) s += vleaf(200, 262, i * 60 + 30 + r(-6, 6), r(92, 108), 34, pick(['#5f7f55', '#6b8a5c', '#57774e']), { kind: 'elliptic', veins: 5, veinFwd: 0.42 });
    for (let i = 0; i < 4; i++) s += vpetal(200, 248, -45 + i * 90 + r(-5, 5), 66, 23, '#f1ede2', { kind: 'ovate', base: '#e8ecd8', tip: '#efe6d6', streaks: 3, line: '#9a9488', streak: '#c2bca8' });
    for (let i = 0; i < 12; i++) { const a = r(0, Math.PI * 2), d = r(0, 9); s += `<circle cx="${f(200 + Math.cos(a) * d)}" cy="${f(248 + Math.sin(a) * d)}" r="2.4" fill="${pick(['#6f7a4a', '#8a8a50', '#4a5a3a'])}"/>`; }
    add('bunchberry', 'Bunchberry', 'Summer', 400, 430, s, V());
  })();
  seed(543);
  (() => {
    // Labrador tea
    let s = '';
    const main = bezPts([200, 470], [195, 360], [205, 240], [200, 150], 30);
    s += vstem(main, 4, 2, '#7a5a40');
    for (let i = 2; i < 12; i++) { const t = i / 13, [x, y] = at(main, t); s += vleaf(x, y, -90 + (i % 2 ? -1 : 1) * r(40, 62), r(55, 72), 7, pick(['#4f6a4a', '#5a744f']), { kind: 'linear', veins: 0, under: '#a8754a', halfA: 0.55 }); }
    for (let i = 0; i < 26; i++) { const a = r(-Math.PI, 0), d = Math.sqrt(r(0, 1)) * 50; const x = 200 + Math.cos(a) * d * 1.1, y = 150 + Math.sin(a) * d * 0.7; s += line([200, 158], [x, y], '#8a7a5a', 0.5, 0.4); s += vflower(x, y, 9, { n: 5, color: '#f4efe2', base: '#f7f2e8', w: 0.6, kind: 'round', center: 'eye', cc: '#e9dfb2', cc2: '#c9b46a', cr: 0.3, streaks: 0, line: '#a09a8c', rot: r(0, 72) }); }
    add('labrador-tea', 'Labrador tea', 'Summer', 400, 480, s, V());
  })();
  seed(544);
  (() => {
    // lupine spike with palmate leaves
    let s = '';
    const spike = (x, h, lean) => {
      let o = '';
      const st = bezPts([x, 470], [x, 470 - h * 0.4], [x + lean, 470 - h * 0.7], [x + lean * 1.2, 470 - h], 40);
      o += vstem(st, 4, 2, '#6f8050');
      for (let k = 14; k < 40; k++) {
        const t = (k - 14) / 26, p = at(st, k / 40), a = angleAt(st, k / 40);
        const sz = 13 * (1 - t * 0.5);
        const col = t > 0.82 ? '#9a98b8' : shade('#6a74b8', t * 0.1, -t * 0.1, 0.03);
        for (const sd of [-1, 1]) { if (r(0, 1) < 0.15) continue; const px = p[0] + sd * sz * 0.9, py = p[1] + r(-2, 2); o += vpetal(px, py, a + 180 + sd * 70, sz * 1.2, sz * 0.75, col, { kind: 'round', base: lighter(col, 0.12), streaks: 1, lineA: 0.45 }); if (t < 0.7) o += `<ellipse cx="${f(px - sd * 2)}" cy="${f(py - 2)}" rx="${f(sz * 0.35)}" ry="${f(sz * 0.22)}" fill="#efeef2" fill-opacity=".75"/>`; }
      }
      return o;
    };
    s += spike(150, 380, -12) + spike(250, 330, 14);
    const pal = (x, y, R) => { let o = vstem([[x, 470], [x, y]], 2.4, 1.6, '#6f8050'); for (let i = 0; i < 9; i++) o += vleaf(x, y, -90 + (i - 4) * 32, R, R * 0.14, pick(['#6f8a62', '#7b9468']), { kind: 'lance', veins: 0, inkA: 0.45 }); return o; };
    s += pal(110, 400, 58) + pal(285, 410, 52) + pal(200, 430, 46);
    add('lupine', 'Lupine', 'Summer', 400, 480, s, V());
  })();
  seed(545);
  (() => {
    // fireweed, vintage
    let s = '';
    const fw = (x, h, lean) => {
      let o = '';
      const st = bezPts([x, 480], [x, 480 - h * 0.4], [x + lean, 480 - h * 0.7], [x + lean * 1.3, 480 - h], 50);
      o += vstem(st, 4.5, 1.8, '#8a6466');
      for (let k = 5; k < 26; k += 2) { const p = at(st, k / 50); o += vleaf(p[0], p[1], angleAt(st, k / 50) + ((k / 2) % 2 ? -62 : 62), r(50, 66) * (1 - k / 60), 7, pick(['#6f8a5e', '#7b9466']), { kind: 'lance', veins: 3 }); }
      for (let k = 26; k < 49; k++) {
        const p = at(st, k / 50), t = (k - 26) / 23, sd = k % 2 ? -1 : 1;
        if (t < 0.7) { const fx = p[0] + sd * 15, fy = p[1] + 4; o += line(p, [fx, fy], '#8a6466', 1, 0.6); o += vflower(fx, fy, 13, { n: 4, color: '#b86f95', base: '#c98aa8', w: 0.62, kind: 'spoon', center: 'eye', cc: '#e9d6e0', cc2: '#a85a80', cr: 0.18, streaks: 2, rot: 45 + r(-10, 10), squash: 0.8, tilt: sd * 20 }); }
        else o += vpetal(p[0] + sd * 4, p[1], sd > 0 ? -20 : 200, 9, 3.5, '#8a4f6e', { kind: 'ovate', streaks: 0 });
      }
      return o;
    };
    s += fw(140, 400, -14) + fw(240, 440, 10);
    add('fireweed-v', 'Fireweed', 'Summer', 380, 480, s, V());
  })();
  seed(546);
  (() => {
    // iris
    let s = '';
    for (const [x, d, L] of [[160, -100, 330], [215, -80, 300], [185, -95, 380], [240, -70, 250]]) s += vleaf(x, 480, d, L, 11, pick(['#6f8a68', '#7a9470']), { kind: 'linear', veins: 0, inkA: 0.45 });
    s += vstem(bezPts([200, 480], [200, 380], [198, 280], [200, 200], 20), 5, 4, '#6f8a5e');
    const c = '#7c6fa8';
    s += vpetal(200, 176, -100, 92, 22, '#6f63a0', { kind: 'spoon', base: '#a89ac8', streaks: 4, bend: 0.05 });
    s += vpetal(200, 176, -60, 84, 20, '#7468a6', { kind: 'spoon', base: '#a89ac8', streaks: 4, bend: 0.06 });
    s += vpetal(200, 176, -128, 84, 20, '#7468a6', { kind: 'spoon', base: '#a89ac8', streaks: 4, bend: -0.06 });
    for (const [d, b] of [[25, 0.12], [155, -0.12], [92, 0]]) {
      s += vpetal(200, 182, d, 104, 30, c, { kind: 'spoon', base: '#d8c98a', mid: 0.35, tip: '#665a96', streaks: 5, bend: b, streak: '#4a3f70', streakA: 0.4 });
      const a = d * D2R; s += `<ellipse cx="${f(200 + Math.cos(a) * 34)}" cy="${f(182 + Math.sin(a) * 34)}" rx="13" ry="4" transform="rotate(${f(d)} ${f(200 + Math.cos(a) * 34)} ${f(182 + Math.sin(a) * 34)})" fill="#e3cf7a" fill-opacity=".8"/>`;
    }
    s += vbud(285, 270, -60, 54, 14, '#6f63a0');
    s += vstem(bezPts([200, 330], [240, 320], [265, 300], [282, 272], 10), 2.4, 1.6, '#6f8a5e');
    add('iris', 'Wild iris', 'Summer', 400, 480, s, V());
  })();
  seed(547);
  (() => {
    // forget-me-not sprig
    let s = '';
    const st = bezPts([120, 470], [140, 360], [200, 250], [260, 170], 30);
    s += vstem(st, 3.5, 1.8, '#6f8a5e');
    for (let k = 3; k < 22; k += 3) { const p = at(st, k / 30); s += vleaf(p[0], p[1], angleAt(st, k / 30) + ((k / 3) % 2 ? -50 : 50), 54 * (1 - k / 50), 12, '#7b9468', { kind: 'elliptic', veins: 3 }); }
    const top = at(st, 1);
    for (let i = 0; i < 14; i++) { const a = -150 + i * 22 + r(-6, 6), d = 22 + i * 4.4; const x = top[0] + Math.cos(a * D2R) * d, y = top[1] + Math.sin(a * D2R) * d * 0.8 - 10; s += line(top, [x, y], '#6f8a5e', 0.7, 0.5); if (i < 3) s += vberry(x, y, 3.5, '#c88aa8', { shine: false }); else s += vflower(x, y, 15 + r(-1, 2), { n: 5, color: '#7f9cc8', base: '#9db4d8', w: 0.62, kind: 'round', center: 'eye', cc: '#f3ecc4', cc2: '#d6b04a', cr: 0.3, streaks: 0, rot: r(0, 72) }); }
    add('forget-me-not-v', 'Forget-me-not sprig', 'Summer', 380, 480, s, V());
  })();
  seed(548);
  (() => {
    // chamomile
    let s = '';
    const ferny = (x, y, ang, L) => { let o = ''; const pts = bezPts([x, y], [x + Math.cos(ang * D2R) * L * 0.4, y + Math.sin(ang * D2R) * L * 0.4], [x + Math.cos((ang + 10) * D2R) * L * 0.7, y + Math.sin((ang + 10) * D2R) * L * 0.7], [x + Math.cos((ang + 14) * D2R) * L, y + Math.sin((ang + 14) * D2R) * L], 16); o += curve(pts, '#7b9468', 1.2, 0.9); pts.forEach((p, i) => { if (i % 2 || i === 0) return; const a = angleAt(pts, i / 16); for (const sd of [-1, 1]) { const q = [p[0] + Math.cos((a + sd * 50) * D2R) * 9, p[1] + Math.sin((a + sd * 50) * D2R) * 9]; o += line(p, q, '#7b9468', 0.9, 0.85); o += line(q, [q[0] + Math.cos((a + sd * 20) * D2R) * 4, q[1] + Math.sin((a + sd * 20) * D2R) * 4], '#7b9468', 0.7, 0.8); } }); return o; };
    const heads = [[140, 170, 46], [250, 140, 40], [200, 250, 34]];
    heads.forEach(([x, y]) => { s += vstem(bezPts([200, 470], [200, 400], [x, y + 120], [x, y], 20), 2.6, 1.6, '#7b9468'); });
    for (let k = 0; k < 6; k++) s += ferny(200 + r(-30, 30), 470 - r(40, 200), -90 + r(-70, 70), r(50, 80));
    heads.forEach(([x, y, R]) => { s += vflower(x, y, R, { n: 18, color: '#f4f0e4', base: '#ece8da', tip: '#f6f2e8', w: 0.17, kind: 'obovate', notch: 0.06, center: 'dome', cc: '#d9b04a', cr: 0.3, dots: 60, streaks: 1, line: '#9a9488', streak: '#c2bca8', squash: 0.86 }); });
    add('chamomile', 'Chamomile', 'Summer', 400, 480, s, V());
  })();
  seed(549);
  (() => {
    // yarrow
    let s = '';
    const st = bezPts([200, 480], [196, 380], [204, 280], [200, 190], 20);
    s += vstem(st, 3.5, 2, '#7b8a62');
    const ferny = (p, ang, L) => { let o = ''; for (let k = 0; k < 14; k++) { const t = k / 14; const q = [p[0] + Math.cos(ang * D2R) * L * t, p[1] + Math.sin(ang * D2R) * L * t]; for (const sd of [-1, 1]) o += line(q, [q[0] + Math.cos((ang + sd * 70) * D2R) * 8 * (1 - t * 0.5), q[1] + Math.sin((ang + sd * 70) * D2R) * 8 * (1 - t * 0.5)], '#6f8a5e', 0.9, 0.85); } return o + line(p, [p[0] + Math.cos(ang * D2R) * L, p[1] + Math.sin(ang * D2R) * L], '#6f8a5e', 1.1, 0.9); };
    [[0.15, -140, 80], [0.25, -40, 75], [0.45, -150, 60], [0.55, -30, 62]].forEach(([t, a, L]) => { s += ferny(at(st, t), a, L); });
    const pts = [[200, 190], [160, 170], [240, 168], [190, 160], [215, 175]];
    for (let i = 0; i < 55; i++) { const a = r(-Math.PI, 0), d = Math.sqrt(r(0, 1)) * 84; const x = 200 + Math.cos(a) * d * 1.1, y = 150 + Math.sin(a) * d * 0.4 + r(-4, 4); s += line(pick(pts), [x, y], '#7b8a62', 0.5, 0.35); s += vflower(x, y, 8.5, { n: 5, color: '#f1ead8', base: '#ece6d0', w: 0.7, kind: 'round', center: 'eye', cc: '#e6d9a8', cc2: '#bfae6a', cr: 0.35, streaks: 0, line: '#9a9080', rot: r(0, 72) }); }
    add('yarrow', 'Yarrow', 'Summer', 400, 480, s, V());
  })();
  seed(550);
  (() => {
    // poppy
    let s = '';
    s += vstem(bezPts([200, 480], [190, 380], [175, 270], [190, 200], 30), 4, 3, '#7f8a62');
    for (let i = 0; i < 30; i++) { const p = at(bezPts([200, 480], [190, 380], [175, 270], [190, 200], 30), r(0, 1)); s += line(p, [p[0] + pick([-4, 4]), p[1] - 2], '#7f8a62', 0.5, 0.6); }
    s += vstem(bezPts([200, 480], [250, 400], [290, 320], [285, 270], 20), 3, 2.2, '#7f8a62');
    s += `<g transform="translate(285,262) rotate(160)">` + vpetal(0, 0, 90, 40, 16, '#8a9a6a', { kind: 'ovate', streaks: 0 }) + vpetal(0, 0, 90, 30, 10, '#c97a5e', { kind: 'ovate', streaks: 2 }) + '</g>';
    s += vflower(190, 170, 84, { n: 4, color: '#d07a5e', base: '#c45a48', tip: '#dd9474', w: 0.75, kind: 'round', wavy: 0.08, center: 'dark', cr: 0.24, ns: 50, streaks: 6, streak: '#a8483a', streakA: 0.3, squash: 0.9 });
    s += vleaf(195, 440, -150, 110, 22, '#8a9a78', { kind: 'lance', teeth: 6, tooth: 0.5, under: '#a5b296' });
    s += vleaf(205, 440, -30, 100, 20, '#8a9a78', { kind: 'lance', teeth: 6, tooth: 0.5, under: '#a5b296' });
    add('poppy', 'Poppy', 'Summer', 400, 480, s, V());
  })();
  seed(551);
  (() => {
    // peony
    let s = '';
    s += vstem(bezPts([200, 480], [196, 400], [204, 320], [200, 250], 20), 5, 4, '#6f7a50');
    [[-150, 90], [-30, 90], [-160, 70], [-20, 72]].forEach(([d, L], i) => { const y = 420 - i * 30; s += vleaf(200, y, d, L, 18, pick(['#5f7a52', '#6b8458']), { kind: 'lance', veins: 5 }); s += vleaf(200, y, d + (d < -90 ? 30 : -30), L * 0.7, 14, '#6b8458', { kind: 'lance', veins: 4 }); });
    const cx = 200, cy = 190;
    for (let i = 0; i < 9; i++) s += vpetal(cx, cy + 12, -90 + (i - 4) * 26 + r(-5, 5), r(86, 98), 46, '#d9a3a6', { kind: 'round', base: '#c98a90', tip: '#e9c3c2', streaks: 4, wavy: 0.04 });
    for (let i = 0; i < 8; i++) s += vpetal(cx + r(-16, 16), cy + 30, -90 + (i - 3.5) * 28 + r(-8, 8), r(56, 68), 34, '#dfaeb0', { kind: 'round', base: '#c98a90', tip: '#f0d0ce', streaks: 3, wavy: 0.05 });
    for (let i = 0; i < 7; i++) s += vpetal(cx + r(-10, 10), cy + 44, 90 + (i - 3) * 30 + r(-6, 6), r(38, 50), 30, '#e7bcbc', { kind: 'round', base: '#d39a9e', tip: '#f4dcd8', streaks: 3, wavy: 0.05 });
    s += vberry(320, 330, 22, '#c98a90', { shine: true }) + vleaf(320, 352, -60, 28, 8, '#6f8a5a', { veins: 0 }) + vleaf(320, 352, -120, 28, 8, '#6f8a5a', { veins: 0 });
    s += vstem(bezPts([202, 360], [250, 360], [300, 360], [318, 352], 10), 2.5, 2, '#6f7a50');
    add('peony', 'Peony', 'Spring', 400, 480, s, V());
  })();
  seed(552);
  (() => {
    let s = '';
    s += vstem(bezPts([200, 480], [196, 380], [204, 300], [200, 220], 20), 3.5, 2.5, '#6f7a50');
    for (let i = 0; i < 3; i++) s += vleaf(200, 330, -90 + (i - 1) * 110, 64, 16, '#6f8a5a', { kind: 'lance', teeth: 5, tooth: 0.5, veins: 3 });
    s += vflower(200, 180, 80, { n: 6, color: '#f2efe8', base: '#c9c5d8', mid: 0.3, tip: '#f5f2ec', w: 0.52, kind: 'round', center: 'dark', cr: 0.26, ns: 60, streaks: 5, line: '#8a8698', streak: '#a9a4bc', squash: 0.92 });
    add('anemone', 'Anemone', 'Spring', 400, 480, s, V());
  })();
  seed(553);
  (() => {
    // lily of the valley
    let s = '';
    s += vleaf(160, 470, -100, 270, 40, '#5f7f55', { kind: 'elliptic', veins: 0, inkA: 0.45 }) + vleaf(180, 470, -80, 240, 36, '#6b8a5c', { kind: 'elliptic', veins: 0, inkA: 0.45 });
    for (const [x, d] of [[140, -100], [195, -80]]) for (let k = 1; k < 6; k++) { const a = d * D2R; const p0 = [x + Math.cos(a) * 30, 470 + Math.sin(a) * 30]; s += curve([[x + (k - 3) * 3, 465], [p0[0] + (k - 3) * 6, p0[1] - 80], [x + Math.cos(a) * 240 + (k - 3) * 4, 470 + Math.sin(a) * 240]], INK, 0.4, 0.2); }
    const arc = bezPts([185, 470], [200, 280], [250, 120], [360, 110], 40);
    s += vstem(arc, 3, 1.4, '#6f8a5e');
    for (let k = 0; k < 8; k++) {
      const t = 0.42 + k * 0.075, p = at(arc, t);
      const bx = p[0] + 4, by = p[1] + 34 - k * 2, sz = 28 - k * 1.8;
      s += curve([p, [p[0] + 4, p[1] + 8], [bx, by - sz * 0.8]], '#6f8a5e', 0.9, 0.9);
      const d = `M${f(bx - sz * 0.7)},${f(by)} C${f(bx - sz * 0.8)},${f(by - sz * 0.9)} ${f(bx + sz * 0.8)},${f(by - sz * 0.9)} ${f(bx + sz * 0.7)},${f(by)} Q${f(bx + sz * 0.55)},${f(by + sz * 0.35)} ${f(bx + sz * 0.3)},${f(by + sz * 0.12)} Q${f(bx)},${f(by + sz * 0.38)} ${f(bx - sz * 0.3)},${f(by + sz * 0.12)} Q${f(bx - sz * 0.55)},${f(by + sz * 0.35)} ${f(bx - sz * 0.7)},${f(by)}Z`;
      s += `<path d="${d}" fill="${radial([[0, '#fbf9f2'], [0.7, '#ece9dc'], [1, '#c9cbb8']], bx - sz * 0.3, by - sz * 0.5, sz * 1.3)}" filter="${fid(sz)}"/><path d="${d}" fill="none" stroke="#7a7d6a" stroke-opacity=".6" stroke-width=".5"/>`;
    }
    add('lily-of-the-valley', 'Lily of the valley', 'Spring', 400, 480, s, V());
  })();
  seed(554);
  (() => {
    // snowdrops
    let s = '';
    const drop = (x, h, lean) => {
      let o = '';
      o += vleaf(x - 4, 480, -96 + lean * 0.2, h * 0.75, 6, '#7a9a86', { kind: 'linear', veins: 0, inkA: 0.4, under: '#9fb5a6' }) + vleaf(x + 4, 480, -84 + lean * 0.2, h * 0.65, 6, '#7a9a86', { kind: 'linear', veins: 0, inkA: 0.4 });
      const st = bezPts([x, 480], [x, 480 - h * 0.6], [x + lean * 0.6, 480 - h], [x + lean, 480 - h + 14], 20);
      o += vstem(st, 2.4, 1.6, '#6f8a74');
      const e = at(st, 1);
      o += vpetal(e[0], e[1] - 6, -60, 14, 4, '#7f9a74', { kind: 'narrow', streaks: 0 });
      for (const d of [68, 98, 128]) o += vpetal(e[0], e[1], d, 58, 16, '#f4f2ec', { kind: 'elliptic', base: '#e8eadf', tip: '#f6f4ee', streaks: 2, line: '#8a8c80', streak: '#c0c2b4' });
      o += vpetal(e[0], e[1], 92, 34, 11, '#eef0e8', { kind: 'obovate', tip: '#8fae7a', streaks: 0, line: '#7a8a70' });
      return o;
    };
    s += drop(140, 360, 26) + drop(220, 400, 20) + drop(280, 320, 28);
    add('snowdrops', 'Snowdrops', 'Winter', 400, 480, s, V());
  })();
  seed(555);
  (() => {
    // crocus
    let s = '';
    const crocus = (x, h, col) => {
      let o = '';
      for (const d of [-98, -84, -110, -72]) o += vleaf(x + r(-4, 4), 480, d, h * r(0.7, 0.95), 4, '#6f8a5a', { kind: 'linear', veins: 0, inkA: 0.4, under: '#e8ecdc', halfA: 0.3 });
      o += vstem([[x, 480], [x, 480 - h * 0.55]], 4, 3.5, '#e9e4d2');
      const cy = 480 - h * 0.55;
      o += vpetal(x - 2, cy, -100, 78, 24, col, { kind: 'spoon', base: '#e8e0e8', mid: 0.3, streaks: 5, streak: darker(col, 0.3), streakA: 0.4 });
      o += vpetal(x + 2, cy, -78, 78, 24, col, { kind: 'spoon', base: '#e8e0e8', mid: 0.3, streaks: 5, streak: darker(col, 0.3), streakA: 0.4 });
      o += line([x, cy - 30], [x + 2, cy - 70], '#d08a3a', 2.2, 0.9) + line([x + 2, cy - 70], [x - 4, cy - 78], '#d08a3a', 2.4, 0.9) + line([x + 2, cy - 70], [x + 7, cy - 77], '#d08a3a', 2.4, 0.9);
      o += vpetal(x, cy, -90, 82, 26, darker(col, 0.04), { kind: 'spoon', base: '#efe8ee', mid: 0.3, streaks: 6, streak: darker(col, 0.32), streakA: 0.45 });
      return o;
    };
    s += crocus(130, 300, '#9a86bb') + crocus(215, 340, '#8f7ab0') + crocus(290, 280, '#e8e2ea');
    add('crocus', 'Crocus', 'Spring', 400, 480, s, V());
  })();
  seed(556);
  (() => {
    // daffodil
    let s = '';
    for (const [d, L] of [[-100, 330], [-80, 300], [-92, 260]]) s += vleaf(200 + r(-8, 8), 480, d, L, 9, '#7a9468', { kind: 'linear', veins: 0, inkA: 0.42, under: '#9fb08a' });
    const st = bezPts([200, 480], [198, 360], [205, 250], [230, 205], 20);
    s += vstem(st, 4, 3.5, '#7a9468');
    s += vpetal(232, 205, -70, 30, 8, '#c9b98a', { kind: 'lance', streaks: 2 });
    const cx = 252, cy = 200;
    s += `<g transform="translate(${cx},${cy}) rotate(-25) scale(1,0.9)">`;
    for (let i = 0; i < 6; i++) s += vpetal(0, 0, i * 60 + 30, 70, 28, '#ecdca0', { kind: 'ovate', base: '#e4cf86', tip: '#f2e6bc', streaks: 3, line: '#a8925a' });
    s += `<ellipse cx="0" cy="0" rx="26" ry="26" fill="${radial([[0, '#b88a3a'], [0.4, '#d8a948'], [1, '#e7c066']], 0, 0, 28)}" filter="${fid(26)}"/>`;
    let rim = []; for (let k = 0; k <= 36; k++) { const a = (k / 36) * Math.PI * 2; const rr = 26 + Math.sin(k * 3.1) * 2.2; rim.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
    s += `<path d="${smooth(rim)}" fill="none" stroke="#a8803a" stroke-opacity=".7" stroke-width="1.4"/>`;
    for (let k = 0; k < 6; k++) { const a = r(0, Math.PI * 2); s += line([0, 0], [Math.cos(a) * 8, Math.sin(a) * 8], '#8a6a2a', 1, 0.6); }
    s += '</g>';
    add('daffodil', 'Daffodil', 'Spring', 400, 480, s, V());
  })();
  seed(557);
  add('tulip-striped', 'Striped tulip', 'Spring', 400, 480, S.tulip(196, 478, 336, '#c97a72', 8, { base: '#ead9b4', L: 116 }), V());
  seed(558);
  (() => {
    // pussy willow
    let s = '';
    const main = bezPts([60, 470], [120, 330], [180, 200], [250, 30], 50);
    s += vstem(main, 5, 1.6, '#6a3f34');
    for (let i = 1; i < 9; i++) {
      const t = i / 9.3, p = at(main, t), sd = i % 2 ? -1 : 1, a = angleAt(main, t) + sd * 30;
      const cx = p[0] + Math.cos(a * D2R) * 16, cy = p[1] + Math.sin(a * D2R) * 16, L = 22 * (1 - t * 0.3), W = 11 * (1 - t * 0.3);
      s += `<g transform="translate(${f(cx)},${f(cy)}) rotate(${f(a)})">`;
      s += `<ellipse rx="${f(L)}" ry="${f(W)}" fill="${radial([[0, '#f4f2ee'], [0.6, '#d9d6cf'], [1, '#a9a49b']], -L * 0.2, -W * 0.3, L * 1.1)}" filter="${fid(W)}"/>`;
      for (let k = 0; k < 40; k++) { const q = r(0, Math.PI * 2); const x0 = Math.cos(q) * L * r(0.3, 0.95), y0 = Math.sin(q) * W * r(0.3, 0.95); s += line([x0, y0], [x0 + Math.cos(q) * 3, y0 + Math.sin(q) * 3], pick(['#ffffff', '#c9c5bc', '#e8e6e0']), 0.6, 0.6); }
      s += `<path d="M${f(-L * 0.95)},${f(-W * 0.6)} Q${f(-L * 1.25)},0 ${f(-L * 0.95)},${f(W * 0.6)} Q${f(-L * 0.75)},0 ${f(-L * 0.95)},${f(-W * 0.6)}Z" fill="#7a3f30" fill-opacity=".9"/></g>`;
    }
    add('pussy-willow', 'Pussy willow', 'Spring', 320, 480, s, V());
  })();
  seed(559);
  (() => {
    // dandelion clock
    let s = '';
    s += vstem(bezPts([200, 480], [196, 380], [210, 280], [200, 198], 20), 3.6, 2.8, '#8a9a6a');
    const seedHead = (x, y, ang, L) => { const a = ang * D2R; const e = [x + Math.cos(a) * L, y + Math.sin(a) * L]; let o = line([x, y], e, '#9a9488', 0.5, 0.7); for (let k = 0; k < 12; k++) { const b = a + (k - 5.5) * 0.18; o += line(e, [e[0] + Math.cos(b) * 13, e[1] + Math.sin(b) * 13], '#b9b4a8', 0.35, 0.65); } return o + `<ellipse cx="${f(x + Math.cos(a) * 3)}" cy="${f(y + Math.sin(a) * 3)}" rx="2.4" ry="1.2" transform="rotate(${f(ang)} ${f(x + Math.cos(a) * 3)} ${f(y + Math.sin(a) * 3)})" fill="#8a6a4a"/>`; };
    for (let i = 0; i < 110; i++) { const a = i * 137.5, inc = Math.acos(1 - 2 * ((i + 0.5) / 110)); const sx = Math.sin(inc); s += seedHead(200 + Math.cos(a * D2R) * sx * 8, 190 + Math.sin(a * D2R) * sx * 8, a, 50 + sx * 16); }
    s += `<circle cx="200" cy="190" r="9" fill="#c9b98a"/>`;
    s += seedHead(330, 70, -40, 40) + seedHead(360, 120, -70, 36);
    add('dandelion-clock', 'Dandelion clock', 'Summer', 400, 480, s, V());
  })();
  seed(560);
  (() => {
    // thistle
    let s = '';
    s += vstem(bezPts([200, 480], [198, 380], [204, 300], [200, 240], 20), 5, 4, '#7f8a62');
    s += vleaf(200, 420, -150, 120, 26, '#7a8a6a', { kind: 'lance', teeth: 7, tooth: 0.6, under: '#a9b29a' }) + vleaf(200, 380, -30, 110, 24, '#7a8a6a', { kind: 'lance', teeth: 7, tooth: 0.6, under: '#a9b29a' });
    for (let i = 0; i < 60; i++) { const a = (-90 + r(-70, 70)) * D2R, L = r(40, 70); s += line([200, 188], [200 + Math.cos(a) * L, 188 + Math.sin(a) * L], pick(['#a9789c', '#9a6a90', '#b88aaa', '#8a5a82']), 1.1, 0.8); }
    const d = 'M170,190 C168,240 186,262 200,262 C214,262 232,240 230,190 Q200,178 170,190Z';
    s += `<path d="${d}" fill="${radial([[0, '#a8b080'], [1, '#6f7a50']], 195, 220, 50)}" filter="${fid(30)}"/>`;
    for (let k = 0; k < 40; k++) { const x = r(172, 228), y = r(194, 256); s += `<path d="M${f(x - 4)},${f(y)} L${f(x)},${f(y - 5)} L${f(x + 4)},${f(y)}" fill="none" stroke="#4f5a3a" stroke-width=".6" stroke-opacity=".6"/>`; }
    s += `${S.inkD(d)}`;
    add('thistle', 'Thistle', 'Summer', 400, 480, s, V());
  })();
  seed(561);
  (() => {
    // oats and grasses
    let s = '';
    for (let st = 0; st < 4; st++) {
      const x = 140 + st * 40, lean = r(-40, 60);
      const pts = bezPts([x, 480], [x, 360], [x + lean * 0.6, 200], [x + lean, 70 + st * 20], 40);
      s += curve(pts, pick(['#b9a46a', '#a8955e']), 1.8, 0.95);
      for (let k = 18; k < 40; k += 3) { const p = at(pts, k / 40); const sd = (k / 3) % 2 ? -1 : 1; const q = [p[0] + sd * r(12, 22), p[1] + r(14, 24)]; s += curve([p, [p[0] + sd * 8, p[1] + 2], q], '#a8955e', 0.6, 0.8); s += vpetal(q[0], q[1], 90 + sd * r(5, 20), 22, 5, pick(['#cdb97f', '#c4ad70', '#d6c38c']), { kind: 'lance', streaks: 2 }); }
      s += vleaf(x, 478, -90 + (st < 2 ? -1 : 1) * r(8, 26), r(96, 130), 4.5, '#b9a46a', { kind: 'linear', veins: 0, inkA: 0.35, bend: st < 2 ? -0.16 : 0.16 });
    }
    add('oats', 'Oats and grasses', 'Fall', 400, 480, s, V());
  })();
  seed(562);
  (() => {
    // ginkgo leaves
    let s = '';
    const fan = (x, y, deg, R, col) => {
      let o = `<g transform="translate(${f(x)},${f(y)}) rotate(${f(deg)})">`;
      const pts = [[0, 0]];
      for (let k = 0; k <= 30; k++) { const a = (-145 + (k / 30) * 110) * D2R; const notch = Math.abs(k - 15) < 2 ? 0.86 : 1; const rr = R * notch * (1 + Math.sin(k * 2.2) * 0.03); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      const d = smooth(pts);
      o += `<path d="M0,0 L0,${f(R * 0.6)}" stroke="#8a7a4a" stroke-width="2" stroke-linecap="round"/>`;
      o += `<path d="${d}" fill="${radial([[0, darker(col, 0.05)], [1, lighter(col, 0.08)]], 0, 0, R)}" filter="${fid(R)}"/>`;
      for (let k = 0; k < 26; k++) { const a = (-142 + (k / 25) * 104) * D2R; o += line([0, -2], [Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97], darker(col, 0.2), 0.4, 0.4); }
      return o + `${S.inkD(d)}</g>`;
    };
    s += fan(150, 230, -20, 90, '#d2ad4f') + fan(260, 200, 25, 80, '#c9a44a') + fan(210, 300, 5, 70, '#a9a65a');
    add('ginkgo', 'Ginkgo leaves', 'Fall', 400, 400, s, V());
  })();
  seed(563);
  (() => {
    // paper birch in autumn: doubly toothed leaves, one seed catkin
    const main = S.bez([20, 122], [130, 102], [250, 112], [390, 80], 40);
    const p = S.ptAt(main, 0.42);
    let s = S.catkin(S.bez(p, [p[0] + 4, p[1] + 30], [p[0] - 4, p[1] + 60], [p[0] + 2, p[1] + 92], 24), 9.5, '#8a6a4a', { tip: 0.6 });
    s += S.twig(main, 3.6, 1.2, '#5c4636', { lent: true, marks: 18 });
    [[0.14, 1], [0.32, -1], [0.5, 1], [0.68, -1], [0.86, 1], [1, -1]].forEach(([t, sd], i) => { s += S.leafOn(main, t, sd, r(56, 66) * (i === 5 ? 0.8 : 1), S.SHAPES.birch, pick(['#c9a44a', '#d1b25c', '#b9a04a', '#a8a656']), { teeth: 36, tooth: 0.035, petiole: 11, petioleColor: '#7a6a44', spread: i === 5 ? 6 : undefined, edgeColor: pick(['#b98a3e', '#9a9a52']), edgeA: 0.4, blotch: { n: 3, color: '#8a5a34' } }); });
    add('birch-leaves', 'Birch leaves', 'Fall', 400, 240, fit(s, 400, 240, 0.84, -22, -4), V());
  })();
  seed(564);
  (() => {
    // red maple leaf with a pair of winged seeds
    let s = S.lobedLeaf(190, 268, -8, 236, S.SHAPES.redMaple, '#b5653a', { petiole: 84, petioleColor: '#8a3a2e', teeth: 46, tooth: 0.02, edgeColor: '#8a3a2e', blotch: { n: 5, color: '#c9953e' } });
    s += S.ink([[330, 262], [334, 280], [336, 292]], { w: 1.2, color: '#8a6a4a' }) + S.samara(336, 294, 58, 58, '#c2a468') + S.samara(334, 294, 122, 56, '#b99a62', { flip: true });
    add('maple-v', 'Red maple leaf and seeds', 'Fall', 400, 380, s, V());
    seed(565);
    s = S.lobedLeaf(132, 250, -28, 158, S.SHAPES.maple, '#c99a48', { petiole: 44, edgeColor: '#a86a34', blotch: { n: 4, color: '#a9543f' } })
      + S.lobedLeaf(282, 232, 24, 150, S.SHAPES.redMaple, '#a9543f', { petiole: 46, teeth: 44, tooth: 0.02, edgeColor: '#6f3a30' })
      + S.lobedLeaf(204, 346, 0, 112, S.SHAPES.maple, '#8f9a58', { petiole: 26, edgeColor: '#b5653a', edgeA: 0.7 });
    add('maple-trio', 'Maple leaves, trio', 'Fall', 400, 380, s, V());
  })();
  seed(566);
  (() => {
    // oak sprig with acorns
    const main = S.bez([40, 302], [140, 252], [240, 222], [366, 152], 30);
    let s = S.twig(main, 4.5, 1.6, '#6b4e36', { marks: 10 });
    s += S.leafOn(main, 0.3, -1, 128, S.SHAPES.oak, '#8f8a4a', { petiole: 8, spread: 62, edgeColor: '#a07a3f', edgeA: 0.5 });
    s += S.leafOn(main, 0.62, -1, 136, S.SHAPES.oak, '#a07a3f', { petiole: 8, spread: 40, edgeColor: '#7a4a2e', edgeA: 0.45 });
    s += S.leafOn(main, 1, 1, 104, S.SHAPES.oak, '#b5703f', { petiole: 6, spread: 10, edgeColor: '#7a4a2e', edgeA: 0.45 });
    const q = S.ptAt(main, 0.5);
    s += S.acorn(q[0] - 4, q[1] + 22, 10, 1.05) + S.acorn(q[0] + 24, q[1] + 16, -16, 0.95);
    add('oak-acorns', 'Oak and acorns', 'Fall', 400, 340, fit(s, 400, 340, 0.74, -40, 20), V());
  })();
  seed(567);
  (() => {
    // fern frond, lady fern
    let s = '';
    const rach = bezPts([60, 470], [130, 360], [220, 200], [330, 40], 80);
    s += vstem(rach, 4, 1, '#6d7f55');
    for (let k = 4; k < 78; k += 3) {
      const t = k / 80, p = at(rach, t), a = angleAt(rach, t);
      const L = 82 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95)) * (1 - t * 0.5) + 8;
      for (const sd of [-1, 1]) {
        const pa = a + sd * 62;
        const pin = [p, [p[0] + Math.cos(pa * D2R) * L * 0.5, p[1] + Math.sin(pa * D2R) * L * 0.5], [p[0] + Math.cos((pa - sd * 8) * D2R) * L, p[1] + Math.sin((pa - sd * 8) * D2R) * L]];
        const pp = sampleCR(pin, false, 6);
        s += curve(pin, '#6d7f55', 0.6, 0.6);
        const nn = Math.max(2, Math.round(L / 7));
        for (let j = 1; j <= nn; j++) { const q = pp[Math.min(pp.length - 1, Math.round((j / (nn + 0.5)) * (pp.length - 1)))]; const sz = 6.5 * (1 - j / (nn + 2)) * (L / 70 + 0.4); for (const s2 of [-1, 1]) s += vleaf(q[0], q[1], pa - sd * 8 + s2 * 55, sz * 1.6, sz * 0.55, pick(['#7d9a62', '#86a06a', '#6f8a58']), { kind: 'ovate', veins: 0, rib: false, inkA: 0.35 }); }
      }
    }
    add('fern-v', 'Fern frond', 'Botanical', 380, 480, s, V());
  })();

  // ================================================================== MUSHROOMS
  function grassBase(x0, x1, y) { let s = ''; for (let i = 0; i < 26; i++) { const x = r(x0, x1); const h = r(14, 40); s += vleaf(x, y + 4, -90 + r(-35, 35), h, 2.4, pick(['#7a9468', '#8aa070', '#6f8a5e']), { kind: 'linear', veins: 0, rib: false, inkA: 0.35 }); } for (let i = 0; i < 10; i++) s += `<ellipse cx="${f(r(x0, x1))}" cy="${f(y + r(-2, 4))}" rx="${f(r(6, 14))}" ry="${f(r(3, 6))}" fill="${pick(['#7f9a5e', '#6f8a52', '#94a66a'])}" filter="url(#wcM0)"/>`; return s; }
  seed(580);
  (() => {
    // fly agaric pair, muted
    let s = '';
    const shroom = (x, y, sc, tilt) => {
      let o = `<g transform="translate(${x},${y}) scale(${sc}) rotate(${tilt})">`;
      const stem = 'M-16,0 C-18,-60 -14,-120 -12,-150 L12,-150 C14,-120 18,-60 16,0 C22,8 22,18 0,20 C-22,18 -22,8 -16,0Z';
      o += `<path d="${stem}" fill="${grad([[0, '#d8d0bc'], [0.5, '#f1ece0'], [1, '#c9c0aa']], -18, 0, 18, 0)}" filter="${fid(16)}"/>${S.inkD(stem)}`;
      for (let k = 0; k < 8; k++) o += `<path d="M${f(r(-14, 4))},${f(r(-10, 12))} q5,-3 9,0" fill="none" stroke="#a89a80" stroke-width=".8" stroke-opacity=".7"/>`;
      o += `<path d="M-14,-104 Q0,-94 14,-104 L20,-92 Q0,-80 -20,-92Z" fill="#efe9dc" stroke="${INK}" stroke-opacity=".4" stroke-width=".5"/>`;
      o += `<ellipse cx="0" cy="-150" rx="74" ry="10" fill="#efe6d2" stroke="${INK}" stroke-opacity=".35" stroke-width=".5"/>`;
      for (let k = -14; k <= 14; k++) o += line([k * 4.8, -150], [k * 3.2, -146], '#a8987a', 0.5, 0.6);
      const cap = 'M-76,-150 C-80,-200 -40,-232 0,-232 C40,-232 80,-200 76,-150 Q0,-140 -76,-150Z';
      o += `<path d="${cap}" fill="${radial([[0, '#cc6a50'], [0.6, '#b4513f'], [1, '#8a3a30']], -20, -215, 100)}" filter="${fid(60)}"/>`;
      for (let k = 0; k < 26; k++) { const a = r(-160, -20) * D2R, d = r(0.15, 0.92); const wx = Math.cos(a) * 70 * d, wy = -158 + Math.sin(a) * 74 * d; o += `<ellipse cx="${f(wx)}" cy="${f(wy)}" rx="${f(r(3, 6))}" ry="${f(r(2, 4))}" fill="#efe6d2" fill-opacity=".92" stroke="${INK}" stroke-opacity=".3" stroke-width=".4"/>`; }
      o += `${S.inkD(cap)}`;
      return o + '</g>';
    };
    s += shroom(250, 450, 0.75, 6) + shroom(150, 460, 1, -4) + grassBase(40, 360, 462);
    add('fly-agaric', 'Red mushrooms', 'Fall', 400, 480, s, V());
  })();
  seed(581);
  (() => {
    let s = '';
    const chant = (x, y, sc, tilt) => {
      let o = `<g transform="translate(${x},${y}) scale(${sc}) rotate(${tilt})">`;
      const d = 'M-8,0 C-10,-30 -22,-60 -52,-84 C-40,-96 40,-96 52,-84 C22,-60 10,-30 8,0 Q0,4 -8,0Z';
      o += `<path d="${d}" fill="${grad([[0, '#c9933e'], [0.5, '#e0b05a'], [1, '#c48a3a']], -50, 0, 50, 0)}" filter="${fid(30)}"/>`;
      for (let k = -6; k <= 6; k++) o += curve([[k * 1.2, -4], [k * 3.5, -50], [k * 8, -82]], '#a8762e', 0.7, 0.55);
      let rim = []; for (let k = 0; k <= 20; k++) { const a = (k / 20) * Math.PI * 2; rim.push([Math.cos(a) * 52 + Math.sin(k * 2.7) * 2, -88 + Math.sin(a) * 10]); }
      o += `<path d="${smooth(rim)}" fill="${radial([[0, '#d9a44a'], [1, '#e9c070']], 0, -88, 52)}" filter="${fid(20)}"/>${S.inkD(smooth(rim))}`;
      return o + `${S.inkD(d)}</g>`;
    };
    s += chant(270, 440, 0.8, 12) + chant(130, 445, 0.9, -10) + chant(200, 455, 1.1, 0) + grassBase(50, 350, 456);
    add('chanterelles', 'Chanterelles', 'Fall', 400, 480, s, V());
  })();
  seed(582);
  (() => {
    let s = '';
    const bol = (x, y, sc, tilt) => {
      let o = `<g transform="translate(${x},${y}) scale(${sc}) rotate(${tilt})">`;
      const st = 'M-26,0 C-38,-30 -30,-70 -18,-100 L18,-100 C30,-70 38,-30 26,0 Q0,8 -26,0Z';
      o += `<path d="${st}" fill="${grad([[0, '#b9a07a'], [0.5, '#dcc9a2'], [1, '#a88e68']], -36, 0, 36, 0)}" filter="${fid(28)}"/>`;
      const cp = clipP(st);
      o += `<g clip-path="${cp}">`; for (let k = 0; k < 18; k++) { o += line([-40, -100 + k * 6], [40, -94 + k * 6], '#8a7050', 0.5, 0.35); o += line([-40 + k * 5, -100], [-30 + k * 5, 0], '#8a7050', 0.5, 0.25); } o += '</g>';
      o += `${S.inkD(st)}`;
      o += `<ellipse cx="0" cy="-100" rx="62" ry="9" fill="#d9c27a" stroke="${INK}" stroke-opacity=".35" stroke-width=".5"/>`;
      const cap = 'M-66,-100 C-70,-150 -30,-168 0,-168 C30,-168 70,-150 66,-100 Q0,-92 -66,-100Z';
      o += `<path d="${cap}" fill="${radial([[0, '#a87a52'], [0.65, '#8a5a3c'], [1, '#6a4430']], -18, -150, 80)}" filter="${fid(50)}"/>${S.inkD(cap)}`;
      o += `<ellipse cx="-20" cy="-148" rx="18" ry="7" fill="#fff" fill-opacity=".12"/>`;
      return o + '</g>';
    };
    s += bol(140, 450, 1, -6) + bol(265, 455, 0.72, 8) + grassBase(50, 350, 458);
    add('boletes', 'Brown mushrooms', 'Fall', 400, 480, s, V());
  })();

  // ================================================================== MOTHS
  const MOTHS = [
    ['moth-emperor', 'Emperor moth', () => ({
      fw: MOTH_FW, hw: MOTH_HW,
      fwo: { fill: ['#6f5244', '#9c7a6a', '#b89a84', '#c9ad94'], scales: 260, scaleCols: ['#8a6a58', '#c4a690', '#a8887a', '#e0cbb4'], fringe: ['#e7dcc8', '#7a6050'], nVeins: 8,
        art: (W) => wavy([[30, -60], [40, -20], [46, 20]], '#e9dcc4', 3.2, 0.85, 2, 5) + wavy([[26, -58], [36, -18], [42, 22]], '#5a4034', 1.4, 0.7, 2, 5) + wavy([[96, -70], [92, -30], [86, 20]], '#e9dcc4', 2.6, 0.8, 2.4, 7) + marginBand(W, '#8f7f72', 12, 0.55) + blob(118, -56, 12, 7, '#c4868a', 0.7, -20) + eyespot(66, -22, 12, ['#e8dcc4', '#2e2420', '#b77a6c', '#e9dfcc']) },
      hwo: { fill: ['#6f5244', '#a7836e', '#c2a088'], scales: 200, scaleCols: ['#8a6a58', '#c4a690', '#e0cbb4'], fringe: ['#e7dcc8', '#7a6050'],
        art: (W) => wavy([[12, 70], [50, 50], [94, 32]], '#e9dcc4', 3, 0.8, 2, 5) + marginBand(W, '#8f7f72', 12, 0.5) + eyespot(56, 40, 14, ['#e8dcc4', '#2e2420', '#c9a06a', '#3a2a22', '#efe6d6']) },
      body: { color: '#8a6a58', thorax: '#7a5c4a', len: 62, w: 11, ant: 48, antType: 'feather', antColor: '#6a5040', fur: 70 } })],
    ['moth-tiger', 'Tiger moth', () => ({
      fw: MOTH_FW, hw: MOTH_HW,
      fwo: { fill: ['#d9ccb0', '#e9dfc8', '#efe6d4'], scales: 200, scaleCols: ['#d9ccb0', '#f4ecdc', '#c9b99a'], fringe: ['#e9dfc8', '#8a6a50'],
        art: () => { let o = ''; [[22, -18, 12, 8], [48, -38, 14, 8], [78, -50, 13, 7], [104, -54, 10, 6], [40, 0, 14, 7], [70, -18, 13, 8], [98, -22, 12, 8], [66, 10, 12, 6], [96, 6, 10, 6], [116, -32, 7, 5]].forEach(([x, y, a, b]) => { o += blob(x, y, a, b, '#5e4232', 0.85, r(-30, 30)); o += blob(x + 1, y + 1, a * 0.7, b * 0.6, '#7a5a44', 0.6, r(-30, 30)); }); return o; } },
      hwo: { fill: ['#b9764a', '#d0905a', '#dca070'], scales: 180, scaleCols: ['#c4844e', '#e0aa7a', '#a86a44'], fringe: ['#e9d4b4', '#8a5a3a'],
        art: () => [[40, 30, 8], [66, 44, 9], [74, 64, 7], [44, 62, 8], [86, 34, 6]].map(([x, y, rr]) => blob(x, y, rr, rr * 0.8, '#3a2a24', 0.85)).join('') },
      body: { color: '#c98a5a', thorax: '#7a5a44', len: 58, w: 10, bands: '#3a2a24', ant: 44, antType: 'feather', antColor: '#4a3a2e', fur: 60 } })],
    ['moth-luna', 'Luna moth', () => ({
      fw: LUNA_FW, hw: LUNA_HW,
      fwo: { fill: ['#c9d8b4', '#b9cfa6', '#a9c296'], scales: 220, scaleCols: ['#b9cfa6', '#d8e4c6', '#9ab486'], fringe: ['#d8d0a0', '#c9b98a'], marginAt: 0.5,
        art: (W) => band([[4, -10], [40, -42], [80, -76], [106, -94]], '#7a4a52', 4.5, 0.85) + marginBand(W, '#d6cf9a', 4, 0.7) + eyespot(64, -30, 8, ['#c9a06a', '#6a4a52', '#e9e4c8']) },
      hwo: { fill: ['#c9d8b4', '#b9cfa6', '#a9c296', '#c9c49a'], scales: 260, scaleCols: ['#b9cfa6', '#d8e4c6', '#9ab486'], fringe: ['#d8d0a0', '#c9b98a'], marginAt: 0.4,
        art: (W) => marginBand(W, '#d6cf9a', 4, 0.7) + eyespot(52, 46, 10, ['#c9a06a', '#6a4a52', '#e9e4c8']) },
      body: { color: '#efe9dc', thorax: '#f3eee2', len: 56, w: 10, ant: 50, antType: 'feather', antColor: '#a8854a', fur: 80 } })],
    ['moth-sphinx', 'Sphinx moth', () => ({
      fw: SPHINX_FW, hw: SPHINX_HW,
      fwo: { fill: ['#6f665a', '#8f8476', '#a39a8a'], scales: 260, scaleCols: ['#7a7064', '#b2a898', '#5f564c'], fringe: ['#d9d0c0', '#5f564c'],
        art: () => wavy([[20, -12], [60, -26], [110, -44], [146, -52]], '#4a4038', 1.6, 0.7, 1.6, 10) + wavy([[24, 2], [70, -10], [120, -30]], '#4a4038', 1.4, 0.6, 1.6, 10) + wavy([[30, -20], [80, -36], [130, -50]], '#e2dace', 1.8, 0.6, 1.4, 8) + blob(62, -20, 5, 3, '#2e2622', 0.8) },
      hwo: { fill: ['#4a3a34', '#c99597', '#d6aaa8'], scales: 120, scaleCols: ['#c99597', '#a87070', '#e6c4c0'], fringe: ['#e2d8d0', '#4a3a34'],
        art: () => band([[6, 6], [40, 14], [72, 22]], '#2e2622', 6, 0.85) + band([[10, 28], [50, 34], [70, 30]], '#2e2622', 4, 0.8) },
      body: { color: '#8f8476', thorax: '#7a7064', len: 78, w: 12, bands: '#c99597', bands2: '#2e2622', ant: 36, antType: 'thread', antColor: '#4a4038', fur: 60 } })],
    ['moth-slate', 'Slate blue moth', () => ({
      fw: MOTH_FW, hw: MOTH_HW,
      fwo: { fill: ['#8a6a4e', '#a58866', '#6f8093', '#5f7187'], scales: 280, scaleCols: ['#a9bccb', '#7f93a8', '#c4a07a', '#5a6a7e'], fringe: ['#e6dccb', '#4a5262'],
        art: () => { let o = ''; for (let k = 0; k < 9; k++) { const a = (-34 + k * 4.2) * D2R; o += curve([[Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a) * 92, Math.sin(a) * 92 + 2], [Math.cos(a) * 118, Math.sin(a) * 118]], '#b9cad6', 2.4, 0.7); } return o + blob(120, -52, 6, 6, '#d28d6a', 0.9) + blob(106, 2, 5, 5, '#d28d6a', 0.85) + wavy([[40, -48], [56, -14], [60, 14]], '#e6d8c0', 2, 0.7, 1.5, 5); } },
      hwo: { fill: ['#9a7a62', '#c49a86', '#d4ae9a'], scales: 180, scaleCols: ['#c49a86', '#e2c4b2', '#a87a66'], fringe: ['#e6dccb', '#8a6a58'],
        art: () => eyespot(60, 50, 9, ['#e9dcc4', '#5a4a52', '#d28d6a']) + wavy([[14, 66], [52, 54], [92, 40]], '#8a6a58', 1.4, 0.6, 1.5, 6) },
      body: { color: '#8a705a', thorax: '#6f5a4a', len: 58, w: 10, ant: 46, antType: 'feather', antColor: '#5a4a3e', fur: 60 } })],
    ['moth-cream', 'Cream moth', () => ({
      fw: MOTH_FW, hw: MOTH_HW,
      fwo: { fill: ['#d9cfb4', '#ece3cc', '#f2ead8'], scales: 220, scaleCols: ['#e8dcc2', '#cdbf9e', '#f6f0e2'], fringe: ['#efe6d4', '#a89070'],
        art: () => { let o = ''; for (let k = 0; k < 7; k++) { const a = (-40 + k * 7) * D2R; o += curve([[Math.cos(a) * 18, Math.sin(a) * 18], [Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a) * 112, Math.sin(a) * 112]], '#d9d0bc', 2.8, 0.75); } o += wavy([[50, -48], [62, -14], [64, 14]], '#c9a04a', 4, 0.75, 2, 4) + wavy([[90, -60], [94, -24], [92, 12]], '#b9703f', 3, 0.7, 2, 5); o += `<path d="M126,-62 L104,-46 L124,-40Z" fill="#7f97a8" fill-opacity=".8"/><path d="M112,0 L96,12 L116,8Z" fill="#7f97a8" fill-opacity=".7"/>`; return o + [[76, -36], [80, -6], [100, -40]].map(([x, y]) => blob(x, y, 3.5, 3.5, '#d6b04a', 0.9)).join(''); } },
      hwo: { fill: ['#c9a04a', '#d9b46a', '#e7cc94'], scales: 160, scaleCols: ['#d9b46a', '#efdcb4', '#b9903e'], fringe: ['#efe6d4', '#a89070'],
        art: () => [[50, 46], [70, 60], [40, 66]].map(([x, y]) => blob(x, y, 3, 3, '#7f97a8', 0.85)).join('') },
      body: { color: '#3a2c26', thorax: '#2e2420', len: 52, w: 11, ant: 44, antType: 'feather', antColor: '#3a2c26', fur: 70 } })],
    ['moth-silk', 'Silk moth', () => ({
      fw: LUNA_FW.map(([x, y]) => [x * 1.08, y * 0.85]), hw: MOTH_HW.map(([x, y]) => [x * 1.05, y * 1.1]),
      fwo: { fill: ['#7a4a34', '#a8623e', '#c08354'], scales: 260, scaleCols: ['#b9703f', '#d6a070', '#8a5438'], fringe: ['#ead8bc', '#7a4a34'],
        art: (W) => wavy([[40, -70], [50, -30], [56, 10]], '#efe0c4', 3, 0.85, 2, 5) + `<path d="M70,-40 L84,-30 L72,-20Z" fill="#f2e8d4" fill-opacity=".9" stroke="${INK}" stroke-opacity=".3" stroke-width=".5"/>` + marginBand(W, '#c48a8a', 10, 0.5) + blob(110, -76, 6, 4, '#2e2420', 0.8) },
      hwo: { fill: ['#7a4a34', '#a8623e', '#c08354'], scales: 200, scaleCols: ['#b9703f', '#d6a070', '#8a5438'], fringe: ['#ead8bc', '#7a4a34'],
        art: (W) => wavy([[14, 70], [56, 52], [98, 34]], '#efe0c4', 3, 0.85, 2, 5) + `<path d="M50,30 L64,42 L50,48Z" fill="#f2e8d4" fill-opacity=".9" stroke="${INK}" stroke-opacity=".3" stroke-width=".5"/>` + marginBand(W, '#c48a8a', 10, 0.5) },
      body: { color: '#a8623e', thorax: '#8a5438', len: 58, w: 11, ant: 50, antType: 'feather', antColor: '#6a4030', fur: 70 } })],
    ['moth-banded', 'Banded brown moth', () => ({
      fw: MOTH_FW, hw: MOTH_HW,
      fwo: { fill: ['#6f5a46', '#8e7258', '#a8896a'], scales: 240, scaleCols: ['#7a6048', '#b8987a', '#5e4a3a'], fringe: ['#d9c8ac', '#5e4a3a'],
        art: () => wavy([[34, -54], [40, -18], [44, 16]], '#3e3028', 1.6, 0.75, 2.4, 7) + wavy([[80, -64], [80, -26], [76, 14]], '#3e3028', 1.6, 0.75, 2.4, 9) + wavy([[84, -64], [84, -26], [80, 14]], '#d9c8ac', 2.6, 0.6, 2.4, 9) + blob(62, -28, 6, 4, '#3e3028', 0.7, 30) + wavy([[104, -64], [106, -30], [100, 10]], '#c9b08a', 1.6, 0.6, 1.4, 12) },
      hwo: { fill: ['#7a6450', '#a08a70', '#b9a284'], scales: 160, scaleCols: ['#8a7058', '#c4ac8a'], fringe: ['#d9c8ac', '#5e4a3a'],
        art: () => wavy([[14, 64], [52, 50], [94, 34]], '#5e4a3a', 1.4, 0.6, 1.5, 7) },
      body: { color: '#8e7258', thorax: '#7a6048', len: 56, w: 10, ant: 40, antType: 'feather', antColor: '#5e4a3a', fur: 60 } })],
  ];
  MOTHS.forEach(([id, name, mk], i) => { seed(600 + i * 7); const sp = mk(); add(id, name, 'Moths & Bugs', 360, id === 'moth-luna' ? 380 : 260, insect(sp, 360, 260, 180, id === 'moth-luna' ? 130 : 120, id === 'moth-sphinx' ? 1.08 : 1.18), V()); });

  // ================================================================== BUTTERFLIES
  const BFLIES = [
    ['bfly-mourning-cloak', 'Mourning cloak', BFLY_FW, BFLY_HW, {
      fwo: { fill: ['#3e2e2a', '#4e3a36', '#5c4440'], scales: 240, scaleCols: ['#5c4440', '#6e524c', '#3a2a26'], fringe: ['#efe3c0', '#d9c48a'], marginAt: 0.55,
        art: (W) => marginBand(W, '#e3d3a4', 15, 0.95) + marginDots(W, '#7f9ac0', 3.2, 0.8, 4) + blob(80, -86, 6, 3, '#e3d3a4', 0.8, -30) },
      hwo: { fill: ['#3e2e2a', '#4e3a36', '#5c4440'], scales: 220, scaleCols: ['#5c4440', '#6e524c'], fringe: ['#efe3c0', '#d9c48a'], marginAt: 0.5,
        art: (W) => marginBand(W, '#e3d3a4', 15, 0.95) + marginDots(W, '#7f9ac0', 3.4, 0.82, 4) },
      body: { color: '#3a2c28', len: 58, w: 8, ant: 60, antType: 'club', antColor: '#3a2c28', fur: 50 } }],
    ['bfly-swallowtail', 'Swallowtail', BFLY_FW, SWAL_HW, {
      fwo: { fill: ['#d9c68a', '#e9d79a', '#efe2b4'], scales: 200, scaleCols: ['#e9d79a', '#f4ead0', '#c9b47a'], fringe: ['#efe2b4', '#2f2a26'], marginAt: 0.6,
        art: (W) => { let o = ''; [[[4, -8], [30, -40], [56, -80]], [[20, 0], [50, -40], [80, -96]], [[40, 0], [70, -40], [98, -100]], [[66, -2], [86, -40], [104, -90]]].forEach((p, i) => { o += band(p, '#2f2a26', i === 0 ? 7 : 5, 0.9); }); return o + marginBand(W, '#2f2a26', 18, 0.92) + marginDots(W, '#e9d79a', 3, 0.92, 4); } },
      hwo: { fill: ['#d9c68a', '#e9d79a', '#efe2b4'], scales: 180, scaleCols: ['#e9d79a', '#f4ead0'], fringe: ['#efe2b4', '#2f2a26'], marginAt: 0.5,
        art: (W) => band([[10, 4], [50, 30], [80, 80]], '#2f2a26', 6, 0.85) + marginBand(W, '#2f2a26', 20, 0.92) + marginDots(W, '#7f9ac0', 3.4, 0.85, 4) + eyespot(48, 92, 6, ['#c9824a', '#2f2a26', '#7f9ac0']) },
      body: { color: '#2f2a26', len: 60, w: 8, bands: '#e9d79a', ant: 60, antType: 'club', antColor: '#2f2a26', fur: 30 } }],
    ['bfly-monarch', 'Monarch, muted', BFLY_FW, BFLY_HW, {
      fwo: { fill: ['#b9703e', '#c9824a', '#d6985e'], scales: 200, scaleCols: ['#c9824a', '#e0aa74', '#a8622e'], fringe: ['#efe6d4', '#2b2420'], veinColor: '#2b2420', veinW: 2.6, veinA: 0.9, nVeins: 10,
        art: (W) => marginBand(W, '#2b2420', 14, 0.95) + marginDots(W, '#efe6d4', 2.2, 0.9, 3) + band([[60, -80], [100, -96], [116, -94]], '#2b2420', 16, 0.95) + [[96, -84], [104, -76], [88, -76]].map(([x, y]) => blob(x, y, 3, 3, '#efe6d4', 0.95)).join('') },
      hwo: { fill: ['#b9703e', '#c9824a', '#d6985e'], scales: 180, scaleCols: ['#c9824a', '#e0aa74'], fringe: ['#efe6d4', '#2b2420'], veinColor: '#2b2420', veinW: 2.4, veinA: 0.9, nVeins: 8,
        art: (W) => marginBand(W, '#2b2420', 14, 0.95) + marginDots(W, '#efe6d4', 2.2, 0.9, 3) },
      body: { color: '#2b2420', len: 58, w: 8, dots: '#efe6d4', ant: 60, antType: 'club', antColor: '#2b2420', fur: 20 } }],
    ['bfly-cabbage-white', 'Cabbage white', BFLY_FW, BFLY_HW, {
      fwo: { fill: ['#c9c6b8', '#efebdd', '#f4f1e6'], scales: 160, scaleCols: ['#efebdd', '#dcd8c8', '#fbf9f2'], fringe: ['#f4f1e6', '#c9c6b8'],
        art: () => `<path d="M80,-110 C100,-104 122,-100 122,-86 C116,-74 100,-80 92,-92Z" fill="#4a4642" fill-opacity=".85"/>` + blob(76, -46, 6, 6, '#4a4642', 0.85) + blob(70, -16, 5, 5, '#4a4642', 0.7) },
      hwo: { fill: ['#c9c6b8', '#ece8d6', '#efe9d4'], scales: 140, scaleCols: ['#efebdd', '#e6dfc4'], fringe: ['#f4f1e6', '#c9c6b8'], art: () => blob(24, 10, 4, 4, '#4a4642', 0.6) },
      body: { color: '#4a4642', len: 54, w: 7, ant: 58, antType: 'club', antColor: '#4a4642', fur: 40 } }],
    ['bfly-fritillary', 'Fritillary', BFLY_FW, BFLY_HW, {
      fwo: { fill: ['#a8703e', '#c98f54', '#d6a46a'], scales: 220, scaleCols: ['#c98f54', '#e2b884', '#a86e3a'], fringe: ['#efe2c8', '#3a2c24'],
        art: (W) => { let o = marginBand(W, '#3a2c24', 8, 0.9); [[30, -40], [50, -60], [44, -26], [70, -50], [86, -72], [64, -24], [90, -40], [100, -60], [84, -14], [104, -24]].forEach(([x, y]) => { o += blob(x, y, r(3.5, 6), r(2.5, 4), '#3a2c24', 0.85, r(-40, 40)); }); return o + wavy([[60, -96], [80, -60], [96, -12]], '#3a2c24', 1.6, 0.8, 3, 7); } },
      hwo: { fill: ['#a8703e', '#c98f54', '#d6a46a'], scales: 200, scaleCols: ['#c98f54', '#e2b884'], fringe: ['#efe2c8', '#3a2c24'],
        art: (W) => { let o = marginBand(W, '#3a2c24', 8, 0.9) + marginDots(W, '#3a2c24', 3.5, 0.82, 4); [[30, 30], [50, 50], [70, 40], [44, 70]].forEach(([x, y]) => { o += blob(x, y, 4, 3, '#3a2c24', 0.8); }); return o; } },
      body: { color: '#6a4a34', len: 56, w: 8, ant: 58, antType: 'club', antColor: '#3a2c24', fur: 50 } }],
    ['bfly-arctic-blue', 'Arctic blue', BLUE_FW, BLUE_HW, {
      fwo: { fill: ['#6f86ac', '#8fa6c8', '#a7bad6'], scales: 160, scaleCols: ['#8fa6c8', '#b8c8e0', '#6f86ac'], fringe: ['#f4f2ec', '#c9cfd8'],
        art: (W) => marginBand(W, '#4a5268', 5, 0.85) + blob(46, -26, 3, 2, '#3a4258', 0.7) },
      hwo: { fill: ['#6f86ac', '#8fa6c8', '#a7bad6'], scales: 140, scaleCols: ['#8fa6c8', '#b8c8e0'], fringe: ['#f4f2ec', '#c9cfd8'],
        art: (W) => marginBand(W, '#4a5268', 5, 0.85) + marginDots(W, '#3a4258', 2, 0.85, 5) },
      body: { color: '#4a4a52', len: 46, w: 6, ant: 44, antType: 'club', antColor: '#3a3a42', fur: 40 } }],
  ];
  BFLIES.forEach(([id, name, fw, hw, sp], i) => { seed(660 + i * 5); add(id, name, 'Moths & Bugs', 360, id === 'bfly-swallowtail' ? 330 : 300, insect({ fw, hw, ...sp }, 360, 300, 180, 160, id === 'bfly-arctic-blue' ? 1.4 : 1.15), V()); });

  // ================================================================== OTHER INSECTS
  function legs(pairs, color = '#3a2e26', w = 1.6) {
    let s = '';
    pairs.forEach((seg) => { for (const sd of [-1, 1]) { const pts = seg.map(([x, y]) => [x * sd, y]); s += curve(pts, color, w, 0.85); for (let i = 1; i < pts.length - 1; i++) s += `<circle cx="${f(pts[i][0])}" cy="${f(pts[i][1])}" r="${f(w * 0.6)}" fill="${color}"/>`; } });
    return s;
  }
  seed(700);
  (() => {
    // honeybee, vintage plate
    const fw = [[6, -14], [40, -30], [86, -42], [110, -40], [108, -30], [80, -16], [40, -6], [10, -6]];
    const hw = [[6, -6], [36, -6], [66, -2], [74, 6], [60, 12], [32, 10], [8, 4]];
    const veins = () => curve([[8, -12], [50, -26], [96, -36]], INK, 0.5, 0.45) + curve([[10, -8], [46, -16], [80, -24]], INK, 0.5, 0.4) + curve([[40, -26], [48, -12]], INK, 0.4, 0.4) + curve([[66, -30], [70, -16]], INK, 0.4, 0.4);
    const spec = { fw, hw, fwo: { fill: ['#dfe7ea'], glass: 0.42, veins: false, art: veins }, hwo: { fill: ['#dfe7ea'], glass: 0.38, veins: false, art: () => curve([[8, -2], [40, -2], [66, 2]], INK, 0.45, 0.4) },
      legs: legs([[[8, -14], [26, -6], [30, 14], [36, 22]], [[9, -8], [30, 10], [34, 32], [40, 42]], [[8, -2], [28, 28], [30, 56], [36, 70]]], '#3a2e26', 1.8),
      body: { color: '#c79a4a', thorax: '#8a6a44', len: 70, w: 15, bands: '#4a3a2e', bands2: '#c79a4a', ant: 34, antType: 'thread', antColor: '#3a2e26', fur: 110 } };
    add('honeybee-v', 'Honeybee', 'Moths & Bugs', 300, 260, insect(spec, 300, 260, 150, 120, 1.25), V());
  })();
  seed(701);
  (() => {
    const fw = [[6, -14], [34, -26], [70, -36], [90, -34], [88, -26], [64, -14], [34, -6], [10, -6]];
    const hw = [[6, -6], [30, -6], [52, -2], [58, 6], [46, 10], [26, 8], [8, 4]];
    const spec = { fw, hw, fwo: { fill: ['#d9e0e2'], glass: 0.4, veins: false, art: () => curve([[8, -12], [46, -22], [80, -30]], INK, 0.5, 0.45) }, hwo: { fill: ['#d9e0e2'], glass: 0.36, veins: false },
      legs: legs([[[10, -14], [28, -4], [32, 14], [38, 20]], [[11, -8], [32, 10], [36, 30], [42, 38]], [[10, -2], [30, 28], [32, 52], [38, 62]]], '#2e2622', 2.2),
      body: { color: '#d4b25a', thorax: '#2f2a26', len: 64, w: 22, bands: '#2f2a26', bands2: '#d4b25a', ant: 30, antType: 'thread', antColor: '#2e2622', fur: 220 } };
    add('bumblebee-v', 'Bumblebee', 'Moths & Bugs', 300, 260, insect(spec, 300, 260, 150, 120, 1.25), V());
  })();
  seed(702);
  (() => {
    // dragonfly
    const net = (W) => { let o = ''; for (let k = 0; k < 5; k++) { const y = W.y0 + (W.y1 - W.y0) * (0.15 + k * 0.17); o += curve([[4, y * 0.4], [W.x1 * 0.5, y], [W.x1, y * 0.9]], INK, 0.55, 0.45); } for (let x = 10; x < W.x1; x += 5) o += line([x, W.y0], [x + 1, W.y1], INK, 0.35, 0.32); return o + `<rect x="${f(W.x1 * 0.82)}" y="${f(W.y0 + 2)}" width="10" height="4" fill="#6a5040" fill-opacity=".85"/>`; };
    const fw = [[4, -8], [50, -18], [120, -22], [170, -18], [176, -10], [150, -2], [70, 2], [8, 0]];
    const hw = [[4, 2], [40, 2], [110, 6], [160, 10], [164, 18], [130, 24], [60, 26], [20, 18], [6, 8]];
    const spec = { fw, hw, fwo: { fill: ['#d2dfe2'], glass: 0.55, veins: false, art: net }, hwo: { fill: ['#d2dfe2'], glass: 0.55, veins: false, art: net } };
    let s = `<g transform="translate(200,120)">` + `<g>${wing(hw, spec.hwo)}${wing(fw, spec.fwo)}</g><g transform="scale(-1,1)">${wing(hw, spec.hwo)}${wing(fw, spec.fwo)}</g>`;
    for (let k = 0; k < 10; k++) { const y = 18 + k * 20; s += `<rect x="-5" y="${y}" width="10" height="19" rx="4" fill="${grad([[0, '#3f6a72'], [0.5, '#6f9aa0'], [1, '#3f6a72']], -5, 0, 5, 0)}" filter="url(#wcS1)"/><rect x="-5" y="${y}" width="10" height="19" rx="4" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".5"/><rect x="-5" y="${y + 13}" width="10" height="4" fill="#2e3a3a" fill-opacity=".7"/>`; }
    s += `<ellipse cx="0" cy="0" rx="12" ry="20" fill="${radial([[0, '#7aa0a0'], [1, '#3f5e62']], -3, -6, 22)}" filter="url(#wcM2)"/><ellipse cx="0" cy="0" rx="12" ry="20" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".6"/>`;
    for (const sd of [-1, 1]) s += `<circle cx="${sd * 9}" cy="-26" r="10" fill="${radial([[0, '#9ab4b8'], [1, '#4a6a70']], sd * 6, -30, 12)}"/><circle cx="${sd * 9}" cy="-26" r="10" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width=".5"/>`;
    add('dragonfly', 'Dragonfly', 'Moths & Bugs', 400, 380, s + '</g>', V());
  })();
  seed(703);
  (() => {
    const fw = [[4, -4], [40, -10], [100, -12], [118, -8], [116, -2], [80, 2], [8, 2]];
    const net = (W) => { let o = curve([[4, -1], [W.x1 * 0.5, -3], [W.x1, -2]], INK, 0.5, 0.45); for (let x = 10; x < W.x1; x += 5) o += line([x, W.y0], [x, W.y1], INK, 0.35, 0.3); return o + `<rect x="${f(W.x1 * 0.85)}" y="${f(W.y0 + 1)}" width="6" height="3" fill="#4a4a52"/>`; };
    const o = { fill: ['#d6e0e6'], glass: 0.55, veins: false, art: net };
    let s = `<g transform="translate(200,90)"><g transform="rotate(-14)">${wing(fw, o)}</g><g transform="rotate(4)">${wing(fw, o)}</g><g transform="scale(-1,1)"><g transform="rotate(-14)">${wing(fw, o)}</g><g transform="rotate(4)">${wing(fw, o)}</g></g>`;
    for (let k = 0; k < 10; k++) { const y = 12 + k * 18; s += `<rect x="-3" y="${y}" width="6" height="17" rx="3" fill="${k % 2 ? '#6f8fb4' : '#5a7aa0'}"/><rect x="-3" y="${y + 13}" width="6" height="3" fill="#2e3442" fill-opacity=".8"/>`; }
    s += `<ellipse cx="0" cy="0" rx="7" ry="13" fill="#5a7aa0"/>` + [-1, 1].map((sd) => `<circle cx="${sd * 8}" cy="-16" r="6" fill="#3a4a62"/>`).join('');
    add('damselfly', 'Damselfly', 'Moths & Bugs', 400, 300, s + '</g>', V());
  })();
  function beetle(o) {
    let s = '';
    s += legs(o.legs || [[[14, -40], [38, -52], [52, -70]], [[16, -6], [44, 0], [58, 18]], [[14, 20], [40, 40], [50, 66]]], o.legColor || '#2e2622', o.legW || 2.2);
    for (const sd of [-1, 1]) { const ant = sampleCR([[sd * 6, -78], [sd * 18, -96], [sd * 30, -112], [sd * 34, -126]], false, 6); s += curve(ant, o.legColor || '#2e2622', 1.2, 0.9); }
    if (o.mandibles) for (const sd of [-1, 1]) s += `<path d="M${sd * 8},-80 C${sd * 22},-110 ${sd * 30},-140 ${sd * 12},-156 C${sd * 22},-136 ${sd * 18},-112 ${sd * 2},-86Z" fill="${o.head || o.color}" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>` + line([sd * 20, -126], [sd * 30, -126], o.head || o.color, 3, 0.9);
    s += `<ellipse cx="0" cy="-74" rx="${f(o.headW || 12)}" ry="10" fill="${o.head || o.color}"/>`;
    const pr = o.pronotum || [28, 20];
    s += `<ellipse cx="0" cy="-52" rx="${pr[0]}" ry="${pr[1]}" fill="${radial([[0, lighter(o.pcol || o.color, 0.15)], [1, darker(o.pcol || o.color, 0.15)]], -8, -60, pr[0] * 1.3)}" filter="url(#wcM1)"/><ellipse cx="0" cy="-52" rx="${pr[0]}" ry="${pr[1]}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width=".6"/>`;
    if (o.pspots) s += o.pspots;
    const E = o.ely || [40, 90];
    for (const sd of [-1, 1]) {
      const d = `M0,-34 C${sd * E[0] * 0.9},-36 ${sd * E[0] * 1.08},${-20 + E[1] * 0.2} ${sd * E[0]},${f(-30 + E[1] * 0.55)} C${sd * E[0] * 0.9},${f(-30 + E[1] * 0.95)} ${sd * 10},${-30 + E[1] * 1.05} 0,${-30 + E[1]}Z`;
      s += `<path d="${d}" fill="${radial([[0, lighter(o.color, 0.2)], [0.6, o.color], [1, darker(o.color, 0.2)]], sd * E[0] * 0.35, -10, E[1] * 0.9)}" filter="url(#wcL1)"/>`;
      if (o.striae) for (let k = 1; k < 5; k++) s += curve([[sd * k * 7, -32], [sd * k * 7.6, 10], [sd * k * 5, -30 + E[1] * 0.9]], darker(o.color, 0.25), 0.6, 0.5);
      s += `${S.inkD(d)}`;
      s += `<ellipse cx="${f(sd * E[0] * 0.45)}" cy="-14" rx="${f(E[0] * 0.18)}" ry="${f(E[1] * 0.16)}" fill="#fff" fill-opacity=".18"/>`;
      if (o.spots) o.spots.forEach(([x, y, rr]) => { s += `<circle cx="${f(sd * x)}" cy="${f(y)}" r="${rr}" fill="#2b2420" fill-opacity=".9"/>`; });
    }
    return s;
  }
  seed(704);
  add('ladybug', 'Ladybug', 'Moths & Bugs', 260, 280, `<g transform="translate(130,160)">${beetle({ color: '#b44a3c', ely: [46, 84], pronotum: [30, 16], pcol: '#2b2420', head: '#2b2420', pspots: '<ellipse cx="-18" cy="-52" rx="7" ry="5" fill="#efe6d6"/><ellipse cx="18" cy="-52" rx="7" ry="5" fill="#efe6d6"/>', spots: [[22, -8, 7], [30, 22, 6.5], [14, 36, 6]] })}</g>`, V());
  seed(705);
  add('jewel-beetle', 'Green beetle', 'Moths & Bugs', 260, 320, `<g transform="translate(130,180)">${beetle({ color: '#5a7a5a', ely: [34, 120], pronotum: [26, 18], pcol: '#7a7a46', head: '#4a5a3e', striae: true })}</g>`, V());
  seed(706);
  add('stag-beetle', 'Stag beetle', 'Moths & Bugs', 280, 360, `<g transform="translate(140,220)">${beetle({ color: '#5a3a2e', ely: [40, 104], pronotum: [32, 20], pcol: '#4a3028', head: '#4a3028', headW: 20, mandibles: true, legs: [[[16, -50], [44, -62], [60, -86]], [[20, -10], [52, -4], [70, 18]], [[18, 24], [46, 46], [58, 78]]] })}</g>`, V());

  // ================================================================== SHELLS AND FEATHERS
  seed(720);
  (() => {
    // scallop shell
    let s = '<g transform="translate(200,320)">';
    const R = 170, n = 17;
    const edge = [];
    for (let k = 0; k <= n * 8; k++) { const t = k / (n * 8); const a = (-160 + t * 140) * D2R; const bump = 1 + 0.035 * Math.abs(Math.sin(t * n * Math.PI)); edge.push([Math.cos(a) * R * bump, Math.sin(a) * R * bump]); }
    const shell = smooth([[0, 0]].concat(edge));
    s += `<path d="${shell}" fill="${radial([[0, '#c98a6a'], [0.5, '#d9a58a'], [1, '#efd8c4']], 0, 0, R)}" filter="url(#wcL0)"/>`;
    const cp = clipP(shell);
    s += `<g clip-path="${cp}">`;
    for (let k = 0; k < n; k++) { const a0 = (-160 + (k / n) * 140) * D2R, a1 = (-160 + ((k + 0.5) / n) * 140) * D2R; s += `<path d="M0,0 L${f(Math.cos(a0) * R * 1.1)},${f(Math.sin(a0) * R * 1.1)} L${f(Math.cos(a1) * R * 1.1)},${f(Math.sin(a1) * R * 1.1)}Z" fill="#a8604a" fill-opacity=".22"/>`; }
    for (let k = 1; k < 9; k++) s += `<path d="M${f(-R)},${f(-R * 0.05)} A${f(R * k / 9)},${f(R * k / 9)} 0 0 1 ${f(R)},${f(-R * 0.05)}" fill="none" stroke="#f4e6d8" stroke-opacity=".4" stroke-width="${f(1 + (k % 3 === 0 ? 1.5 : 0))}" transform="scale(${f(k / 9)})"/>`;
    for (let k = 0; k < n; k++) { const a = (-160 + ((k + 0.5) / n) * 140) * D2R; s += line([0, 0], [Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05], INK, 0.6, 0.35); }
    s += '</g>';
    s += `${S.inkD(shell)}`;
    s += `<path d="M-6,4 L-56,-14 L-50,14 L-6,18Z M6,4 L56,-14 L50,14 L6,18Z" fill="#d9a58a" stroke="${INK}" stroke-opacity=".45" stroke-width=".6" filter="url(#wcM0)"/>`;
    add('scallop-shell', 'Scallop shell', 'Summer', 400, 360, s + '</g>', V());
  })();
  seed(721);
  add('snail-shell', 'Snail shell', 'Spring', 400, 400, S.spiralShell([214, 208], 168, {}), V());
  seed(722);
  add('feather-barred', 'Barred feather', 'Accents', 300, 440, S.feather({ base: [136, 424], c1: [150, 330], c2: [172, 180], tip: [160, 28], W: 44, narrow: 0.66, col: '#c9b08e', bars: 8, bar: '#6a503a', barW: 9, down: 26, splits: 2 }), V());
  seed(723);
  add('feather-jay', 'Blue jay feather', 'Accents', 300, 440, S.feather({ base: [128, 424], c1: [146, 320], c2: [160, 170], tip: [168, 36], W: 38, narrow: 0.5, col: '#7f97b4', bars: 9, bar: '#2e3442', barW: 4.5, tipCol: '#efede6', tipAt: 0.9, down: 20, splits: 2 }), V());
  seed(724);
  (() => {
    let s = '';
    [[110, 190, 50, -14, '#b9d0cc', 46], [205, 176, 46, 12, '#e3d6bc', 60], [166, 240, 42, 74, '#d9dcc8', 34], [272, 232, 36, -30, '#c9d8d4', 40]].forEach(([x, y, a, d, c, sp]) => { s += S.egg(x, y, a, a * 0.76, d - 90, c, { speck: sp }); });
    add('eggs-v', 'Speckled eggs', 'Spring', 360, 300, s, V());
  })();
};
