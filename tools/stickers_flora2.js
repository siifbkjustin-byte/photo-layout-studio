'use strict';
/* More sketchbook pieces: seed studies, garden flowers, fruit and harvest, mushrooms, winter greens and holiday still lifes. */
module.exports = function (A) {
  const { seed, r, pick, f, shade, darker, add, D2R } = A;
  const S = A.S;
  const { INK, SEPIA, clamp, lerp, lighter, P, polar, ptAt, angAt, sampleCR, poly, smooth } = S;
  const GREEN = ['#6f8a5e', '#7b9468', '#86a07a', '#74925f'];
  const g = () => pick(GREEN);
  const stalk = (a, b, w = 1, col = '#7b8a62', bend = 0.18) => { const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend]; return S.ink([a, m, b], { w, color: col, a: 0.95, t0: 0.03, t1: 0.2, min: 0.5 }) + S.hair([a, m, b], { w: 0.3, a: 0.4 }); };
  const circ = (c, R, n = 14, wob = 0.04) => { const out = []; for (let i = 0; i < n; i++) out.push(polar(c, (i / n) * 360, R * r(1 - wob, 1 + wob))); return out; };
  /** seed with a silk parachute (dandelion, fireweed, milkweed) */
  function parachute(x, y, deg, L, o = {}) {
    return S.frame(x, y, deg, () => {
      const segs = [];
      for (let k = 0; k < (o.n || 16); k++) { const a = (k / ((o.n || 16) - 1) - 0.5) * (o.spread || 150) + r(-4, 4); segs.push([[L, 0], polar([L, 0], a, (o.silk || L * 0.7) * r(0.8, 1.1)), r(-0.1, 0.1)]); }
      return S.hairs(segs, { w: 0.35, a: 0.6, color: o.silkCol || '#9a968c' }) + (L > 4 ? S.hair([[0, 0], [L, 0]], { w: 0.4, a: 0.7 }) : '') + S.form([[-(o.sl || 9), 0], [-(o.sl || 9) * 0.5, -(o.sw || 2)], [0, 0], [-(o.sl || 9) * 0.5, o.sw || 2]], o.col || '#8a6a4a', { size: 3, w: 0.5, strokes: 1, per: 4 });
    });
  }
  S.parachute = parachute;

  // ================================================================== SEEDS AND PODS
  seed(1101);
  (() => {
    let s = '';
    // maple keys
    s += S.ink([[86, 40], [90, 60], [92, 74]], { w: 1.2, color: '#8a6a4a' }) + S.samara(92, 76, 58, 70, '#c2a468') + S.samara(90, 76, 122, 66, '#b99a62', { flip: true });
    // dandelion seed
    s += parachute(300, 150, -80, 62, { silk: 34, n: 20, spread: 160 });
    // poppy head
    s += stalk([196, 250], [204, 150], 2.2, '#8a8a5a', 0.08);
    const pod = sampleCR([[180, 142], [176, 112], [186, 88], [204, 82], [222, 88], [232, 112], [228, 142], [204, 152]], true, 6);
    s += S.paper(poly(pod)) + S.wash(poly(pod), '#b5a880', { size: 16 }) + S.hairs([-2, -1, 0, 1, 2].map((k) => [[204 + k * 9, 86], [204 + k * 10.5, 146], k * 0.03]), { w: 0.4, a: 0.4 }) + S.hatch(pod, { frac: 0.34, gap: 2.4 }) + S.contour(pod, { raw: true, w: 0.95 });
    const cap = S.shapePts([[176, 84, 1], [190, 74], [204, 70], [218, 74], [232, 84, 1], [204, 90]], 6);
    s += S.wash(poly(cap), '#9a8a62', { size: 6, off: 0 }) + S.hairs([-3, -2, -1, 0, 1, 2, 3].map((k) => [[204, 72], [204 + k * 8.4, 86], 0]), { w: 0.5, a: 0.6 }) + S.contour(cap, { raw: true, w: 0.9, strokes: 2 });
    // fireweed pod splitting
    const fp = S.bez([330, 380], [322, 330], [334, 280], [326, 236], 20);
    s += S.ink(fp, { raw: true, w: 2.6, color: '#a8705a', t0: 0.02, t1: 0.3, min: 0.4 }) + S.hair(fp, { w: 0.3, a: 0.5 });
    for (const [sd, bend] of [[-1, -150], [1, 140], [-1, -70], [1, 80]]) s += S.ink(S.arcPts([326, 236], -90 + sd * 14, 46, bend, 12), { raw: true, w: 1.4, color: '#b07a62', t0: 0.02, t1: 0.5 });
    for (let k = 0; k < 7; k++) s += parachute(326 + r(-26, 26), 226 - r(0, 46), r(-140, -40), 2, { silk: 22, n: 9, spread: 120, sl: 4, sw: 1 });
    // rose hip
    s += stalk([70, 250], [84, 300], 1.8, '#7a5a44', 0.1);
    const hip = sampleCR([[84, 300], [68, 312], [64, 338], [78, 356], [92, 356], [106, 338], [102, 312]], true, 6);
    s += S.paper(poly(hip)) + S.wash(poly(hip), S.radial([[0, '#d0703f'], [0.6, '#b9512f'], [1, '#8a3426']], 78, 322, 40), { size: 14 }) + S.hatch(hip, { frac: 0.3, gap: 2.2 }) + S.contour(hip, { raw: true, w: 0.95 });
    for (const a of [50, 75, 100, 125, 150]) s += S.leaf(85, 356, a, r(16, 22), 3.4, '#6a5a40', { kind: 'lance', veins: 0, rib: false, bend: r(-0.3, 0.3) });
    // alder cone and birch seeds
    s += stalk([186, 300], [190, 322], 1.4, '#5f4a3c', 0) + S.woodyCone(190, 322, 84, 44, 28, {});
    [[252, 316, 20], [276, 348, -30], [244, 362, 70]].forEach(([x, y, d]) => { s += S.frame(x, y, d, () => S.form([[-9, 0], [-5, -7], [0, -3], [5, -7], [9, 0], [5, 7], [0, 3], [-5, 7]], '#d9c69a', { size: 4, w: 0.5, a: 0.8, per: 4 }) + S.form([[-2.4, 0], [0, -4.5], [2.4, 0], [0, 4.5]], '#8a6a4a', { size: 2, w: 0.5, per: 4 })); });
    add('seed-study', 'Seeds and pods', 'Botanical', 400, 400, s);
  })();
  seed(1102);
  (() => {
    // milkweed pod splitting: seeds packed like scales, silk spilling out
    let s = '';
    const st = S.bez([150, 452], [170, 400], [190, 360], [196, 318], 20);
    s += S.stem(st, 4, 3, '#8a8a62');
    const pod = sampleCR([[196, 322], [150, 300], [128, 240], [140, 170], [176, 110], [214, 70], [236, 62], [232, 100], [246, 170], [250, 240], [232, 300]], true, 6), d = poly(pod);
    s += S.paper(d) + S.wash(d, S.grad([[0, '#9aa588'], [0.6, '#a9ad8e'], [1, '#8a8f72']], 128, 0, 250, 0), { size: 30, flat: true });
    s += S.stipple(pod, 150, { w: 0.9, a: 0.4, bias: 0.4 }) + S.hatch(pod, { frac: 0.26, gap: 2.8 });
    const open = sampleCR([[200, 304], [176, 250], [176, 180], [200, 120], [226, 78], [222, 130], [224, 200], [216, 262]], true, 6), od = poly(open);
    s += `<path d="${od}" fill="#efe8d8"/>`;
    let seeds = '';
    for (let row = 0; row < 9; row++) for (let k = 0; k < 3; k++) { const y = 286 - row * 20, x = 190 + k * 13 - row * 0.5 + (row % 2 ? 6 : 0); seeds += S.form(S.eggPts(x, y, 9, 6.4, -80 + k * 8), pick(['#8a6444', '#7a5638', '#96704e']), { size: 5, w: 0.5, strokes: 1, per: 4, off: 0 }); }
    s += `<g clip-path="${S.clipD(od)}">${seeds}</g>` + S.contour(open, { raw: true, w: 0.8, strokes: 3 }) + S.contour(pod, { raw: true, w: 1.1, strokes: 5 });
    const silk = []; for (let i = 0; i < 60; i++) { const p = [r(196, 228), r(70, 150)], a = r(-150, -20); silk.push(S.arcPts(p, a, r(30, 70), r(-40, 40), 6)); }
    silk.forEach((pts) => { s += S.hair(pts, { w: 0.35, a: 0.5, color: '#9a968c' }); });
    s += parachute(300, 110, -40, 3, { silk: 44, n: 18, spread: 170, sl: 13, sw: 4.6, col: '#8a6444' }) + parachute(96, 90, -130, 3, { silk: 40, n: 18, spread: 170, sl: 12, sw: 4.4, col: '#7a5638' }) + parachute(330, 220, 10, 3, { silk: 36, n: 16, spread: 170, sl: 11, sw: 4, col: '#8a6444' });
    add('milkweed-pod', 'Milkweed pod', 'Fall', 400, 460, s);
  })();

  // ================================================================== BLOSSOM AND GARDEN
  function blossomTwig(o) {
    const main = o.main;
    let s = '';
    const spurs = o.spurs;
    spurs.forEach(([t, d, L]) => { const p = ptAt(main, t), sp = S.arcPts(p, angAt(main, t) + d, L, r(-14, 14), 10); s += S.twig(sp, 2.2, 1.3, o.bark, { marks: 2, lent: false }); });
    s += S.twig(main, o.w0 || 5, 2, o.bark, { lent: !!o.lent, marks: 18 });
    spurs.forEach(([t, d, L, n], si) => {
      const p = ptAt(main, t), e = polar(p, angAt(main, t) + d, L);
      for (const sd of [-1, 1]) s += S.leaf(e[0], e[1], angAt(main, t) + d + sd * r(50, 90), r(26, 36) * (o.leaf || 1), 9 * (o.leaf || 1), o.leafCol(), { kind: 'elliptic', teeth: 12, tooth: 0.1, veins: 4, petiole: 4 });
      for (let k = 0; k < (n || 3); k++) {
        const a = angAt(main, t) + d + (k - ((n || 3) - 1) / 2) * r(52, 66) + (o.droop ? 90 * o.droop : 0), c = polar(e, a, (o.ped || 22) * r(0.85, 1.25));
        s += stalk(e, c, 0.9, o.pedCol || '#8a9a62', 0.12);
        if ((si + k) % 4 === 3) s += S.bud(c[0], c[1], a, 13, 9, o.bud, { scales: 0 });
        else s += S.flower(c[0], c[1], o.R * r(0.9, 1.08), { n: 5, color: o.petal, base: o.base, tip: o.tip, mid: 0.5, w: 0.46, kind: 'obovate', notch: o.notch || 0, streaks: 2, streak: o.streak, line: o.line, center: 'stamens', ns: 18, cr: 0.22, filament: '#d9cf9a', anther: o.anther || '#c9a245', pistil: '#b9c08a', rot: r(0, 72), tilt: r(-15, 15), squash: r(0.82, 0.96) });
      }
    });
    return s;
  }
  seed(1110);
  add('apple-blossom', 'Apple blossom', 'Spring', 400, 340, blossomTwig({ main: S.bez([14, 262], [130, 228], [240, 206], [352, 136], 50), spurs: [[0.2, -70, 26, 3], [0.48, -84, 30, 3], [0.76, -66, 26, 3], [0.97, -30, 16, 2], [0.36, 70, 20, 2]], bark: '#6a5446', R: 24, petal: '#f3e6e2', base: '#f8f1ec', tip: '#e3b3b6', bud: '#c97f8c', streak: '#d9a6aa', line: '#9a6a70', leafCol: g }));
  seed(1111);
  add('cherry-blossom', 'Cherry blossom', 'Spring', 400, 340, blossomTwig({ main: S.bez([14, 130], [116, 96], [240, 150], [352, 108], 50), spurs: [[0.16, 80, 12, 3], [0.4, 96, 12, 4], [0.64, 84, 12, 3], [0.88, 70, 12, 3], [0.52, -80, 10, 2]], bark: '#5a3f3a', lent: true, w0: 6, R: 21, ped: 38, droop: 0.2, petal: '#f0d5d6', base: '#f7e6e4', tip: '#e2aeb6', notch: 0.12, bud: '#c98a98', streak: '#d99aa6', line: '#9a6672', leaf: 0.8, leafCol: () => pick(['#9a8a5c', '#8a9a62', '#a8845a']), pedCol: '#8a6a52', anther: '#c98a4a' }));
  seed(1112);
  (() => {
    // lilac: two panicles of four-lobed florets over heart-shaped leaves
    let s = '';
    const st = S.bez([180, 474], [172, 400], [188, 330], [180, 262], 20);
    s += S.leaf(178, 330, -150, 104, 38, g(), { kind: 'heart', veins: 6, petiole: 14, bend: 0.06 }) + S.leaf(184, 322, -28, 98, 36, g(), { kind: 'heart', veins: 6, petiole: 14, bend: -0.06 }) + S.leaf(180, 400, -160, 72, 27, g(), { kind: 'heart', veins: 5, petiole: 10 });
    s += S.twig(st, 4.6, 3, '#7a6450', { marks: 6 });
    const panicle = (base, ang, L, W) => {
      let o = stalk(base, polar(base, ang, L), 1.6, '#8a9a62', 0.03), fills = '', dts = [], ticks = [];
      const cols = ['#a995c2', '#9a86b6', '#b8a6cc', '#8f7aae'];
      for (let i = 0; i < 150; i++) {
        const t = Math.pow(r(0, 1), 0.8), w = W * Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) * (1 - t * 0.3), c = polar(polar(base, ang, 18 + t * (L - 18)), ang + 90, r(-w, w));
        if (t > 0.86) { fills += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="2.6" ry="4" fill="#8a70a4" transform="rotate(${f(ang + 90 + r(-30, 30))} ${f(c[0])} ${f(c[1])})"/>`; continue; }
        const rot = r(0, 90), R = r(5, 6.6), col = pick(cols);
        for (let k = 0; k < 4; k++) { const e = polar(c, rot + k * 90, R * 0.62); fills += `<ellipse cx="${f(e[0])}" cy="${f(e[1])}" rx="${f(R * 0.52)}" ry="${f(R * 0.34)}" fill="${col}" transform="rotate(${f(rot + k * 90)} ${f(e[0])} ${f(e[1])})"/>`; if (i % 3 === 0) ticks.push([polar(c, rot + k * 90 + 30, R * 0.9), polar(c, rot + k * 90 - 30, R * 0.9), 0.6]); }
        dts.push(c);
      }
      return o + `<g filter="url(#waM1)">${fills}</g>` + S.hairs(ticks, { w: 0.35, a: 0.5, color: '#4f3f6a' }) + S.dots(dts, { w: 1.5, color: '#5a467a', a: 0.7 });
    };
    s += panicle([180, 266], -108, 180, 40) + panicle([182, 268], -62, 150, 34);
    add('lilac', 'Lilac', 'Spring', 360, 480, s);
  })();
  seed(1113);
  (() => {
    // sweet pea: winged stem, paired leaflets, tendrils, butterfly flowers
    const st = S.bez([140, 436], [200, 360], [150, 270], [216, 176], 50);
    let s = '';
    const tendril = (p, a, L, turns = 2.6) => { const pts = []; for (let i = 0; i <= 36; i++) { const t = i / 36; pts.push(polar(polar(p, a, L * t * 0.8), a + t * 360 * turns, L * 0.16 * (0.2 + t))); } return S.ink(pts, { raw: true, w: 0.8, color: '#7b9468', a: 0.95, t1: 0.5 }); };
    [[0.2, -1], [0.45, 1], [0.7, -1]].forEach(([t, sd]) => { const p = ptAt(st, t), a = angAt(st, t) + sd * 62, e = polar(p, a, 26); s += stalk(p, e, 1.2, '#7b9468', 0); for (const k of [-1, 1]) s += S.leaf(e[0], e[1], a + k * 34, r(48, 58), 14, g(), { kind: 'elliptic', veins: 5, veinFwd: 0.4 }); s += tendril(e, a + sd * 10, 48); });
    s += S.stem(st, 3, 1.4, '#7b9468') + S.hair(st.map((p, i) => [p[0] + 2.2, p[1]]), { w: 0.3, a: 0.4 });
    const pea = (c, deg, k, col) => S.frame(c[0], c[1], deg, () => {
      let o = S.petal(0, 0, -90, 46 * k, 40 * k, col, { kind: 'round', notch: 0.07, wavy: 0.03, base: lighter(col, 0.1), streaks: 7, streakA: 0.3 });
      o += S.petal(0, -2, -128, 30 * k, 12 * k, darker(col, 0.07), { kind: 'elliptic', streaks: 2 }) + S.petal(0, -2, -52, 30 * k, 12 * k, darker(col, 0.07), { kind: 'elliptic', streaks: 2 });
      o += S.petal(0, 0, -90, 16 * k, 7 * k, lighter(col, 0.12), { kind: 'elliptic', streaks: 0 });
      for (const a of [60, 90, 120]) o += S.leaf(0, 2, a, 9 * k, 2.6 * k, '#7b9468', { veins: 0, rib: false });
      return o;
    }, {});
    const top = ptAt(st, 1), hub = polar(top, -70, 40);
    s += stalk(top, hub, 1.4, '#7b9468', 0.1);
    [[[hub[0] + 44, hub[1] - 28], 24, 1, '#cf9aa8'], [[hub[0] - 26, hub[1] - 44], -18, 0.95, '#a99ac8'], [[hub[0] + 12, hub[1] + 22], 60, 0.8, '#e6d9cf']].forEach(([c, d, k, col]) => { s += stalk(hub, [c[0], c[1] + 4], 1, '#7b9468', 0.1) + pea(c, d, k, col); });
    const p2 = ptAt(st, 0.58), h2 = polar(p2, 10, 58);
    s += stalk(p2, h2, 1.2, '#7b9468', -0.15) + pea(h2, 40, 0.86, '#b88aa8') + tendril(top, -120, 54, 3);
    add('sweet-pea', 'Sweet pea', 'Summer', 400, 440, s);
  })();
  /** strawberry hanging from p */
  function strawberry(p, deg, k, ripe = 1) {
    return S.frame(p[0], p[1], deg, () => {
      const pts = [[0, 2], [-15, 4], [-20, 18], [-14, 36], [-4, 48], [2, 51], [8, 47], [16, 34], [20, 17], [14, 4]].map(([x, y]) => [x * k, y * k]);
      const q = sampleCR(pts, true, 6), d = poly(q), col = ripe > 0.6 ? '#b8443e' : '#d9c9a0';
      let s = S.paper(d) + S.wash(d, S.radial([[0, lighter(col, 0.12)], [0.6, col], [1, darker(col, 0.14)]], -6 * k, 14 * k, 44 * k), { size: 14 * k });
      const sd = []; for (let row = 0; row < 6; row++) for (let i = -2; i <= 2; i++) { const x = (i * 7.4 + (row % 2 ? 3.6 : 0)) * k, y = (10 + row * 7) * k; if (S.inside(q, x, y)) sd.push([x, y]); }
      s += S.dots(sd, { w: 2.2 * k, color: ripe > 0.6 ? '#e3cf8a' : '#a8a070', a: 0.95 }) + S.dots(sd, { w: 0.7 * k, a: 0.5 }) + S.hatch(q, { frac: 0.3, gap: 2.4 }) + S.contour(q, { raw: true, w: 0.95 });
      for (const a of [-160, -125, -90, -55, -20]) s += S.leaf(0, 3 * k, a + 180, 13 * k, 4.4 * k, '#6f8a5e', { kind: 'lance', veins: 0, bend: r(-0.2, 0.2) });
      return s;
    });
  }
  S.strawberry = strawberry;
  seed(1114);
  (() => {
    const crown = [200, 372];
    let s = '';
    const tri = (tip, deg, R, col) => { let o = stalk(crown, tip, 1.8, '#8a8a5a', 0.14); for (const a of [-58, 0, 58]) o += S.lobedLeaf(tip[0], tip[1], deg + a, R * (a ? 0.9 : 1), S.SHAPES.strawberry, col, { teeth: 15, tooth: 0.07, jit: 0.015 }); return o; };
    s += tri([120, 250], -40, 78, '#6f8a5e') + tri([282, 236], 34, 74, '#7b9468') + tri([200, 180], 0, 62, '#86a07a');
    [[150, 330, 396, 0, 1.25, 1], [262, 326, 388, 6, 1.05, 1], [216, 340, 392, -4, 0.8, 0.3]].forEach(([x, y, hy, d, k, ripe]) => { s += stalk(crown, [x, y], 1.2, '#8a8a5a', x < 200 ? -0.3 : 0.3) + strawberry([x, y], d, k, ripe); void hy; });
    [[168, 286, 22], [246, 300, 19]].forEach(([x, y, R]) => { s += stalk(crown, [x, y], 1, '#8a8a5a', 0.1) + S.flower(x, y, R, { n: 5, color: '#f6f3ea', base: '#eeead8', w: 0.62, kind: 'round', streaks: 1, line: '#857f72', streak: '#bdb6a2', center: 'dome', cc: '#d9b04a', cr: 0.3, dots: 30, squash: 0.9 }); });
    s += S.ink(S.bez(crown, [260, 392], [320, 372], [372, 392], 20), { raw: true, w: 1.3, color: '#a8705a', t1: 0.4 }) + S.lobedLeaf(372, 392, 60, 20, S.SHAPES.strawberry, '#86a07a', { teeth: 9, tooth: 0.07 });
    add('strawberry-plant', 'Wild strawberry', 'Summer', 400, 420, s);
  })();
  /** raspberry: a thimble of drupelets */
  function raspberry(p, deg, k, col = '#a8404a') {
    return S.frame(p[0], p[1], deg, () => {
      const out = sampleCR([[0, 0], [-13, 4], [-16, 18], [-11, 31], [0, 36], [11, 31], [16, 18], [13, 4]].map(([x, y]) => [x * k, y * k]), true, 6), d = poly(out);
      let s = S.paper(d) + S.wash(d, darker(col, 0.1), { size: 10 * k, off: 0.2 }), dr = '';
      for (let row = 0; row < 6; row++) for (let i = -2; i <= 2; i++) { const x = (i * 6.2 + (row % 2 ? 3.1 : 0)) * k, y = (5 + row * 5.6) * k; if (!S.inside(out, x, y)) continue; dr += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3.5 * k)}" fill="${shade(col, 0.02, 0, 0.03)}" stroke="${INK}" stroke-width=".45" stroke-opacity=".55"/><circle cx="${f(x - 1.1 * k)}" cy="${f(y - 1.2 * k)}" r="${f(0.9 * k)}" fill="#f6dcd8" fill-opacity=".7"/>`; }
      s += `<g clip-path="${S.clipD(d)}">${dr}</g>` + S.contour(out, { raw: true, w: 0.9, strokes: 3 });
      for (const a of [-150, -110, -70, -30]) s += S.leaf(0, 1, a + 180, 10 * k, 3.4 * k, '#7b9468', { kind: 'lance', veins: 0, rib: false });
      return s;
    });
  }
  S.raspberry = raspberry;
  seed(1115);
  (() => {
    const cane = S.bez([70, 436], [110, 320], [180, 200], [320, 96], 50);
    let s = S.stem(cane, 4.4, 2, '#8a6a52');
    const pr = []; for (let i = 0; i < 22; i++) { const t = r(0.03, 0.95), p = ptAt(cane, t), a = angAt(cane, t) + pick([-1, 1]) * r(70, 110); pr.push([p, polar(p, a, r(3, 5)), 0]); } s += S.hairs(pr, { w: 0.7, a: 0.8, color: '#7a4a40' });
    const leafset = (t, sd, L) => { const p = ptAt(cane, t), a = angAt(cane, t) + sd * 66, e = polar(p, a, 40), lo = { kind: 'ovate', teeth: 12, tooth: 0.14, veins: 6, veinFwd: 0.2, under: '#b9c4a8', halfA: 0.5 }; let o = stalk(p, e, 1.4, '#8a8a62', 0.06); for (const k of [-1, 1]) o += S.leaf(...ptAt([p, e], 0.74), a + k * 68, L * 0.82, L * 0.3, g(), { ...lo, petiole: 3 }); return o + S.leaf(e[0], e[1], a + r(-8, 8), L, L * 0.36, g(), lo); };
    s += leafset(0.3, -1, 70) + leafset(0.56, 1, 76) + leafset(0.86, -1, 56);
    const hub = ptAt(cane, 1);
    [[30, 44, 6, 1.2], [-8, 58, -10, 1.1], [58, 24, 16, 1], [-36, 34, -24, 0.9]].forEach(([dx, dy, d, k], i) => { const e = [hub[0] + dx, hub[1] + dy]; s += stalk(hub, e, 1, '#8a8a62', dx > 0 ? 0.25 : -0.25); if (i === 3) s += S.form([[e[0] - 4, e[1]], [e[0] - 5, e[1] + 10], [e[0], e[1] + 18], [e[0] + 5, e[1] + 10], [e[0] + 4, e[1]]], '#efe6cf', { size: 4, w: 0.6, paper: true }) + [-140, -90, -40].map((a) => S.leaf(e[0], e[1], a + 180, 10, 3.4, '#7b9468', { veins: 0, rib: false })).join(''); else s += raspberry(e, d, k, i === 2 ? '#c2625a' : '#a8404a'); });
    add('raspberry-cane', 'Raspberry cane', 'Summer', 400, 440, s);
  })();
  seed(1116);
  (() => {
    // bog blueberry gone crimson, a few berries left
    const main = [[30, 300], [100, 250], [150, 262], [214, 196], [262, 210], [330, 130], [372, 104]];
    const q = sampleCR(main, false, 8);
    let s = '';
    const cols = ['#a8443c', '#b9583e', '#8a3a4a', '#c27a3e', '#9a4a5a', '#7a8a52'];
    for (let i = 1; i < 26; i++) { const t = i / 26.5, p = ptAt(q, t); s += S.leaf(p[0], p[1], angAt(q, t) + (i % 2 ? -1 : 1) * r(40, 80), r(22, 30), r(9, 11.5), pick(cols), { kind: 'obovate', veins: 3, under: '#6a2a34', halfA: 0.35, tipColor: pick(['#7a2a3a', '#c98a3e']) }); }
    [[0.34, 24, 0], [0.62, -26, 22], [0.86, 30, -6]].forEach(([t, d, L]) => { const p = ptAt(q, t), sp = S.arcPts(p, angAt(q, t) + d * 2, 50 + L, d * 0.4, 10); s += S.twig(sp, 1.6, 0.8, '#7a4a44', { marks: 0, lent: false }); for (let i = 1; i <= 5; i++) { const pp = ptAt(sp, i / 5.2); s += S.leaf(pp[0], pp[1], angAt(sp, i / 5.2) + (i % 2 ? -1 : 1) * r(40, 80), r(18, 26), r(8, 10), pick(cols), { kind: 'obovate', veins: 3, tipColor: '#7a2a3a' }); } });
    s += S.twig(q, 3.2, 1.2, '#7a4a44', { marks: 6 });
    [[152, 282], [166, 292], [262, 230], [330, 150], [246, 240]].forEach(([x, y]) => { s += S.berry(x, y, r(9, 11), pick(['#4c5f8c', '#55688f', '#4a557e']), { bloom: 0.3, calyx: 'crown', ca: r(60, 120) }); });
    add('blueberry-fall', 'Blueberry in fall color', 'Fall', 400, 340, s);
  })();
  seed(1117);
  (() => {
    // dwarf birch in tundra fall color: thumbnail leaves with scalloped edges
    const main = S.bez([20, 250], [120, 200], [250, 190], [384, 90], 50);
    let s = '';
    const cols = ['#c2623a', '#b9503a', '#cf8a3e', '#a8443e', '#d6a04a'];
    const leaves = (pts, n, R) => { let o = ''; for (let i = 1; i <= n; i++) o += S.leafOn(pts, i / (n + 0.4), i % 2 ? -1 : 1, R * r(0.8, 1.1), S.SHAPES.aspen, pick(cols), { teeth: 11, tooth: 0.06, roundTeeth: true, petiole: 4, spread: r(40, 80), jit: 0.03, edgeColor: '#8a2a2e', edgeA: 0.4 }); return o; };
    [[0.3, -50, 90, 10], [0.55, 44, 80, -14], [0.76, -40, 70, 12]].forEach(([t, d, L, b]) => { const sp = S.arcPts(ptAt(main, t), angAt(main, t) + d, L, b, 14); s += leaves(sp, 5, 17) + S.twig(sp, 2, 0.9, '#5a4038', { marks: 2, lent: false }); });
    s += leaves(main, 12, 19) + S.twig(main, 3.6, 1.2, '#5a4038', { lent: true, marks: 14 });
    [[0.42, -1], [0.66, 1]].forEach(([t, sd]) => { const p = ptAt(main, t); s += S.catkin(S.arcPts(p, angAt(main, t) - 90 * 1 + sd * 10, 20, 0, 8), 6.5, '#8a6a4a', { tip: 0.7 }); });
    add('dwarf-birch', 'Dwarf birch, autumn', 'Fall', 400, 300, s);
  })();

  // ================================================================== HARVEST
  seed(1120);
  (() => {
    let s = '';
    // bicolored pear gourd
    const g1 = sampleCR([[118, 60], [100, 74], [96, 110], [70, 150], [56, 200], [70, 252], [112, 276], [156, 256], [172, 204], [158, 152], [136, 110], [134, 74]], true, 6), d1 = poly(g1);
    s += S.paper(d1) + S.wash(d1, S.grad([[0, '#d6b85a'], [0.5, '#cfb256'], [0.56, '#7f9456'], [1, '#6f8650']], 0, 60, 0, 276), { size: 30, flat: true });
    let stripes = ''; for (let k = -3; k <= 3; k++) stripes += `<path d="M${116 + k * 3},62Q${114 + k * 16},160 ${114 + k * 14},276" stroke="#efe6b8" stroke-width="3.4" stroke-opacity=".5" fill="none" filter="url(#bl1)"/>`;
    s += `<g clip-path="${S.clipD(d1)}">${stripes}</g>` + S.hatch(g1, { frac: 0.3, gap: 3 }) + S.contour(g1, { raw: true, w: 1.1, strokes: 5 }) + S.ink([[118, 62], [114, 44], [122, 30]], { w: 4.6, color: '#8a8558', t0: 0.05, t1: 0.2, min: 0.6 }) + S.hair([[117, 60], [116, 44], [122, 32]], { w: 0.4, a: 0.6 });
    // small warty pumpkin gourd
    const c2 = [236, 226], g2 = []; for (let i = 0; i < 40; i++) { const th = (i / 40) * Math.PI * 2; g2.push([c2[0] + 62 * Math.cos(th), c2[1] + 46 * Math.sin(th) * (0.93 + 0.07 * Math.abs(Math.cos(Math.PI * 2.5 * Math.cos(th))))]); }
    s += S.paper(poly(g2)) + S.wash(poly(g2), S.radial([[0, '#d99652'], [0.7, '#c47a3e'], [1, '#a8602e']], c2[0] - 18, c2[1] - 16, 80), { size: 26, flat: true });
    const warts = []; for (let i = 0; i < 40; i++) { const p = [c2[0] + r(-56, 56), c2[1] + r(-40, 40)]; if (S.inside(g2, p[0], p[1])) warts.push(p); }
    s += warts.map((p) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r(2, 4.4))}" fill="#dba866" stroke="${INK}" stroke-width=".45" stroke-opacity=".5"/>`).join('');
    for (const k of [-0.6, -0.2, 0.2, 0.6]) s += S.ink([[c2[0] + k * 20, c2[1] - 42], [c2[0] + k * 66, c2[1]], [c2[0] + k * 30, c2[1] + 44]], { w: 0.7, a: 0.5 });
    s += S.hatch(g2, { frac: 0.3, gap: 2.8 }) + S.contour(g2, { raw: true, w: 1.1, strokes: 5 }) + S.ink([[c2[0], c2[1] - 44], [c2[0] + 4, c2[1] - 60], [c2[0] + 14, c2[1] - 66]], { w: 5, color: '#8a8558', t0: 0.05, t1: 0.2, min: 0.6 });
    // crookneck
    const g3 = sampleCR([[330, 60], [352, 52], [372, 66], [366, 100], [348, 140], [362, 190], [372, 236], [350, 272], [312, 276], [290, 248], [296, 200], [318, 150], [330, 110], [338, 84]], true, 6);
    s += S.paper(poly(g3)) + S.wash(poly(g3), S.grad([[0, '#e3d08a'], [1, '#cdb060']], 290, 0, 372, 0), { size: 24, flat: true }) + S.stipple(g3, 90, { w: 1.6, a: 0.3, color: '#a8884a' }) + S.hatch(g3, { frac: 0.3, gap: 3 }) + S.contour(g3, { raw: true, w: 1.1, strokes: 5 }) + S.ink([[334, 62], [322, 52], [318, 40]], { w: 4.4, color: '#8a8558', t0: 0.05, t1: 0.2, min: 0.6 });
    s += S.ground(40, 390, 280, { grass: 0, color: '#b0a480', a: 0.45, h: 0.8 });
    add('gourds', 'Gourds', 'Fall', 420, 310, s);
  })();
  seed(1121);
  (() => {
    // flint corn, husks pulled back
    let s = '';
    const ear = (x, y, deg, L, W, palette) => S.frame(x, y, deg, () => {
      let o = '';
      for (const [a, hl, b] of [[-204, 0.64, 50], [-160, 0.7, -60], [-180, 0.74, 14], [-142, 0.52, 44], [-220, 0.56, -40]]) { const pts = S.arcPts([0, 0], a, L * hl, b, 14); o += `<path d="${A.taper(pts, W * 0.8, 1)}" fill="${pick(['#d9c79a', '#cdb888', '#e0d0a8'])}" fill-opacity=".95"/>` + S.ink(pts, { raw: true, w: 0.7, a: 0.7 }) + S.hair(pts.map((p) => [p[0], p[1] + 3]), { w: 0.3, a: 0.4 }); }
      const out = sampleCR([[0, -W * 0.5], [L * 0.3, -W * 0.56], [L * 0.7, -W * 0.46], [L * 0.94, -W * 0.22], [L, 0], [L * 0.94, W * 0.22], [L * 0.7, W * 0.46], [L * 0.3, W * 0.56], [0, W * 0.5], [-W * 0.16, 0]], true, 6), d = poly(out);
      let k = '';
      const rows = 8, cols = Math.round(L / (W * 0.15));
      for (let c = 0; c < cols; c++) for (let rw = 0; rw < rows; rw++) { const xx = (c + 0.5 + (rw % 2 ? 0.3 : 0)) * (L / cols), env = Math.sqrt(Math.max(0, 1 - Math.pow((xx / L - 0.42) / 0.62, 2))), yy = ((rw + 0.5) / rows - 0.5) * W * 1.1 * env; k += `<ellipse cx="${f(xx)}" cy="${f(yy)}" rx="${f((L / cols) * 0.54)}" ry="${f((W * 1.1 * env) / rows * 0.56)}" fill="${shade(pick(palette), 0, 0, 0.03)}" stroke="${INK}" stroke-width=".4" stroke-opacity=".45"/>`; }
      o += S.paper(d) + `<path d="${d}" fill="#7a5a3a"/>` + `<g clip-path="${S.clipD(d)}"><g filter="url(#wfM0)">${k}</g><path d="${d}" fill="#3a2a1c" fill-opacity=".3" transform="translate(0,${f(W * 0.5)})" filter="url(#bl4)"/></g>`;
      return o + S.contour(out, { raw: true, w: 1.1, strokes: 5 });
    });
    s += ear(150, 196, 78, 236, 60, ['#7a2e34', '#8a3a3a', '#c9953e', '#e6d6a0', '#5a2a3a', '#b0643f']);
    s += ear(244, 188, 98, 250, 62, ['#d6aa4a', '#e3c66a', '#c9953e', '#e6d6a0', '#b0643f', '#56607a']);
    add('indian-corn', 'Flint corn', 'Fall', 400, 460, s);
  })();
  seed(1122);
  (() => {
    // apple and pear, a windfall study
    let s = S.ground(40, 370, 268, { grass: 0, color: '#b0a480', a: 0.4, h: 0.8 });
    const pear = sampleCR([[122, 66], [104, 80], [98, 118], [74, 160], [62, 208], [80, 252], [122, 270], [164, 252], [182, 208], [170, 160], [146, 118], [140, 80]], true, 6), pd = poly(pear);
    s += S.paper(pd) + S.wash(pd, S.radial([[0, '#d6cc7a'], [0.6, '#bfb866'], [1, '#9aa052']], 100, 170, 130), { size: 30, flat: true });
    s += `<g clip-path="${S.clipD(pd)}"><ellipse cx="150" cy="210" rx="34" ry="52" fill="#c98a5a" fill-opacity=".4" filter="url(#bl8)"/></g>` + S.stipple(pear, 120, { w: 1, a: 0.4, color: '#7a6a3a', bias: 0.3 }) + S.hatch(pear, { frac: 0.3, gap: 3 }) + S.contour(pear, { raw: true, w: 1.15, strokes: 5 });
    s += S.ink([[122, 68], [126, 48], [136, 34]], { w: 3.6, color: '#6a5440', t0: 0.05, t1: 0.2, min: 0.6 }) + S.leaf(128, 50, -28, 52, 16, '#7b9468', { kind: 'elliptic', veins: 5, teeth: 14, tooth: 0.06 });
    const ap = sampleCR([[282, 128], [262, 116], [232, 126], [214, 160], [216, 208], [238, 252], [268, 266], [284, 258], [300, 266], [330, 252], [352, 208], [354, 160], [336, 126], [306, 116]], true, 6), ad = poly(ap);
    s += S.paper(ad) + S.wash(ad, S.radial([[0, '#cf8a6a'], [0.5, '#b8544a'], [1, '#8f3a3a']], 262, 168, 120), { size: 30, flat: true });
    let st = ''; for (let k = 0; k < 16; k++) { const x = 220 + k * 9; st += `<path d="M${284 + (x - 284) * 0.3},124Q${x + r(-4, 4)},190 ${284 + (x - 284) * 0.5},266" stroke="${pick(['#d9b06a', '#c9a05a', '#a8443e'])}" stroke-width="${f(r(1.4, 3.4))}" stroke-opacity=".45" fill="none" filter="url(#bl1)"/>`; }
    s += `<g clip-path="${S.clipD(ad)}">${st}<ellipse cx="250" cy="160" rx="12" ry="22" fill="#f6e6d0" fill-opacity=".45" transform="rotate(20 250 160)" filter="url(#bl2)"/></g>` + S.hatch(ap, { frac: 0.3, gap: 3 }) + S.contour(ap, { raw: true, w: 1.15, strokes: 5 });
    s += S.ink([[270, 126], [284, 134], [298, 126]], { w: 0.9, a: 0.7 }) + S.ink([[284, 132], [286, 108], [296, 92]], { w: 3.4, color: '#6a5440', t0: 0.05, t1: 0.2, min: 0.6 });
    add('pear-apple', 'Pear and apple', 'Fall', 400, 300, s);
  })();

  // ================================================================== MUSHROOMS AND SPRING SHOOTS
  seed(1130);
  (() => {
    // shaggy manes at three ages
    let s = '';
    const mane = (x, y, h, w, age) => {
      const stem = sampleCR([[x - w * 0.24, y], [x - w * 0.2, y - h * 0.5], [x + w * 0.2, y - h * 0.5], [x + w * 0.24, y], [x, y + 4]], true, 6);
      let o = S.paper(poly(stem)) + S.wash(poly(stem), '#ebe5d6', { size: 8 }) + S.hatch(stem, { frac: 0.4, gap: 2 }) + S.contour(stem, { raw: true, w: 0.9 });
      const ch = h * (0.62 - age * 0.14), top = y - h, flare = 1 + age * 0.5;
      const cap = sampleCR([[x, top], [x - w * 0.34, top + ch * 0.12], [x - w * 0.5, top + ch * 0.5], [x - w * 0.52 * flare, top + ch], [x, top + ch + 4], [x + w * 0.52 * flare, top + ch], [x + w * 0.5, top + ch * 0.5], [x + w * 0.34, top + ch * 0.12]], true, 6), d = poly(cap);
      o += S.paper(d) + S.wash(d, S.grad([[0, '#d9c8a4'], [0.25, '#f1ece0'], [0.8, '#ece6d8'], [1, age > 0.3 ? '#3a3230' : '#d6cfc0']], 0, top, 0, top + ch), { size: 20 });
      const sc = []; for (let i = 0; i < 34; i++) { const px = x + r(-w * 0.45, w * 0.45), py = top + r(ch * 0.12, ch * 0.95); if (!S.inside(cap, px, py)) continue; sc.push([[px - 4, py - 3], [px, py + 4], 0.3], [[px, py + 4], [px + 4, py - 3], 0.3]); o += `<path d="M${f(px - 4)},${f(py - 3)}Q${f(px)},${f(py + 6)} ${f(px + 4)},${f(py - 3)}Z" fill="#c9a87a" fill-opacity=".6"/>`; }
      o += S.hairs(sc, { w: 0.5, a: 0.6 }) + S.hatch(cap, { frac: 0.3, gap: 2.6 }) + S.contour(cap, { raw: true, w: 1, strokes: 4 });
      if (age > 0.3) for (let i = 0; i < 7; i++) { const px = x + r(-w * 0.6, w * 0.6); o += S.ink([[px, top + ch], [px + r(-1, 1), top + ch + r(8, 22)]], { w: r(1.4, 2.6), color: '#2e2826', t0: 0.05, t1: 0.5, a: 0.85 }); }
      return o;
    };
    s += mane(232, 430, 250, 64, 0.8) + mane(124, 436, 300, 70, 0) + mane(182, 440, 150, 52, 0) + S.ground(50, 300, 438, { grass: 26 });
    add('shaggy-mane', 'Shaggy manes', 'Fall', 340, 470, s);
  })();
  seed(1131);
  (() => {
    let s = '';
    const puff = (x, y, R, pore) => {
      const pts = [[x, y - R], [x - R * 0.8, y - R * 0.66], [x - R, y - R * 0.05], [x - R * 0.7, y + R * 0.5], [x - R * 0.3, y + R * 0.8], [x + R * 0.3, y + R * 0.8], [x + R * 0.7, y + R * 0.5], [x + R, y - R * 0.05], [x + R * 0.8, y - R * 0.66]];
      const q = sampleCR(pts, true, 6), d = poly(q);
      let o = S.paper(d) + S.wash(d, S.radial([[0, '#f1ead8'], [0.6, '#e0d4b8'], [1, '#bfae8a']], x - R * 0.3, y - R * 0.4, R * 1.5), { size: R * 0.5 });
      o += S.stipple(q, Math.round(R * R * 0.09), { w: 1.3, a: 0.4, color: '#8a7450', bias: 0.3 }) + S.stipple(q, Math.round(R * R * 0.05), { w: 0.6, a: 0.5 }) + S.hatch(q, { frac: 0.3, gap: 2.6 }) + S.contour(q, { raw: true, w: 1, strokes: 4 });
      if (pore) o += S.form(circ([x + R * 0.1, y - R * 0.82], R * 0.14, 8, 0.2), '#5a4636', { size: 3, w: 0.6 });
      return o;
    };
    s += puff(250, 196, 46, true) + puff(150, 178, 62, false) + puff(318, 222, 28, false) + puff(206, 232, 24, false) + S.ground(50, 370, 248, { grass: 30, gh: 0.8 });
    add('puffballs', 'Puffballs', 'Fall', 400, 290, s);
  })();
  seed(1132);
  (() => {
    // morels: pitted caps on pale hollow stems
    let s = '';
    const morel = (x, y, h, w, lean) => S.frame(x, y, lean, () => {
      const stem = sampleCR([[-w * 0.3, 0], [-w * 0.26, -h * 0.4], [w * 0.26, -h * 0.4], [w * 0.3, 0], [0, 5]], true, 6);
      let o = S.paper(poly(stem)) + S.wash(poly(stem), '#e6dcc4', { size: 8 }) + S.stipple(stem, 40, { w: 0.7, a: 0.4 }) + S.hatch(stem, { frac: 0.4, gap: 2 }) + S.contour(stem, { raw: true, w: 0.9 });
      const cap = sampleCR([[0, -h], [-w * 0.3, -h * 0.9], [-w * 0.5, -h * 0.62], [-w * 0.46, -h * 0.4], [0, -h * 0.34], [w * 0.46, -h * 0.4], [w * 0.5, -h * 0.62], [w * 0.3, -h * 0.9]], true, 6), d = poly(cap);
      o += S.paper(d) + S.wash(d, '#b89a6a', { size: 14 });
      let pits = '', ridge = '';
      for (let i = 0; i < 60; i++) { const px = r(-w * 0.5, w * 0.5), py = r(-h, -h * 0.34); if (!S.inside(cap, px, py)) continue; const pit = circ([px, py], r(4, 7.5), 7, 0.25).map(([a, b]) => [px + (a - px) * 0.7, b]); pits += `<path d="${smooth(pit)}" fill="${pick(['#5f4630', '#6b5038', '#52402c'])}" fill-opacity=".8"/>`; ridge += S.hair(pit.concat([pit[0]]), { w: 0.45, a: 0.55 }); }
      o += `<g clip-path="${S.clipD(d)}">${pits}${ridge}</g>` + S.contour(cap, { raw: true, w: 1, strokes: 4 });
      return o;
    });
    s += morel(132, 388, 250, 96, -6) + morel(238, 394, 180, 76, 8) + S.ground(50, 320, 392, { grass: 22 }) + S.leaf(260, 392, -20, 60, 18, '#a8884a', { kind: 'ovate', veins: 5, teeth: 10, tooth: 0.1 });
    add('morels', 'Morels', 'Spring', 360, 420, s);
  })();
  seed(1133);
  (() => {
    // fiddleheads uncoiling
    let s = '';
    const crosier = (x, y, h, lean, turns, R) => {
      const top = [x + lean, y - h], st = S.bez([x, y], [x, y - h * 0.5], [top[0] - lean * 0.5, top[1] + h * 0.3], top, 30);
      const sp = []; for (let i = 0; i <= 50; i++) { const t = i / 50, a = -90 + t * 360 * turns, rr = R * (1 - t * 0.82); sp.push([top[0] + R + Math.cos((a + 90 + 90) * D2R) * rr, top[1] + Math.sin((a + 90 + 90) * D2R) * rr]); }
      const all = st.concat(sp.slice(1));
      let o = `<path d="${A.taper(all, 9, 3)}" fill="${pick(['#7f9a5e', '#8aa066'])}" fill-opacity=".95" filter="url(#waM0)"/>` + S.ink(all.map((p, i) => p), { raw: true, w: 0.8, a: 0.7 });
      const sc = []; for (let i = 0; i < 46; i++) { const t = r(0.05, 0.8), p = ptAt(all, t), a = angAt(all, t) + pick([-1, 1]) * r(60, 120); sc.push([p, polar(p, a, r(4, 9)), r(-0.3, 0.3)]); }
      o += S.hairs(sc, { w: 0.8, a: 0.75, color: '#8a5a38' });
      const pin = []; for (let i = 6; i < 44; i += 2) { const p = sp[i], c = [top[0] + R, top[1]]; pin.push([p, [lerp(p[0], c[0], 0.4), lerp(p[1], c[1], 0.4)], 0.2]); }
      return o + S.hairs(pin, { w: 1.1, a: 0.8, color: '#6f8a52' });
    };
    s += crosier(120, 430, 240, -14, 1.6, 30) + crosier(178, 432, 310, 6, 1.9, 36) + crosier(236, 430, 190, 22, 1.4, 26) + S.ground(60, 300, 430, { grass: 14, color: '#8a7a5a' });
    add('fiddleheads', 'Fiddleheads', 'Spring', 360, 450, s);
  })();
  seed(1134);
  (() => {
    // red clover in flower
    let s = '';
    const st = S.bez([176, 462], [170, 380], [190, 280], [180, 170], 30);
    s += S.cloverLeaf(118, 320, 46, 3, -150, { stalk: 0.01 }) + stalk(ptAt(st, 0.36), [118, 320], 1.6, '#7f9460', 0.1) + S.cloverLeaf(252, 276, 42, 3, -30, { stalk: 0.01 }) + stalk(ptAt(st, 0.5), [252, 276], 1.6, '#7f9460', -0.1);
    s += S.stem(st, 3.4, 2.4, '#7f9460') + S.cloverLeaf(180, 196, 32, 3, -90, { stalk: 0.01 });
    const hc = [180, 134];
    for (let i = 0; i < 90; i++) { const a = r(-215, 35), d = Math.pow(r(0, 1), 0.6) * 30, c = polar([hc[0], hc[1] - 6], a, d); s += S.petal(c[0], c[1] + 8, a + r(-12, 12), r(15, 22), 4.4, shade(pick(['#c58aa6', '#b8789a', '#d19ab2', '#ad6c90']), 0, 0, 0.03), { kind: 'lance', base: '#efdde0', mid: 0.35, streaks: 1, lineA: 0.5 }); }
    add('clover-blossom', 'Red clover', 'Summer', 360, 470, s);
  })();
  seed(1135);
  (() => {
    // wood sorrel: the shamrock, with one veined flower
    let s = '';
    const base = [176, 372];
    const tre = (c, R, rot) => { let o = stalk(base, c, 1.3, '#8a9a6a', (c[0] - base[0]) * 0.002); for (let k = 0; k < 3; k++) o += S.petal(c[0], c[1], rot + k * 120 + r(-6, 6), R, R * 0.52, pick(['#7d9a6b', '#86a57a', '#74925f']), { kind: 'spoon', notch: 0.2, streaks: 1, streak: '#4f6a45', streakA: 0.6, line: INK, lineA: 0.55, base: '#6f8c5e' }); return o; };
    s += tre([96, 210], 52, -90) + tre([252, 190], 56, -70) + tre([176, 120], 48, -110) + tre([150, 290], 36, -80);
    s += stalk(base, [240, 300], 1, '#8a9a6a', 0.2) + S.flower(240, 296, 26, { n: 5, color: '#f6f1ec', base: '#f1e8c8', tip: '#f4e6ea', w: 0.5, kind: 'obovate', streaks: 4, streak: '#b8789a', streakA: 0.55, line: '#857f72', center: 'eye', cc: '#e9dc9a', cc2: '#c9b04a', cr: 0.16, squash: 0.9 });
    add('wood-sorrel', 'Shamrock (wood sorrel)', 'Spring', 340, 390, s);
  })();
  seed(1136);
  (() => {
    // cotton grass
    let s = '';
    [[130, -100, 230, -10], [176, -84, 200, 14], [156, -92, 150, -20]].forEach(([x, d, L, b]) => { s += S.blade(x, 470, d, L, 3.2, '#86975f', { bend: b }); });
    [[150, 380, -22], [182, 430, 4], [208, 350, 26], [124, 300, -44]].forEach(([x, h, lean]) => {
      const top = [x + lean, 470 - h], st = S.bez([x, 470], [x, 470 - h * 0.5], [top[0] - lean * 0.6, top[1] + h * 0.3], top, 30);
      s += S.stem(st, 1.8, 1.1, '#8a9462');
      const c = [top[0] + lean * 0.12, top[1] - 12], tuft = circ(c, 22, 12, 0.18).map(([a, b]) => [a, c[1] + (b - c[1]) * 0.82]);
      s += `<path d="${smooth(tuft)}" fill="#f8f6f0" fill-opacity=".95"/><path d="${smooth(tuft)}" fill="#b9b8b0" fill-opacity=".4" transform="translate(4,8)" filter="url(#bl2)" clip-path="none"/>`;
      const hs = []; for (let i = 0; i < 70; i++) { const a = r(-220, 40), l = r(12, 27); hs.push([polar(top, a, 3), polar(c, a + r(-10, 10), l), r(-0.2, 0.2)]); }
      s += S.hairs(hs, { w: 0.4, a: 0.45, color: '#8a8a82' }) + S.hairs(hs.slice(0, 26), { w: 0.6, a: 0.9, color: '#fbfaf6' });
      s += S.leaf(top[0], top[1], 80 + lean, 12, 3, '#8a7a52', { veins: 0, rib: false }) + S.leaf(top[0], top[1], 110 + lean, 10, 3, '#8a7a52', { veins: 0, rib: false });
    });
    add('cotton-grass', 'Cotton grass', 'Summer', 340, 480, s);
  })();
  seed(1137);
  (() => {
    // monkshood: hooded flowers up a spike, deeply cut leaves
    const st = S.bez([170, 474], [166, 360], [180, 240], [172, 60], 40);
    let s = S.lobedLeaf(120, 400, -66, 84, S.SHAPES.geranium, '#6f8a5e', { petiole: 36, petioleColor: '#7b8a62', teeth: 26, tooth: 0.02 }) + S.lobedLeaf(226, 360, 62, 76, S.SHAPES.geranium, '#7b9468', { petiole: 36, petioleColor: '#7b8a62', teeth: 26, tooth: 0.02 });
    s += S.stem(st, 3.4, 1.4, '#7b8a62');
    const hood = (c, sd, k, col) => S.frame(c[0], c[1], 0, () => {
      const pts = [[0, 4], [-9, 0], [-14, -12], [-10, -26], [0, -32], [10, -27], [16, -14], [14, -2], [20, 8], [10, 14], [0, 10]].map(([x, y]) => [x * k * sd, y * k]);
      return S.form(pts, col, { size: 9 * k, w: 0.8, ic: darker(col, 0.4), paper: true, hatch: { frac: 0.3, gap: 1.8, a: 0.3 } }) + S.petal(0, 6 * k, 90 + sd * -20, 16 * k, 6 * k, lighter(col, 0.06), { kind: 'elliptic', streaks: 1 }) + S.petal(0, 6 * k, 90 + sd * 30, 14 * k, 5 * k, darker(col, 0.04), { kind: 'elliptic', streaks: 1 });
    });
    for (let i = 0; i < 11; i++) { const t = 0.42 + i * 0.05, p = ptAt(st, t), sd = i % 2 ? 1 : -1, k = 1.05 - i * 0.055, c = [p[0] + sd * (22 - i), p[1] - 4]; s += stalk(p, [c[0], c[1] + 4], 0.9, '#7b8a62', sd * 0.2); if (i > 8) s += S.bud(c[0], c[1], -90 + sd * 30, 10, 6, '#6a639a', { scales: 0 }); else s += hood(c, sd, k, pick(['#5f5a9a', '#6a63a6', '#565090'])); }
    add('monkshood', 'Monkshood', 'Summer', 340, 480, s);
  })();

  // ================================================================== WINTER GREENS AND HOLIDAYS
  seed(1140);
  (() => {
    // spruce bough under fresh snow
    const main = S.bez([20, 96], [130, 110], [270, 150], [404, 214], 60);
    let s = S.spruceBranch(main, { n: 7, len: 74, band: '#c3ccbd', w0: 5.6, nl: 13, twigs: true });
    const cap = (t, L, th) => { const p = ptAt(main, t), a = angAt(main, t); const pts = [polar(p, a, -L / 2), polar(polar(p, a, -L * 0.25), a - 90, th), polar(polar(p, a, L * 0.1), a - 90, th * 1.2), polar(polar(p, a, L * 0.4), a - 90, th * 0.7), polar(p, a, L / 2), polar(polar(p, a, L * 0.2), a + 90, th * 0.3), polar(polar(p, a, -L * 0.2), a + 90, th * 0.36)]; return S.snow(pts); };
    s += cap(0.16, 96, 15) + cap(0.42, 110, 18) + cap(0.68, 90, 15) + cap(0.9, 60, 11);
    s += S.dots([[60, 190], [330, 110], [180, 240], [370, 280], [300, 60]], { w: 5, color: '#fbfaf7', a: 1 }) + S.dots([[61, 191], [331, 111], [181, 241], [371, 281], [301, 61]], { w: 5.6, color: '#8f9fb0', a: 0.22 });
    add('snowy-bough', 'Snowy spruce bough', 'Winter', 420, 300, s);
  })();
  /** ribbon bow in pen and wash */
  function bow(x, y, k, col = '#a8504a') {
    return S.frame(x, y, 0, () => {
      let s = '';
      for (const sx of [-1, 1]) {
        const tail = S.shapePts([[sx * 4, 4, 1], [sx * 26, 30], [sx * 34, 64, 1], [sx * 22, 56, 1], [sx * 14, 68, 1], [sx * 8, 36]].map(([a, b, c]) => [a * k, b * k, c]), 6);
        s += S.paper(poly(tail)) + S.wash(poly(tail), darker(col, 0.06), { size: 6 * k }) + S.hatch(tail, { frac: 0.4, gap: 2 }) + S.contour(tail, { raw: true, w: 0.9, strokes: 3 });
      }
      for (const sx of [-1, 1]) {
        const loop = [[0, 0], [sx * 20, -20], [sx * 46, -24], [sx * 56, -6], [sx * 46, 12], [sx * 20, 10]].map(([a, b]) => [a * k, b * k]), q = sampleCR(loop, true, 6);
        s += S.paper(poly(q)) + S.wash(poly(q), col, { size: 8 * k }) + S.form([[sx * 14 * k, -4 * k], [sx * 30 * k, -12 * k], [sx * 44 * k, -6 * k], [sx * 30 * k, 2 * k]], darker(col, 0.2), { size: 4 * k, ink: false, a: 0.6 }) + S.hatch(q, { frac: 0.34, gap: 2 }) + S.contour(q, { raw: true, w: 0.95, strokes: 3 });
      }
      return s + S.form(circ([0, 0], 8.5 * k, 8, 0.1), darker(col, 0.05), { size: 5 * k, w: 0.9, paper: true });
    });
  }
  S.bow = bow;
  seed(1141);
  (() => {
    // spruce wreath with cones, berries and a bow
    const c = [200, 196], R = 128;
    let s = '';
    for (let i = 0; i < 30; i++) { const a = (i / 30) * 360 + r(-5, 5), p = polar(c, a, R + (i % 2 ? 11 : -10)); s += S.spruceSprig(S.arcPts(p, a + 90 + (i % 2 ? 20 : -22), r(62, 78), i % 2 ? -16 : 16, 16), { band: '#c3ccbd', nl: 12.5, w0: 2.6, cols: i % 3 ? undefined : ['#5f7a66', '#6c8672', '#52705c'] }); }
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 360 + 14, p = polar(c, a, R); s += S.spruceSprig(S.arcPts(p, a + 90, 58, -14, 14), { band: '#c3ccbd', nl: 11, w0: 2.2 }); }
    [[-52, 28], [34, -30], [168, 26]].forEach(([a, tilt]) => { const p = polar(c, a, R); s += S.cone(p[0], p[1], tilt, 50, 24, {}); });
    [20, 84, 130, 200, 250, 310].forEach((a) => { const p = polar(c, a, R + r(-8, 8)); for (let k = 0; k < 3; k++) s += S.berry(p[0] + r(-9, 9), p[1] + r(-9, 9), r(5, 6.4), pick(['#a8433d', '#b24a40']), { calyx: 'tip' }); });
    s += bow(200, 330, 1.25, '#a8504a');
    add('evergreen-wreath', 'Evergreen wreath', 'Holidays', 400, 420, s);
  })();
  seed(1142);
  (() => {
    // candle in a brass chamberstick with holly
    let s = '';
    const dish = sampleCR([[60, 330], [80, 350], [160, 360], [240, 350], [260, 330], [240, 324], [160, 330], [80, 324]], true, 6);
    s += S.form([[236, 318], [268, 300], [290, 316], [280, 340], [256, 344], [262, 326]], '#b99a52', { size: 6, w: 0.9, paper: true });
    s += S.paper(poly(dish)) + S.wash(poly(dish), S.grad([[0, '#c9aa5e'], [0.5, '#dcc27a'], [1, '#a8843e']], 60, 0, 260, 0), { size: 14 }) + S.hatch(dish, { frac: 0.4, gap: 2.4 }) + S.contour(dish, { raw: true, w: 1 });
    const cup = S.shapePts([[136, 330, 1], [138, 300], [182, 300], [184, 330, 1]], 6);
    s += S.paper(poly(cup)) + S.wash(poly(cup), '#c9aa5e', { size: 10 }) + S.hatch(cup, { frac: 0.4, gap: 2.2 }) + S.contour(cup, { raw: true, w: 1 });
    const candle = S.shapePts([[144, 302, 1], [146, 120], [152, 112], [160, 116], [168, 110], [174, 120], [176, 302, 1]], 6);
    s += S.paper(poly(candle)) + S.wash(poly(candle), S.grad([[0, '#efe6d0'], [0.5, '#f6f0e2'], [1, '#d6c9aa']], 144, 0, 176, 0), { size: 14 });
    s += S.ink([[150, 122], [149, 150], [152, 168]], { w: 3.6, color: '#f1ead8', a: 1, t1: 0.4 }) + S.hair([[147.5, 124], [147, 150], [150.5, 170], [153.5, 166], [152, 124]], { w: 0.4, a: 0.5 }) + S.hatch(candle, { frac: 0.36, gap: 2.4, a: 0.3 }) + S.contour(candle, { raw: true, w: 1, strokes: 4 });
    s += S.ink([[160, 116], [161, 104], [163, 98]], { w: 1.4, color: '#2e2826' });
    const halo = circ([162, 74], 40, 12, 0.02);
    s += `<path d="${smooth(halo)}" fill="${S.radial([[0, '#f6e2a0', 0.55], [1, '#f6e2a0', 0]], 162, 74, 40)}"/>`;
    const flame = S.shapePts([[162, 38, 1], [152, 66], [150, 86], [160, 100], [170, 96], [174, 82], [170, 62]], 6);
    s += S.wash(poly(flame), S.grad([[0, '#f6e6a8'], [0.6, '#e9b85a'], [1, '#c9703a']], 0, 40, 0, 100), { size: 8, off: 0 }) + `<path d="M162,70Q157,86 162,96Q168,88 162,70Z" fill="#fbf6e4" fill-opacity=".9"/>` + S.contour(flame, { raw: true, w: 0.7, color: '#8a5a2e', strokes: 2, a: 0.7 });
    s += S.lobedLeaf(120, 336, -100, 96, S.SHAPES.holly, '#3f5e4a', { gloss: true }) + S.lobedLeaf(126, 342, -58, 80, S.SHAPES.holly, '#476650', { gloss: true }) + S.lobedLeaf(200, 340, 84, 86, S.SHAPES.holly, '#3a5545', { gloss: true });
    [[130, 338], [146, 346], [122, 350], [140, 328]].forEach(([x, y]) => { s += S.berry(x, y, r(8, 9.5), '#a63f36', { calyx: 'star' }); });
    add('candle-holly', 'Candle and holly', 'Holidays', 320, 380, `<g transform="translate(0,-8)">${s}</g>`);
  })();
  seed(1143);
  (() => {
    // winter spice: dried orange slices, cinnamon, star anise
    let s = '';
    const slice = (c, R, rot) => { const out = sampleCR(circ(c, R, 16, 0.03), true, 4), d = poly(out); let o = S.paper(d) + S.wash(d, '#c98a3e', { size: R * 0.4 }); for (let k = 0; k < 10; k++) { const a0 = rot + k * 36 + 3, seg = [polar(c, a0 + 15, R * 0.1)]; for (let a = a0; a <= a0 + 30; a += 6) seg.push(polar(c, a, R * 0.84)); const q = sampleCR(seg, true, 4); o += `<path d="${poly(q)}" fill="${shade('#dba050', 0, 0, 0.03)}" fill-opacity=".9"/>` + S.hairs([[polar(c, a0 + 15, R * 0.2), polar(c, a0 + 8, R * 0.76), 0.03], [polar(c, a0 + 15, R * 0.2), polar(c, a0 + 22, R * 0.76), -0.03]], { w: 0.35, a: 0.4, color: '#8a5a2a' }) + S.contour(q, { raw: true, w: 0.5, a: 0.55, strokes: 2, color: '#7a4a22' }); } return o + S.contour(out, { raw: true, w: 1, strokes: 4 }) + S.hair(circ(c, R * 0.9, 20, 0.01).concat([polar(c, 0, R * 0.9)]), { w: 0.4, a: 0.4 }); };
    s += slice([110, 120], 78, 10) + slice([200, 190], 62, 40);
    const stick = (x, y, deg, L) => S.frame(x, y, deg, () => { const body = S.shapePts([[0, -11, 1], [L, -11, 1], [L + 4, 0], [L, 11, 1], [0, 11, 1], [-4, 0]], 6); let o = S.paper(poly(body)) + S.wash(poly(body), S.grad([[0, '#9a6a44'], [0.5, '#b07e54'], [1, '#7a4e32']], 0, -11, 0, 11), { size: 10 }); o += S.hairs([[[2, -3], [L - 2, -4], 0.01], [[4, 4], [L - 6, 3], 0.01], [[10, -7], [L * 0.6, -7.5], 0]], { w: 0.5, a: 0.5 }) + S.hatch(body, { frac: 0.4, gap: 2 }) + S.contour(body, { raw: true, w: 0.95 }); const sp = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = t * 540; sp.push([L + 1 + Math.cos(a * D2R) * 2.6 * (1 - t), Math.sin(a * D2R) * 9 * (1 - t * 0.8)]); } return o + S.ink(sp, { raw: true, w: 0.7 }); });
    s += stick(236, 80, 24, 130) + stick(250, 62, 34, 120);
    const anise = (c, R, rot) => { let o = ''; for (let k = 0; k < 8; k++) o += S.frame(c[0], c[1], rot + k * 45 + r(-4, 4), () => S.form([[R * 0.12, 0], [R * 0.4, -R * 0.2], [R * 0.86, -R * 0.14], [R, 0], [R * 0.86, R * 0.14], [R * 0.4, R * 0.2]], pick(['#7a4e34', '#8a5a3c', '#6f4630']), { size: R * 0.12, w: 0.7, strokes: 2, per: 5 }) + S.form(S.eggPts(R * 0.52, 0, R * 0.16, R * 0.08, 0, 8), '#c9955a', { size: 2, w: 0.45, per: 4 })); return o + S.dots([c], { w: R * 0.16, color: '#4a3020', a: 0.9 }); };
    s += anise([326, 190], 44, 10) + anise([300, 250], 30, 30);
    add('orange-spice', 'Orange, cinnamon and anise', 'Holidays', 400, 290, s);
  })();
  seed(1144);
  (() => {
    // spruce garland with cones and berries, for the top of a page
    const main = []; for (let i = 0; i <= 60; i++) { const t = i / 60; main.push([40 + t * 520, 46 + Math.sin(Math.PI * t) * 56 + Math.sin(t * 9) * 3]); }
    let s = '';
    for (let i = 1; i < 20; i++) { const t = i / 20, p = ptAt(main, t), a = angAt(main, t); s += S.spruceSprig(S.arcPts(p, a + (i % 2 ? -1 : 1) * r(26, 50) + (t > 0.5 ? 0 : 180), r(44, 62), r(-14, 14), 14), { band: '#c3ccbd', nl: 12, w0: 2.4 }); }
    s += S.spruceSprig(main, { band: '#c3ccbd', nl: 12, w0: 3.6, w1: 3 });
    [[0.3, -6], [0.5, 4], [0.72, 8]].forEach(([t, tilt]) => { const p = ptAt(main, t); s += S.cone(p[0], p[1] + 2, tilt, 50, 22, {}); });
    [0.14, 0.4, 0.6, 0.86].forEach((t) => { const p = ptAt(main, t); for (let k = 0; k < 4; k++) s += S.berry(p[0] + r(-10, 10), p[1] + r(-6, 10), r(5, 6.4), pick(['#a8433d', '#b24a40']), { calyx: 'tip' }); });
    add('spruce-garland', 'Spruce garland', 'Holidays', 600, 180, s);
  })();
  seed(1145);
  (() => {
    // aurora over a spruce ridge, as loose wash ribbons
    let s = '';
    const band = (pts, h, c1, c2, a) => {
      const lo = sampleCR(pts, false, 10), up = lo.map(([x, y], i) => [x + 10 + Math.sin(i * 0.3) * 6, y - h * (0.7 + 0.3 * Math.sin(i * 0.17 + 1)) * Math.pow(Math.sin((i / (lo.length - 1)) * Math.PI), 0.6)]);
      const d = poly(lo.concat(up.slice().reverse())), y0 = Math.min(...up.map((p) => p[1])), y1 = Math.max(...lo.map((p) => p[1]));
      let rays = ''; for (let i = 2; i < lo.length - 2; i += 2) rays += `<path d="M${P(lo[i])}L${P(up[i])}" stroke="#f1f4ea" stroke-width="${f(r(1.4, 4))}" stroke-opacity="${f(r(0.08, 0.3))}"/>`;
      return `<g filter="url(#bl4)"><path d="${d}" fill="${S.grad([[0, c2, 0], [0.45, c2, a * 0.45], [0.82, c1, a], [1, c1, a * 0.25]], 0, y0, 0, y1)}"/><g clip-path="${S.clipD(d)}">${rays}</g></g>`;
    };
    s += band([[30, 150], [120, 120], [210, 160], [300, 110], [390, 140], [470, 100]], 120, '#86b8a0', '#9a8fbb', 0.8);
    s += band([[60, 200], [160, 176], [250, 210], [350, 170], [460, 190]], 90, '#9cc4a4', '#7f9cb8', 0.7);
    const top = []; for (let x = 16; x <= 484; x += 14) top.push([x, 236 - 14 * (0.5 + 0.5 * Math.sin(x / 50 + 1)) * Math.pow(Math.sin(((x - 16) / 468) * Math.PI), 0.5) - 16 * Math.pow(Math.sin(((x - 16) / 468) * Math.PI), 0.5)]);
    const bot = []; for (let x = 470; x >= 30; x -= 30) bot.push([x, 262 + r(-4, 6) * Math.sin((x / 500) * Math.PI)]);
    s += S.wash(smooth(top, false) + 'L' + bot.map(P).join('L') + 'Z', '#4a5a5e', { size: 20, flat: true, a: 0.94 });
    const trees = [];
    sampleCR(top, false, 5).forEach((p, i) => { if (r(0, 1) < 0.3) return; const hgt = r(8, 26); trees.push([[p[0], p[1] + 3], [p[0] + r(-0.6, 0.6), p[1] - hgt], 0]); for (let k = 1; k < 5; k++) trees.push([[p[0] - k * hgt * 0.07, p[1] - hgt + k * hgt * 0.22], [p[0] + k * hgt * 0.07, p[1] - hgt + k * hgt * 0.22 + 0.8], 0]); void i; });
    s += S.hairs(trees, { w: 0.9, a: 0.85, color: '#2e3a3c' });
    add('aurora', 'Northern lights', 'Winter', 500, 280, s);
  })();
  seed(1146);
  (() => {
    // tracks in snow: hare, fox, ptarmigan, moose
    let s = '';
    const print = (pts, o = {}) => { const q = sampleCR(pts, true, 5), d = poly(q); return `<path d="${d}" fill="#f8f7f3" fill-opacity=".9"/>` + S.wash(d, '#9fb1c4', { size: 6, a: 0.75, off: 0.4 }) + S.hatch(q, { frac: 0.5, gap: 1.8, a: 0.3, color: '#4a5a6c' }) + S.contour(q, { raw: true, w: o.w || 0.7, color: '#4a5a6c', strokes: 2, a: 0.8 }); };
    const oval = (c, a, b, deg) => S.eggPts(c[0], c[1], a, b, deg, 10);
    // hare: big hind feet land ahead of the small forefeet
    s += S.frame(84, 96, -18, () => print(oval([36, -16], 24, 9, 8)) + print(oval([38, 14], 24, 9, -8)) + print(oval([-18, -4], 9, 7, 0)) + print(oval([-40, 5], 9, 7, 0)));
    // fox: neat oval prints, four toes and a pad
    const fox = (x, y, d) => S.frame(x, y, d, () => print([[-8, 6], [-9, 12], [0, 15], [9, 12], [8, 6], [0, 3]]) + [[-9, -2, -20], [-3.6, -9, -6], [3.6, -9, 6], [9, -2, 20]].map(([a, b, rr]) => print(oval([a, b], 5, 3.2, rr - 90)) + S.dots([[a + Math.sin(rr * D2R) * 7, b - 7]], { w: 1.2, color: '#4a5a6c', a: 0.8 })).join(''));
    s += fox(250, 60, 76) + fox(316, 78, 80) + fox(380, 60, 74);
    // ptarmigan: feathered three-toed prints in a line
    const grouse = (x, y, d) => S.frame(x, y, d, () => [-34, 0, 34, 180].map((a, i) => S.ink([[0, 0], polar([0, 0], a - 90, i === 3 ? 7 : 17)], { w: 3.2, color: '#8fa1b6', t0: 0.05, t1: 0.2, min: 0.6, a: 0.9 }) + S.hair([[0, 0], polar([0, 0], a - 90, i === 3 ? 7 : 17)], { w: 0.4, a: 0.7, color: '#4a5a6c' })).join(''));
    s += grouse(60, 214, 96) + grouse(110, 204, 84) + grouse(160, 216, 98) + grouse(208, 206, 86);
    // moose: cloven hoof with dewclaws
    s += S.frame(322, 208, -76, () => print([[-28, -3], [-10, -14], [20, -12], [32, -3], [16, -2], [-12, -2]]) + print([[-28, 3], [-10, 14], [20, 12], [32, 3], [16, 2], [-12, 2]]) + print(oval([-44, -11], 5, 3.4, 0)) + print(oval([-44, 11], 5, 3.4, 0)));
    add('animal-tracks', 'Tracks in snow', 'Winter', 420, 280, s);
  })();
  seed(1147);
  (() => {
    // a heart laid out in pressed leaves and small flowers
    const k = 7.6, c = [160, 132], pts = [];
    for (let i = 0; i < 44; i++) { const t = (i / 44) * Math.PI * 2, st = Math.sin(t); pts.push([c[0] + 16 * st * st * st * k, c[1] - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k]); }
    let s = '';
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = Math.atan2(q[1] - p[1], q[0] - p[0]) / D2R; if (i % 4 === 2) return; s += S.leaf(p[0], p[1], a + (i % 2 ? 34 : -34), r(24, 34), r(7, 10), pick(['#86a07a', '#7d9a6b', '#a39a62', '#9a8f6a', '#748f66']), { kind: pick(['lance', 'elliptic', 'ovate']), veins: 3 }); });
    pts.forEach((p, i) => { if (i % 4 !== 2) return; s += S.flower(p[0], p[1], r(11, 14), { n: 5, color: pick(['#c58c88', '#d6a7a0', '#c9a0b8', '#e6d3c0']), w: 0.6, kind: 'round', streaks: 1, center: 'eye', cc: '#f1e7b6', cc2: '#c9a54f', cr: 0.3, rot: r(0, 72) }); });
    add('pressed-heart', 'Pressed-leaf heart', 'Spring', 320, 290, s);
  })();
  seed(1148);
  (() => {
    // grass nest with a clutch of blue eggs
    const c = [200, 176], RX = 150, RY = 76;
    const strands = (n, a0, a1, rin, rout, cols) => { let o = ''; for (let i = 0; i < n; i++) { const a = r(a0, a1), span = r(30, 90), k = r(rin, rout), pts = []; for (let j = 0; j <= 8; j++) { const aa = a + (j / 8) * span; pts.push([c[0] + Math.cos(aa * D2R) * RX * k * (1 + 0.03 * Math.sin(j * 2 + i)), c[1] + Math.sin(aa * D2R) * RY * k + r(-2, 2) + (k - 1) * 30]); } o += S.ink(pts, { raw: false, w: r(1, 2.2), color: pick(cols), a: 0.95, t0: 0.15, t1: 0.2, per: 3 }); if (i % 4 === 0) o += S.hair(pts, { w: 0.3, a: 0.5 }); } return o; };
    const tan = ['#b59a68', '#a8885a', '#c9b07a', '#8a6e48', '#9a7a52', '#d6c08a'];
    let s = strands(110, 0, 360, 0.72, 1.12, tan);
    const hollow = circ(c, 1, 16, 0).map(([x, y]) => [c[0] + (x - c[0]) * RX * 0.68, c[1] - 6 + (y - c[1]) * RY * 0.6]);
    s += `<path d="${smooth(hollow)}" fill="#5a4632" fill-opacity=".8" filter="url(#bl2)"/>`;
    [[154, 168, -20], [204, 160, 10], [248, 172, 34], [200, 190, 80]].forEach(([x, y, d]) => { s += S.egg(x, y, 30, 22, d, pick(['#a9cdc8', '#9fc6c4', '#b4d2cc']), { speck: 0 }); });
    s += strands(90, 10, 170, 0.8, 1.16, tan) + strands(30, 0, 360, 1.0, 1.22, ['#8a6e48', '#b59a68']);
    const stray = []; for (let i = 0; i < 16; i++) { const a = r(0, 360), p = [c[0] + Math.cos(a * D2R) * RX * 1.08, c[1] + Math.sin(a * D2R) * RY * 1.1 + 6]; stray.push(S.arcPts(p, a + r(-50, 50), r(16, 40), r(-40, 40), 6)); }
    stray.forEach((pts) => { s += S.ink(pts, { raw: true, w: 1, color: pick(tan), a: 0.95 }); });
    add('nest-eggs', 'Nest with eggs', 'Birds', 400, 320, s);
  })();
  seed(1149);
  (() => {
    // egg study: robin, redpoll, ptarmigan, chickadee, raven
    let s = '';
    [[60, 34, 25, '#9fcac6', 0, null], [150, 26, 19, '#c9dcd6', 34, '#7a4a3a'], [240, 40, 29, '#e3d2a8', 110, '#5a2a22'], [326, 24, 18, '#f1ede2', 40, '#a8553a'], [416, 44, 31, '#a9c2b0', 70, '#4a5238']].forEach(([x, a, b, col, sp, sc], i) => { s += S.egg(x, 110 + (i % 2 ? 8 : 0), a, b, -90 + r(-8, 8), col, { speck: sp, speckColor: sc || undefined, wreath: i === 2 ? 0.3 : 0.8 }); });
    add('egg-study', 'Wild bird eggs', 'Spring', 480, 220, s);
  })();
};
