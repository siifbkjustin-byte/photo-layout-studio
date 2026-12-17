'use strict';
/* Reusable sketchbook parts built on tools/sketch.js: conifer sprigs, cones, catkins, compound leaves,
   feathers, eggs, ground and snow. They are attached to the same S object the sticker modules use. */
module.exports = function (A) {
  const { r, pick, f, shade, darker, D2R } = A;
  const S = A.S;
  const { INK, SEPIA, clamp, lerp, lighter, P, ptAt, angAt, polar, sampleCR, poly, smooth } = S;
  const GREENS = ['#4f6b58', '#5b7763', '#46604f', '#6a8470'];
  const dense = (pts) => (pts.length > 7 ? pts : sampleCR(pts, false, 10));
  function stations(q, step) {
    const out = [];
    let acc = 0, tot = 0;
    for (let i = 1; i < q.length; i++) tot += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    let run = 0;
    for (let i = 1; i < q.length; i++) {
      const l = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      acc += l; run += l;
      if (acc >= step) { acc = 0; out.push({ p: q[i], t: run / tot, a: Math.atan2(q[Math.min(q.length - 1, i + 1)][1] - q[i - 1][1], q[Math.min(q.length - 1, i + 1)][0] - q[i - 1][0]) / D2R }); }
    }
    return out;
  }

  // ------------------------------------------------------------ conifers
  /** spruce: short stiff needles all round the twig, angled forward; pale bud at the tip */
  S.spruceSprig = function (pts, o = {}) {
    const q = dense(pts), cols = o.cols || GREENS, nl = o.nl || 13, nw = o.nw || 1.7, per = o.per || 3;
    let back = '', front = '';
    const st = stations(q, nl * (o.step || 0.2));
    st.forEach(({ p, t, a }, i) => {
      if (t < (o.bare || 0.04)) return;
      const len = nl * (0.72 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.3 + 0.12))) * (1 - 0.3 * t * t * t);
      for (let k = 0; k < per; k++) {
        const side = (i + k) % 2 ? 1 : -1, ang = a + side * r(o.amin || 28, o.amax || 78);
        const n = S.needle(p[0], p[1], ang, len * r(0.78, 1.12), nw, shade(pick(cols), 0, 0, 0.03), { band: o.band, inkA: o.inkA });
        if (k % 2) front += n; else back += n;
      }
    });
    const e = q[q.length - 1], ea = angAt(q, 1);
    for (const d of [-22, -8, 8, 22]) front += S.needle(e[0], e[1], ea + d + r(-5, 5), nl * 0.7, nw, pick(cols), { band: o.band });
    if (o.bud !== false) front += S.bud(e[0], e[1], ea, nl * 0.32, nl * 0.2, '#b08a5c', { scales: 1 });
    return back + S.twig(q, o.w0 || 3.4, o.w1 || 1.2, o.stem || '#8a6a4a', { marks: 0 }) + front;
  };
  /** a whole spruce branch: main shoot with alternating side shoots */
  S.spruceBranch = function (pts, o = {}) {
    const q = dense(pts);
    let s = '';
    const n = o.n || 6, len = o.len || 70;
    for (let i = 1; i <= n; i++) {
      const t = (i - 0.3) / (n + 0.9), p = ptAt(q, t), a = angAt(q, t) + (i % 2 ? -1 : 1) * r(34, 50);
      const L = len * (1 - t * 0.45) * r(0.8, 1.1);
      const sub = S.arcPts(p, a, L, (i % 2 ? 1 : -1) * r(4, 16), 18);
      s += S.spruceSprig(sub, { ...o, w0: (o.w0 || 3.4) * 0.55, w1: 0.8, nl: (o.nl || 13) * 0.9 });
      if (o.twigs && L > 40) { const p2 = ptAt(sub, 0.45), a2 = angAt(sub, 0.45) + (i % 2 ? 1 : -1) * r(35, 50); s += S.spruceSprig(S.arcPts(p2, a2, L * 0.42, r(-8, 8), 10), { ...o, w0: 1.4, w1: 0.6, nl: (o.nl || 13) * 0.8 }); }
    }
    return s + S.spruceSprig(q, o);
  };
  /** fir: flat, two-ranked needles with pale undersides */
  S.firSprig = function (pts, o = {}) {
    const q = dense(pts), cols = o.cols || ['#3f5c4a', '#4a6652', '#557058'], nl = o.nl || 24;
    let s = '', top = '';
    stations(q, o.step || 3.4).forEach(({ p, t, a }, i) => {
      if (t < 0.05) return;
      const L = nl * (0.8 + 0.3 * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1))) * (1 - t * t * 0.45);
      for (const sd of [-1, 1]) s += S.needle(p[0], p[1], a + sd * r(54, 76), L * r(0.85, 1.1), o.nw || 2.5, shade(pick(cols), 0, 0, 0.03), { band: '#a9bba6', bend: sd * r(0.02, 0.1) });
      if (i % 3 === 0) top += S.needle(p[0], p[1], a + r(-24, 24), L * 0.6, (o.nw || 2.5) * 0.9, pick(cols), {});
    });
    const e = q[q.length - 1];
    return s + S.twig(q, o.w0 || 3.6, o.w1 || 1.2, o.stem || '#8a6a4a', { marks: 0 }) + top + S.bud(e[0], e[1], angAt(q, 1), 6, 4.5, '#a8824f', { scales: 1 });
  };
  /** juniper: sharp awl needles in loose whorls */
  S.juniperSprig = function (pts, o = {}) {
    const q = dense(pts), cols = o.cols || ['#4a6552', '#567058', '#3f5a4c'], nl = o.nl || 18;
    let s = '';
    stations(q, nl * 0.22).forEach(({ p, t, a }) => {
      if (r(0, 1) > (o.density || 0.8)) return;
      const L = nl * (1 - t * 0.35) * r(0.8, 1.15);
      for (const side of [-1, 1, pick([-1, 1])]) s += S.needle(p[0], p[1], a + side * r(26, 52), L, o.nw || 2.1, pick(cols), { band: o.band || '#b9c6b0' });
    });
    return S.twig(q, o.w0 || 3.6, o.w1 || 1, o.stem || '#7a5a40', { marks: 0 }) + s;
  };
  S.pineTuft = function (x, y, dir, o = {}) {
    let s = '';
    const n = o.n || 26, cols = o.cols || ['#4c6650', '#58735a', '#3f584a', '#6b8366'];
    for (let k = 0; k < n; k++) {
      const a = dir + r(-(o.spread || 48), o.spread || 48), L = r(o.l0 || 60, o.l1 || 95);
      const pts = S.arcPts([x, y], a, L, r(-14, 14), 8);
      s += S.ink(pts, { raw: true, w: r(1.2, 1.9), color: pick(cols), a: 0.92, t0: 0.02, t1: 0.5, min: 0.3, wob: 0.2 });
      if (k % 3 === 0) s += S.hair(pts, { w: 0.3, a: 0.45 });
    }
    return s + S.bud(x, y, dir, 9, 5, '#8a6446', { scales: 2 });
  };
  S.larchTuft = function (x, y, dir, cols, o = {}) {
    let s = '';
    for (let k = 0; k < (o.n || 22); k++) s += S.needle(x, y, dir + r(-66, 66), r(o.l0 || 13, o.l1 || 22), 1.3, shade(pick(cols), 0, 0, 0.04), { inkA: 0.25 });
    return s + `<circle cx="${f(x)}" cy="${f(y)}" r="2.3" fill="#6b4e36"/>`;
  };
  /** hanging cone drawn from the stalk at 0,0 down +y: overlapping scales, pen arcs on their lower edges, hatching down the shadow side.
      o.pow shapes the outline, o.open spreads the scales (pine), o.sh is the scale height ratio */
  S.cone = function (x, y, deg, L, W, o = {}) {
    return S.frame(x, y, deg, () => {
      const cols = o.cols || ['#94704e', '#9c7854', '#8c6a4a'];
      const prof = (t) => (W / 2) * Math.pow(Math.sin(Math.PI * (0.1 + clamp(t, 0, 1) * 0.83)), o.pow || 0.6);
      const across = o.across || 5, rows = o.rows || Math.max(5, Math.round(L / (W * (o.rowH || 0.17))));
      let paint = '', lines = '';
      const sil = [];
      for (let i = 0; i <= 24; i++) sil.push([-prof(i / 24), L * (0.03 + (i / 24) * 0.97)]);
      for (let i = 24; i >= 0; i--) sil.push([prof(i / 24), L * (0.03 + (i / 24) * 0.97)]);
      const segs = [], dy = (L * 0.9) / (rows - 1);
      for (let row = rows - 1; row >= 0; row--) {
        const t = row / (rows - 1), yy = L * (0.04 + t * 0.88), wid = 2 * prof(t + 0.5 / rows);
        const nn = Math.max(2, Math.round((wid / W) * across)), pitch = wid / nn;
        for (let k = -1; k <= nn; k++) {
          const xx = -wid / 2 + (k + (row % 2 ? 1 : 0.5)) * pitch + r(-0.02, 0.02) * W;
          if (Math.abs(xx) > wid / 2 + pitch * 0.2) continue;
          const sw = pitch * r(0.54, 0.6), sh = dy * (o.sh || 1.25) * r(0.94, 1.06), lean = (xx / (W / 2)) * sw * (o.open || 0.12);
          const col = shade(pick(cols), 0, 0, 0.018);
          const pts = [[xx - sw, yy - sh * 0.3], [xx - sw * 0.96 + lean * 0.4, yy + sh * 0.3], [xx - sw * 0.55 + lean, yy + sh * 0.82], [xx + lean, yy + sh], [xx + sw * 0.55 + lean, yy + sh * 0.82], [xx + sw * 0.96 + lean * 0.4, yy + sh * 0.3], [xx + sw, yy - sh * 0.3]];
          paint += `<path d="${smooth(pts, false)}Z" fill="${col}"/>`;
          paint += `<path d="${smooth([pts[1], pts[2], pts[3], pts[4], pts[5]], false)}" fill="none" stroke="#d9bf98" stroke-width="${f(sh * 0.16)}" stroke-opacity=".5" stroke-linecap="round"/>`;
          paint += `<path d="M${f(xx - sw * 0.8)},${f(yy - sh * 0.25)}Q${f(xx)},${f(yy + sh * 0.2)} ${f(xx + sw * 0.8)},${f(yy - sh * 0.25)}" fill="none" stroke="#5a3e2a" stroke-width="${f(sh * 0.3)}" stroke-opacity=".22"/>`;
          lines += S.ink(pts, { w: clamp(sw * 0.13, 0.4, 0.85), t0: 0.2, t1: 0.2, min: 0.25, a: 0.8, per: 4, heavy: () => 0.75 + 0.45 * Math.max(0, xx / (W / 2)) });
          if (sw > 3.5 && r(0, 1) < 0.5) segs.push([[xx + lean * 0.6, yy + sh * 0.3], [xx + lean, yy + sh * 0.85], 0]);
        }
      }
      const cp = S.clipD(poly(sil));
      let s = S.ink([[r(-1, 1), -L * 0.1], [0, L * 0.06]], { w: Math.max(1.6, W * 0.08), color: '#5c4433', t0: 0.05, t1: 0.05, min: 0.7 });
      s += S.paper(poly(sil), { color: '#8c6a4a' }) + `<g clip-path="${cp}"><g filter="${S.wfid(W * 0.4, true)}">${paint}</g><path d="${poly(sil)}" fill="#3e2a1c" fill-opacity=".32" transform="translate(${f(W * 0.36)},${f(L * 0.04)})" filter="url(#bl4)"/>${lines}${S.hairs(segs, { w: 0.35, a: 0.4 })}</g>`;
      return s + S.hatch(sil, { frac: 0.26, gap: 2.4, a: 0.3, len: 0.5 }) + S.contour(sil, { raw: true, w: 0.9, strokes: 4, a: 0.75 });
    });
  };
  /** hanging catkin along pts: tiny overlapping scales */
  S.catkin = function (pts, w, col, o = {}) {
    const q = dense(pts), n = q.length;
    let s = `<path d="${A.taper(q, w * 0.7, w * (o.tip == null ? 0.55 : o.tip))}" fill="${col}" fill-opacity=".92" stroke="${col}" stroke-width="${f(w * 0.3)}" stroke-linejoin="round" filter="${S.wfid(w)}"/>`;
    const segs = [], dts = [];
    stations(q, w * 0.42).forEach(({ p, a, t }, i) => {
      const ww = w * 0.5 * lerp(1, o.tip == null ? 0.8 : o.tip * 1.4, t);
      const l = polar(p, a + 90, ww), rr = polar(p, a - 90, ww), m = polar(p, a, w * 0.34);
      segs.push([l, m, 0.15], [m, rr, 0.15]);
      if (i % 2 === 0) dts.push(polar(p, a + 90, r(-0.5, 0.5) * ww));
    });
    void n;
    return s + S.hairs(segs, { w: 0.4, a: 0.6 }) + S.dots(dts, { w: w * 0.16, a: 0.35, color: darker(col, 0.25) });
  };
  /** small woody cone of alder or the like: an egg of gaping scales */
  S.woodyCone = function (x, y, deg, L, W, o = {}) {
    return S.frame(x, y, deg, () => {
      const col = o.color || '#5a4234';
      const pts = [[0, 0], [L * 0.2, -W * 0.5], [L * 0.6, -W * 0.5], [L * 0.95, -W * 0.2], [L, 0], [L * 0.95, W * 0.2], [L * 0.6, W * 0.5], [L * 0.2, W * 0.5]];
      let s = S.form(pts, col, { size: W, w: 0.7, per: 5, strokes: 3, a: 0.9 });
      const segs = [];
      for (let i = 1; i < 6; i++) { const xx = L * (i / 6.3), hw = W * 0.47 * Math.sin(Math.PI * clamp(i / 6.3 + 0.08, 0, 1)); segs.push([[xx - 1.2, -hw], [xx + 1.4, 0], 0.22], [[xx + 1.4, 0], [xx - 1.2, hw], 0.22]); if (i < 5) segs.push([[xx + 1.6, -hw * 0.5], [xx + 2.6, -hw * 0.15], 0], [[xx + 1.6, hw * 0.5], [xx + 2.6, hw * 0.15], 0]); }
      return s + S.hairs(segs, { w: 0.55, a: 0.75 });
    });
  };

  // ------------------------------------------------------------ leaves in sets
  /** pinnate leaf: rachis from x,y toward ang with n pairs of leaflets and one at the end */
  S.pinnate = function (x, y, ang, L, n, color, o = {}) {
    const pts = S.arcPts([x, y], ang, L, o.bend == null ? r(-14, 14) : o.bend, 24);
    let s = S.stem(pts, o.rw || 1.6, 0.7, o.rachis || '#7a7a50');
    const ll = o.ll || L * 0.2, lw = o.lw || ll * 0.28, lo = { kind: o.kind || 'lance', teeth: o.teeth == null ? 8 : o.teeth, tooth: o.tooth || 0.16, veins: o.veins == null ? 3 : o.veins, tipColor: o.tipColor };
    for (let k = 1; k <= n; k++) {
      const t = (k - 0.2 + (o.start || 0.4)) / (n + 0.6 + (o.start || 0.4)), p = ptAt(pts, t), a = angAt(pts, t), sz = o.even ? 1 : 0.75 + 0.25 * Math.sin(Math.PI * Math.min(1, t * 1.2));
      for (const sd of [-1, 1]) s += S.leaf(p[0], p[1], a + sd * r(52, 68), ll * sz * r(0.92, 1.06), lw * sz, typeof color === 'function' ? color() : color, lo);
    }
    if (o.end !== false) { const e = pts[pts.length - 1]; s += S.leaf(e[0], e[1], angAt(pts, 1) + r(-6, 6), ll, lw, typeof color === 'function' ? color() : color, lo); }
    return s;
  };
  /** grass blade or sedge leaf as a tapered green stroke with a pen edge */
  S.blade = function (x, y, ang, L, w, color, o = {}) {
    const pts = S.arcPts([x, y], ang, L, o.bend == null ? r(-30, 30) : o.bend, 14);
    return `<path d="${A.taper(pts, w, 0.2)}" fill="${shade(color, 0, 0, 0.03)}" fill-opacity=".9"/>` + (o.ink === false ? '' : S.ink(pts, { raw: true, w: clamp(w * 0.2, 0.3, 0.6), a: 0.6, t0: 0.05, t1: 0.5 }));
  };
  /** loose patch of ground with grass ticks, for standing subjects */
  S.ground = function (x0, x1, y, o = {}) {
    const n = 9, top = [], bot = [];
    for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(x0, x1, t), e = Math.sin(Math.PI * t); top.push([x, y - e * r(2, 5) * (o.h || 1)]); bot.push([x, y + e * r(4, 9) * (o.h || 1)]); }
    let s = S.wash(smooth(top.concat(bot.reverse())), o.color || '#a39a72', { size: 8, a: o.a == null ? 0.5 : o.a, off: 0 });
    if (o.grass !== 0) for (let i = 0; i < (o.grass || 18); i++) { const x = r(x0 + 6, x1 - 6); s += S.blade(x, y + r(-1, 4), -90 + r(-32, 32), r(8, 26) * (o.gh || 1), 1.8, pick(o.greens || ['#7a9468', '#8aa070', '#6f8a5e', '#9aa878']), {}); }
    const segs = [];
    for (let i = 0; i < 10; i++) { const x = r(x0 + 8, x1 - 20), yy = y + r(1, 6); segs.push([[x, yy], [x + r(6, 18), yy + r(-0.6, 0.6)], 0]); }
    return s + S.hairs(segs, { w: 0.4, a: 0.4 });
  };
  /** a cap of snow: opaque white with a blue shadow along its underside and a broken pale pen line */
  S.snow = function (pts, o = {}) {
    const q = sampleCR(pts, true, 6), d = poly(q), bb = S.bbox(q);
    let s = `<path d="${d}" fill="#fbfaf7" fill-opacity=".97"/>`;
    s += `<g clip-path="${S.clipD(d)}"><path d="${d}" fill="${o.shadow || '#9fb1c4'}" fill-opacity=".5" transform="translate(${f((bb[2] - bb[0]) * 0.03)},${f((bb[3] - bb[1]) * 0.42)})" filter="url(#bl2)"/></g>`;
    return s + S.contour(q, { raw: true, w: 0.6, color: '#6f7f90', a: 0.6, lit: 0.2, gap: 0.08 });
  };
  /** egg outline control points: pointed end toward +x before rotation */
  S.eggPts = function (x, y, a, b, deg = 0, n = 14) {
    const out = [];
    for (let i = 0; i < n; i++) { const th = (i / n) * Math.PI * 2; const p = S.rotP([a * Math.cos(th), b * Math.sin(th) * (1 - 0.17 * Math.cos(th))], deg); out.push([x + p[0], y + p[1]]); }
    return out;
  };
  /** speckled egg: wash, soft shading, pen speckles thicker at the blunt end */
  S.egg = function (x, y, a, b, deg, color, o = {}) {
    const q = sampleCR(S.eggPts(x, y, a, b, deg), true, 5), d = poly(q);
    let s = S.paper(d) + S.wash(d, S.radial([[0, lighter(color, 0.09)], [0.7, color], [1, darker(color, 0.1)]], x - b * 0.3, y - b * 0.4, a * 1.5), { size: b, off: 0.3, a: 0.92 });
    const sp = o.speck == null ? 40 : o.speck, blunt = S.rotP([-a * 0.45, 0], deg);
    if (sp) {
      let d1 = '', d2 = '';
      for (let i = 0; i < sp * 3; i++) {
        const px = x + r(-a, a), py = y + r(-a, a);
        if (!S.inside(q, px, py)) continue;
        const near = 1 - Math.min(1, Math.hypot(px - x - blunt[0], py - y - blunt[1]) / (a * 1.5));
        if (r(0, 1) > 0.25 + near * (o.wreath == null ? 0.8 : o.wreath)) continue;
        if (r(0, 1) < 0.3) d2 += `M${f(px)},${f(py)}l${f(r(-1.4, 1.4))},${f(r(-1.4, 1.4))}`; else d1 += `M${f(px)},${f(py)}h.01`;
      }
      const sc = o.speckColor || '#5a4636';
      s += `<path d="${d1}" stroke="${sc}" stroke-width="${f(clamp(b * 0.045, 0.5, 1.3))}" stroke-opacity=".6" stroke-linecap="round" fill="none"/><path d="${d2}" stroke="${sc}" stroke-width="${f(clamp(b * 0.09, 0.8, 2.4))}" stroke-opacity=".42" stroke-linecap="round" fill="none"/>`;
    }
    return s + S.hatch(q, { frac: 0.22, gap: 2.4, a: 0.28 }) + S.contour(q, { raw: true, w: clamp(b * 0.045, 0.5, 1), strokes: 3, lit: 0.3, a: 0.8 });
  };

  // ------------------------------------------------------------ feathers
  /** a single feather: shaft, two vanes with a split or two, fine barbs, down at the base.
      o: base, c1, c2, tip (shaft curve), W (wide vane half width), narrow (0..1 other vane), col, bars/bar/barW, tipCol, tipAt, edge, spots */
  S.feather = function (o) {
    const sh = S.bez(o.base, o.c1, o.c2, o.tip, 96), L = sh.length, q0 = Math.round(L * (o.quill == null ? 0.14 : o.quill));
    const col = o.col, narrow = o.narrow == null ? 0.62 : o.narrow;
    let s = '';
    const mk = (side, wk) => {
      const edge = [];
      const splits = [];
      for (let k = 0; k < (o.splits == null ? 2 : o.splits); k++) splits.push(Math.round(r(0.3, 0.85) * L));
      for (let i = q0; i < L; i++) {
        const t = (i - q0) / (L - 1 - q0), p = sh[i], a = angAt(sh, i / (L - 1)) * D2R, nx = -Math.sin(a) * side, ny = Math.cos(a) * side;
        let w = o.W * wk * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + t * (o.round == null ? 0.93 : o.round))), o.pw || 0.5) * (1 + 0.04 * S.vn(i * 0.4 + side * 7));
        for (const sp of splits) { if (i === sp) w *= 0.8; else if (i === sp + 1) w *= 0.93; }
        const sweep = o.W * wk * 0.5 * (0.35 + t * 0.4);
        edge.push([p[0] + nx * w + Math.cos(a) * sweep * (w / (o.W * wk)), p[1] + ny * w + Math.sin(a) * sweep * (w / (o.W * wk))]);
      }
      return edge;
    };
    for (const [side, wk] of [[1, narrow], [-1, 1]]) {
      const edge = mk(side, wk), shaft = sh.slice(q0);
      const d = poly(shaft.concat(edge.slice().reverse()));
      s += S.wash(d, side > 0 ? darker(col, 0.035) : col, { size: o.W * 0.6, off: 0.3, a: 0.93 });
      const cp = S.clipD(d);
      let inner = '';
      if (o.bars) for (let k = 0; k < o.bars; k++) { const t = 0.16 + (k / o.bars) * 0.8 + r(-0.01, 0.01), p = ptAt(sh, t), a = angAt(sh, t), bw = (o.barW || 8) * r(0.8, 1.15); const e = polar(polar(p, a + side * 90, o.W * 1.3), a, o.W * 0.5); inner += `<path d="M${P(polar(p, a, -bw * 0.1))}Q${P(polar(polar(p, a + side * 90, o.W * 0.6), a, o.W * 0.1))} ${P(e)}" stroke="${o.bar}" stroke-width="${f(bw)}" stroke-opacity=".8" fill="none" filter="url(#bl1)"/>`; }
      if (o.tipCol) inner += `<path d="${d}" fill="${S.grad([[0, o.tipCol, 0], [(o.tipAt || 0.84) - 0.04, o.tipCol, 0], [(o.tipAt || 0.84) + 0.03, o.tipCol, 0.92], [1, o.tipCol, 0.96]], o.base[0], o.base[1], o.tip[0], o.tip[1])}"/>`;
      if (o.baseCol) inner += `<path d="${d}" fill="${S.grad([[0, o.baseCol, 0.95], [o.baseAt || 0.4, o.baseCol, 0.7], [(o.baseAt || 0.4) + 0.15, o.baseCol, 0]], o.base[0], o.base[1], o.tip[0], o.tip[1])}"/>`;
      if (o.edge && side < 0) inner += `<path d="${poly(edge, false)}" fill="none" stroke="${o.edge}" stroke-width="${f(o.W * 0.34)}" stroke-opacity=".85" filter="url(#bl1)"/>`;
      if (o.spots) for (let k = 0; k < o.spots; k++) { const t = 0.2 + (k / o.spots) * 0.7, p = ptAt(sh, t), a = angAt(sh, t), c = polar(p, a + side * 90, o.W * wk * 0.62); inner += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(o.W * 0.17)}" ry="${f(o.W * 0.13)}" fill="${o.spot || '#f4efe4'}" fill-opacity=".92" filter="url(#bl1)"/>`; }
      s += `<g clip-path="${cp}">${inner}</g>`;
      const segs = [];
      for (let i = 0; i < edge.length; i += 1) { const a = shaft[i], b = edge[Math.min(edge.length - 1, i + 3)]; segs.push([a, [lerp(a[0], b[0], r(0.86, 1)), lerp(a[1], b[1], r(0.86, 1))], side * -0.07]); }
      s += S.hairs(segs, { w: 0.32, a: o.barbA == null ? 0.34 : o.barbA, color: o.barbCol || darker(col, 0.3) });
      s += S.ink(edge, { raw: true, w: 0.55, a: 0.55, t0: 0.1, t1: 0.1, press: 0.8 });
    }
    // down at the base
    const dn = [];
    for (let k = 0; k < (o.down == null ? 22 : o.down); k++) { const i = Math.floor(r(q0 * 0.45, q0 * 1.5)), p = sh[i], a = angAt(sh, i / (L - 1)) + pick([-1, 1]) * r(35, 100), l = r(0.3, 0.8) * o.W; dn.push(S.arcPts(p, a, l, r(-60, 60), 6)); }
    dn.forEach((pts) => { s += S.hair(pts, { w: 0.35, a: 0.5, color: o.downCol || lighter(col, 0.05) }) + (r(0, 1) < 0.4 ? S.hair(pts, { w: 0.25, a: 0.3 }) : ''); });
    return s + S.ink(sh, { raw: true, w: o.shaftW || 1.5, color: o.shaft || '#6a5646', t0: 0.03, t1: 0.75, min: 0.2, a: 0.95, wob: 0.1 });
  };

  // ------------------------------------------------------------ small things
  /** twine or ribbon tie: a couple of crossing pen loops with a wash */
  S.tie = function (x, y, w, color = '#a88a5c') {
    let s = '';
    for (const k of [-1, 0, 1]) s += S.ink([[x - w / 2, y + k * 2 + r(-1, 1)], [x, y + k * 2 + 2.5], [x + w / 2, y + k * 2 + r(-1, 1)]], { w: 1.5, color, a: 0.95, t0: 0.1, t1: 0.1, min: 0.6 }) + S.hair([[x - w / 2, y + k * 2 + 0.8], [x, y + k * 2 + 3.3], [x + w / 2, y + k * 2 + 0.8]], { w: 0.3, a: 0.5 });
    for (const sd of [-1, 1]) { const pts = [[x, y + 2], [x + sd * w * 0.5, y - w * 0.28], [x + sd * w * 0.75, y + 1], [x + sd * 2, y + 3]]; s += S.ink(pts, { w: 1.3, color, a: 0.95 }) + S.hair(pts, { w: 0.3, a: 0.5 }); s += S.ink([[x, y + 3], [x + sd * w * 0.3, y + w * 0.4], [x + sd * w * 0.36, y + w * 0.7]], { w: 1.3, color, a: 0.95 }); }
    return s;
  };
  /** winged maple seed: nutlet at 0,0, wing sweeping out along +x */
  S.samara = function (x, y, deg, L, color = '#b99a62', o = {}) {
    return S.frame(x, y, deg, () => {
      const wing = [[L * 0.1, -L * 0.07], [L * 0.45, -L * 0.1], [L * 0.85, -L * 0.04], [L, L * 0.1], [L * 0.86, L * 0.26], [L * 0.5, L * 0.22], [L * 0.2, L * 0.1]];
      const q = sampleCR(wing, true, 6);
      let s = S.wash(poly(q), color, { size: L * 0.12, a: 0.8, off: 0.3 });
      const segs = []; for (let k = 0; k < 9; k++) { const t = 0.2 + k * 0.085; segs.push([[L * t, -L * 0.07], [L * (t + 0.12), L * (0.1 + t * 0.14)], -0.08]); }
      s += S.hairs(segs, { w: 0.35, a: 0.45 }) + S.contour(q, { raw: true, w: 0.7, strokes: 3 }) + S.ink([[L * 0.08, -L * 0.07], [L * 0.5, -L * 0.1], [L * 0.9, -L * 0.03]], { w: 1.1, t0: 0.05, t1: 0.5 });
      const nut = [[-L * 0.06, 0], [L * 0.02, -L * 0.1], [L * 0.16, -L * 0.09], [L * 0.22, 0.02 * L], [L * 0.14, L * 0.12], [0, L * 0.1]];
      return s + S.form(nut, darker(color, 0.12), { size: L * 0.08, w: 0.8, strokes: 2, hatch: { frac: 0.4, gap: 1.6 } });
    }, { flipY: o.flip });
  };
  /** land snail shell from the side: a true spiral with growth lines and a faded band. C = apex, Rm = outer radius.
      o.end = angle of the lip (deg), o.cols = [light, mid, dark, band] */
  S.spiralShell = function (C, Rm, o = {}) {
    const g = o.g || 1.92, turns = o.turns || 3.2, end = o.end == null ? 176 : o.end, k = Rm / 168, dir = o.dir || 1;
    const cols = o.cols || ['#d9bf98', '#cdae84', '#b08e66', '#8a5f3e'];
    const rad = (th) => Rm * Math.pow(g, (th - turns * 360) / 360);
    const pt = (th, q = 1) => polar(C, end + dir * (th - turns * 360), rad(th) * q);
    const outer = []; for (let th = (turns - 1) * 360; th <= turns * 360; th += 6) outer.push(pt(th));
    const lipA = end + dir * 86;
    const lip = [pt(turns * 360, 1), polar(pt(turns * 360, 0.86), lipA, 7 * k), polar(pt(turns * 360, 0.68), lipA, 6 * k), pt((turns - 1) * 360, 1.01)];
    const body = outer.concat(sampleCR(lip, false, 6)), d = poly(body), cp = S.clipD(d);
    let s = S.paper(d) + S.wash(d, S.radial([[0, cols[0]], [0.6, cols[1]], [1, cols[2]]], C[0] - 40 * k, C[1] - 50 * k, 240 * k), { size: 40 * k, flat: true });
    const spiral = []; for (let th = 0; th <= turns * 360; th += 5) spiral.push(pt(th));
    const band = []; for (let th = 40; th <= turns * 360 - 8; th += 5) band.push(pt(th, 0.8));
    let inner = `<path d="${poly(band, false)}" fill="none" stroke="${cols[3]}" stroke-width="${f(13 * k)}" stroke-opacity=".4" stroke-linecap="round" filter="url(#bl2)"/>`;
    inner += `<path d="${poly(spiral, false)}" fill="none" stroke="#7a5a3e" stroke-width="${f(9 * k)}" stroke-opacity=".28" filter="url(#bl4)"/>`;
    inner += `<ellipse cx="${f(C[0] - 62 * k)}" cy="${f(C[1] - 70 * k)}" rx="${f(34 * k)}" ry="${f(16 * k)}" fill="#fbf3e2" fill-opacity=".45" transform="rotate(-36 ${f(C[0] - 62 * k)} ${f(C[1] - 70 * k)})" filter="url(#bl4)"/>`;
    const segs = [];
    for (let th = 150; th < turns * 360 - 4; th += r(3.4, 7) * (th < 500 ? 2.2 : 1) / Math.max(0.5, k)) { const a = pt(th, 0.985), b = th > 360 ? pt(th - 360 + 8, 1.03) : polar(C, end + dir * th, 2); segs.push([[lerp(a[0], b[0], r(0, 0.1)), lerp(a[1], b[1], r(0, 0.1))], [lerp(a[0], b[0], r(0.6, 1)), lerp(a[1], b[1], r(0.6, 1))], 0.12]); }
    inner += S.hairs(segs, { w: 0.4, a: 0.4 });
    s += `<g clip-path="${cp}">${inner}</g>`;
    if (o.aperture === true) {
      const ap = sampleCR([pt(turns * 360, 0.99), polar(pt(turns * 360, 0.8), lipA, 10 * k), polar(pt(turns * 360, 0.64), lipA, 7 * k), pt((turns - 1) * 360, 1.06), polar(pt(turns * 360, 0.66), lipA + 180, 10 * k), polar(pt(turns * 360, 0.84), lipA + 180, 12 * k)], true, 6);
      s += S.wash(poly(ap), S.grad([[0, '#5a4030'], [1, '#9a7a5a']], ...pt(turns * 360, 1), ...pt((turns - 1) * 360, 1)), { size: 12 * k, off: 0.2 }) + S.contour(ap, { raw: true, w: 0.9, strokes: 3 });
    }
    s += S.hatch(body, { frac: 0.26, gap: 3, a: 0.34, len: 0.35 });
    return s + S.ink(spiral.slice(0, spiral.length - 2), { raw: true, w: clamp(1.5 * k, 0.8, 1.5), t0: 0.5, t1: 0.02, min: 0.25 }) + S.contour(body, { raw: true, w: clamp(1.2 * k, 0.8, 1.2), strokes: 5 });
  };
  /** short fur or feather strokes scattered inside a polygon, running at dir degrees */
  S.fur = function (pg, n, o = {}) {
    const [x0, y0, x1, y1] = S.bbox(pg), segs = [];
    let tries = 0;
    while (segs.length < n && tries++ < n * 40) {
      const x = r(x0, x1), y = r(y0, y1);
      if (!S.inside(pg, x, y)) continue;
      const d = (typeof o.dir === 'function' ? o.dir(x, y) : o.dir == null ? 180 : o.dir) + r(-(o.jit == null ? 16 : o.jit), o.jit == null ? 16 : o.jit);
      segs.push([[x, y], polar([x, y], d, (o.len || 6) * r(0.6, 1.3)), o.bow == null ? r(-0.2, 0.2) : o.bow]);
    }
    return S.hairs(segs, { w: o.w || 0.4, a: o.a == null ? 0.45 : o.a, color: o.color });
  };
  /** fur ends breaking the outline of a dense polygon */
  S.fringe = function (pg, n, o = {}) {
    const c = S.centroid(pg), segs = [];
    for (let i = 0; i < n; i++) { const p = pg[Math.floor(r(0, pg.length))]; if (o.where && !o.where(p)) continue; const a = Math.atan2(p[1] - c[1], p[0] - c[0]) / D2R + (o.sweep || 0) + r(-30, 30); segs.push([polar(p, a, -1.5), polar(p, a, (o.len || 5) * r(0.6, 1.3)), r(-0.2, 0.2)]); }
    return S.hairs(segs, { w: o.w || 0.4, a: o.a == null ? 0.55 : o.a, color: o.color });
  };
  S.GREENS = GREENS;
};
