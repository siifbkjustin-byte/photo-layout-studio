'use strict';
/* New sketchbook botanicals: boreal shrubs and wildflowers, garden flowers, fruit, seeds, lichens and mushrooms. */
module.exports = function (A) {
  const { seed, r, pick, f, shade, darker, add, D2R } = A;
  const S = A.S;
  const { INK, SEPIA, clamp, lerp, lighter, P, polar, ptAt, angAt, sampleCR, poly, smooth } = S;
  const GREEN = ['#6f8a5e', '#7b9468', '#86a07a', '#74925f'];
  const g = () => pick(GREEN);
  /** nodding bell flower hanging from p along deg; lobes flare at the mouth */
  function bell(p, deg, L, W, color, o = {}) {
    return S.frame(p[0], p[1], deg, () => {
      const n = o.lobes || 5, pts = [[0, -W * 0.22], [L * 0.2, -W * (o.neck || 0.3)], [L * 0.6, -W * 0.46], [L * 0.86, -W * 0.5], [L, -W * (o.flare || 0.62)]];
      for (let i = 1; i < n * 2; i++) pts.push([L * (i % 2 ? 0.92 : 1.02), lerp(-W * 0.55, W * 0.55, i / (n * 2))]);
      pts.push([L, W * (o.flare || 0.62)], [L * 0.86, W * 0.5], [L * 0.6, W * 0.46], [L * 0.2, W * (o.neck || 0.3)], [0, W * 0.22]);
      const q = sampleCR(pts, true, 4), d = poly(q);
      let s = S.paper(d) + S.wash(d, S.grad([[0, o.base || lighter(color, 0.1)], [0.5, color], [1, o.tip || color]], 0, 0, L, 0), { size: W * 0.5, off: 0.2 });
      s += S.hairs([[[L * 0.1, -W * 0.1], [L * 0.85, -W * 0.22], -0.05], [[L * 0.1, W * 0.1], [L * 0.85, W * 0.22], 0.05]], { w: 0.35, a: 0.4, color: darker(color, 0.25) });
      s += S.contour(q, { raw: true, w: clamp(W * 0.06, 0.45, 0.8), color: o.line || darker(color, 0.4), strokes: 3, a: 0.85 });
      if (o.calyx) s += S.leaf(0, 0, 150, L * 0.3, W * 0.14, o.calyx, { veins: 0, rib: false }) + S.leaf(0, 0, -150, L * 0.3, W * 0.14, o.calyx, { veins: 0, rib: false }) + S.leaf(-1, 0, 20, L * 0.3, W * 0.14, o.calyx, { veins: 0, rib: false }) + S.leaf(-1, 0, -20, L * 0.3, W * 0.14, o.calyx, { veins: 0, rib: false });
      return s;
    });
  }
  S.bell = bell;
  const stalk = (a, b, w = 1, col = '#7b8a62', bend = 0.18) => { const m = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend]; return S.ink([a, m, b], { w, color: col, a: 0.95, t0: 0.03, t1: 0.2, min: 0.5 }) + S.hair([a, m, b], { w: 0.3, a: 0.4 }); };

  // ================================================================== CONES, CATKINS, BARK
  seed(1001);
  (() => {
    // white spruce cone with a loose scale and winged seeds beside it
    let s = S.spruceSprig(S.arcPts([52, 30], 12, 150, 10), { band: '#c3ccbd', nl: 14, w0: 4.4 });
    s += S.cone(132, 42, 3, 318, 84, {});
    s += S.frame(286, 262, 12, () => { const sc = [[-22, -18], [-26, 8], [-14, 28], [0, 34], [14, 28], [26, 8], [22, -18], [0, -26]]; return S.form(sc, '#a8825c', { size: 16, hatch: { frac: 0.35, gap: 2.2 }, paper: true }) + S.hairs([[[0, -22], [0, 30], 0], [[-10, -18], [-12, 20], 0.05], [[10, -18], [12, 20], -0.05]], { w: 0.4, a: 0.45 }); });
    s += S.samara(262, 330, -52, 34, '#c9ac78') + S.samara(304, 350, -100, 32, '#c2a26c') + S.samara(276, 384, -20, 30, '#c9ac78');
    add('spruce-cone', 'Spruce cone study', 'Botanical', 340, 420, s);
  })();
  seed(1002);
  (() => {
    // alder in late fall: woody cones, next year's catkins, two leaves hanging on
    const main = S.bez([18, 96], [130, 110], [250, 84], [384, 70], 50);
    let s = '';
    [[0.86, 76], [0.93, 92], [1, 70]].forEach(([t, len]) => { const p = ptAt(main, t); s += S.catkin(S.bez(p, [p[0] + 5, p[1] + len * 0.3], [p[0] - 5, p[1] + len * 0.7], [p[0] + r(-6, 6), p[1] + len], 24), 8, pick(['#8a5a4a', '#7a5244', '#96685a']), { tip: 0.55 }); });
    s += S.twig(main, 4.6, 2, '#5f4a3c', { lent: true, marks: 16 });
    s += S.leafOn(main, 0.2, 1, 96, S.SHAPES.alder, '#8a9a5c', { teeth: 40, tooth: 0.03, petiole: 16, spread: 66, edgeColor: '#a8924a', edgeA: 0.5, blotch: { n: 4, color: '#7a5a34' } });
    s += S.leafOn(main, 0.66, -1, 74, S.SHAPES.alder, '#a09a52', { teeth: 40, tooth: 0.03, petiole: 12, spread: 56, edgeColor: '#8a6a3a', edgeA: 0.5 });
    const p = ptAt(main, 0.42), st = S.arcPts(p, 62, 44, 20, 10);
    s += S.twig(st, 2.2, 1.4, '#5f4a3c', { marks: 0, lent: false });
    [[0.45, 100, 30], [0.8, 50, 26], [1, 88, 32], [1, 20, 24]].forEach(([t, d, L]) => { const q = ptAt(st, t), e = polar(q, d, 12); s += S.ink([q, e], { w: 1.2, color: '#5f4a3c' }) + S.woodyCone(e[0], e[1], d, L, L * 0.62, {}); });
    [0.08, 0.32, 0.56, 0.76].forEach((t, i) => { const q = ptAt(main, t); s += S.bud(q[0], q[1], angAt(main, t) + (i % 2 ? 40 : -40), 10, 4.4, '#7a4a48'); });
    add('alder-cones', 'Alder cones and catkins', 'Fall', 400, 300, s);
  })();
  seed(1003);
  (() => {
    // a curl of paper birch bark
    const top = [[40, 96], [110, 78], [200, 84], [290, 70], [352, 92]], bot = [[52, 214], [120, 226], [205, 216], [292, 228], [350, 206]];
    const sheet = sampleCR(top, false, 8).concat([[366, 120], [372, 160], [360, 190]], sampleCR(bot, false, 8).reverse(), [[44, 198], [56, 186], [40, 172], [52, 158], [36, 146], [50, 130], [38, 116], [48, 104]]);
    const d = poly(sheet);
    let s = `<path d="${d}" fill="#f4efe4" fill-opacity=".97"/>`;
    let inner = `<path d="M30,170L370,170L370,240L30,240Z" fill="#b5ada0" fill-opacity=".45" filter="url(#bl8)"/>`;
    for (let k = 0; k < 7; k++) inner += `<ellipse cx="${f(r(60, 340))}" cy="${f(r(100, 200))}" rx="${f(r(20, 46))}" ry="${f(r(8, 18))}" fill="${pick(['#e6c9b2', '#dccfbb', '#ead8c2'])}" fill-opacity=".55" filter="url(#bl4)"/>`;
    const segs = [], heavy = [];
    for (let i = 0; i < 46; i++) { const x = r(50, 340), y = r(90, 214), l = r(8, 40); (r(0, 1) < 0.25 ? heavy : segs).push([[x, y], [x + l, y + r(-1, 1)], r(-0.03, 0.03)]); }
    inner += S.hairs(segs, { w: 0.55, a: 0.6 }) + S.hairs(heavy, { w: 1.6, a: 0.7 });
    inner += `<path d="M206,120Q224,104 240,120Q224,132 206,120Z" fill="#30251e" fill-opacity=".85"/>` + S.ink([[204, 120], [180, 132], [160, 150]], { w: 1.5, t1: 0.7 }) + S.ink([[242, 120], [266, 132], [284, 150]], { w: 1.5, t1: 0.7 });
    s += `<g clip-path="${S.clipD(d)}">${inner}</g>` + S.contour(sheet, { raw: true, w: 1, strokes: 6 });
    // rolled ends showing the salmon inner bark
    for (const sx of [1]) {
      const X = (x) => (sx > 0 ? x : 400 - x), roll = [[X(352), 92], [X(376), 110], [X(384), 150], [X(372), 196], [X(350), 206], [X(338), 180], [X(346), 150], [X(340), 118]];
      const q = sampleCR(roll, true, 6);
      s += S.paper(poly(q)) + S.wash(poly(q), S.grad([[0, '#d9a988'], [1, '#b98666']], X(340), 0, X(384), 0), { size: 14 }) + S.hairs([[[X(356), 108], [X(364), 190], sx * 0.08], [[X(366), 118], [X(372), 180], sx * 0.08]], { w: 0.4, a: 0.45 }) + S.contour(q, { raw: true, w: 1 });
      const sp = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = t * 520; sp.push([X(360) + Math.cos(a * D2R) * (13 - t * 10) * sx, 150 + Math.sin(a * D2R) * (30 - t * 22)]); }
      s += S.ink(sp, { raw: true, w: 0.8, a: 0.75 });
    }
    add('birch-bark', 'Birch bark', 'Botanical', 400, 300, s);
  })();

  // ================================================================== BOREAL WILDFLOWERS
  seed(1010);
  (() => {
    // wild geranium (cranesbill)
    const st = S.bez([196, 474], [190, 380], [206, 290], [196, 200], 30);
    let s = S.stem(st, 3.4, 2, '#7b8a62');
    s += S.lobedLeaf(150, 380, -70, 96, S.SHAPES.geranium, '#718c60', { petiole: 44, petioleColor: '#7b8a62', teeth: 30, tooth: 0.02 }) + S.lobedLeaf(246, 344, 66, 84, S.SHAPES.geranium, '#7b9468', { petiole: 44, petioleColor: '#7b8a62', teeth: 30, tooth: 0.02 });
    const heads = [[150, 132, 50, -10], [246, 120, 44, 12]];
    heads.forEach(([x, y]) => { s += stalk([196, 204], [x, y], 1.6); });
    s += stalk([196, 204], [206, 250 - 120], 1.2);
    heads.forEach(([x, y, R, tilt]) => { s += S.flower(x, y, R, { n: 5, color: '#8f86c0', base: '#e9e4f0', mid: 0.3, tip: '#7f76b4', w: 0.5, kind: 'spoon', notch: 0.03, streaks: 5, streak: '#5a4f8a', streakA: 0.5, center: 'stamens', ns: 10, cr: 0.16, filament: '#6a6090', anther: '#3f3a5a', pistil: '#a8b070', tilt, squash: 0.92 }); });
    // seed capsule: the crane's bill
    s += S.frame(206, 132, -84, () => S.ink([[0, 0], [20, 0.6], [46, 0]], { w: 3.2, color: '#8a9460', t0: 0.02, t1: 0.6, min: 0.2 }) + S.hair([[0, 0], [46, 0]], { w: 0.35, a: 0.6 }) + [-40, -15, 15, 40].map((a) => S.leaf(0, 0, 180 + a, 11, 3, '#7b9468', { veins: 0, rib: false })).join(''));
    s += S.bud(232, 196, -40, 12, 6, '#8f86c0') + stalk([196, 240], [232, 196], 1);
    add('wild-geranium', 'Wild geranium', 'Summer', 400, 480, s);
  })();
  seed(1011);
  (() => {
    // bog cranberry: thread stems, tiny leaves, shooting-star flowers and over-large fruit
    let s = '';
    const vines = [S.bez([20, 196], [110, 150], [220, 200], [380, 150], 50), S.bez([60, 226], [140, 236], [240, 180], [330, 214], 40)];
    vines.forEach((v) => {
      s += S.stem(v, 1.3, 0.7, '#8a5a48');
      for (let i = 1; i < 26; i++) { const t = i / 26.5, p = ptAt(v, t); s += S.leaf(p[0], p[1], angAt(v, t) + (i % 2 ? -1 : 1) * r(46, 70), r(9, 12), 3.6, pick(['#5a7a58', '#66845e', '#7a5a4e']), { kind: 'ovate', veins: 0, under: '#a9b8a0', halfA: 0.5 }); }
    });
    [[0.3, 40, 0], [0.56, 46, 0], [0.8, 38, 0], [0.5, 34, 1]].forEach(([t, len, vi]) => { const p = ptAt(vines[vi], t), e = [p[0] + r(-10, 10), p[1] + len]; s += stalk(p, e, 0.7, '#8a5a48', 0.25) + S.berry(e[0], e[1] + 8, r(9, 11), pick(['#a83a3a', '#b2443c', '#9a3238']), { calyx: 'tip', ca: 90 }); });
    const fp = ptAt(vines[0], 0.12), fe = [fp[0] + 6, fp[1] - 34];
    s += stalk(fp, fe, 0.7, '#a8605a', -0.3);
    for (const a of [-150, -110, -70, -30]) s += S.petal(fe[0], fe[1], a, 12, 3.4, '#d9a0aa', { kind: 'lance', streaks: 0, bend: -0.5 });
    s += S.ink([fe, [fe[0] + 1, fe[1] + 9]], { w: 2.2, color: '#b0624a', t0: 0.05, t1: 0.6 });
    add('bog-cranberry', 'Bog cranberry', 'Fall', 400, 280, s);
  })();
  seed(1012);
  (() => {
    // crowberry: heath-like needle leaves and black fruit
    let s = '';
    const sprig = (pts, w0) => { let o = ''; const q = sampleCR(pts, false, 10); for (let i = 2; i < q.length; i += 1) { const a = angAt(q, i / (q.length - 1)); for (const sd of [-1, 1]) o += S.needle(q[i][0], q[i][1], a + sd * r(40, 80), r(6, 8.5), 2, pick(['#567a4e', '#62865a', '#4a6e46', '#6f9060']), { band: '#b9cca8' }); } return S.stem(q, w0, 0.8, '#7a5a44') + o; };
    const main = [[40, 260], [110, 210], [190, 180], [270, 120], [340, 70]];
    s += sprig([[150, 196], [170, 150], [176, 100], [200, 56]], 2) + sprig([[230, 152], [270, 170], [310, 176], [352, 160]], 2) + sprig([[92, 222], [70, 180], [60, 140]], 1.8) + sprig(main, 3);
    [[150, 208], [166, 196], [140, 190], [240, 150], [256, 140], [228, 138], [300, 100], [108, 232], [182, 132]].forEach(([x, y]) => { s += S.berry(x + r(-3, 3), y + r(-3, 3), r(6, 7.5), pick(['#2e2a34', '#38323c', '#2a2630']), { bloom: 0.12, calyx: 'crown', ca: r(-120, -60) }); });
    add('crowberry', 'Crowberry', 'Fall', 380, 300, s);
  })();
  seed(1013);
  (() => {
    // wild chives
    let s = '';
    [[150, -100, 300, -8], [176, -86, 340, 6], [196, -94, 250, 10], [134, -108, 220, -14]].forEach(([x, d, L, b]) => { s += S.blade(x, 474, d, L, 5, pick(['#7a9a78', '#86a584', '#6f8f70']), { bend: b }); });
    [[166, 372, -6], [214, 318, 12], [118, 300, -18]].forEach(([x0, h, lean]) => {
      const top = [x0 + lean * 2.4, 474 - h], st = S.bez([x0, 474], [x0, 474 - h * 0.4], [top[0] - lean, top[1] + h * 0.3], top, 30);
      s += S.stem(st, 2.6, 1.8, '#7a9a78');
      for (let i = 0; i < 40; i++) { const a = r(-205, 25), d = r(4, 20), c = polar([top[0], top[1] - 8], a, d * 0.5); s += S.petal(c[0], c[1], a + r(-14, 14), r(20, 28), 5.4, shade(pick(['#b58fb4', '#a880aa', '#c29cc0', '#9a76a0']), 0, 0, 0.03), { kind: 'lance', streaks: 1, streakA: 0.5, lineA: 0.5 }); }
      s += S.leaf(top[0], top[1] + 2, 120, 16, 5, '#d9cdb8', { veins: 2, inkA: 0.4 }) + S.leaf(top[0], top[1] + 2, 60, 16, 5, '#d9cdb8', { veins: 2, inkA: 0.4 });
    });
    add('wild-chives', 'Wild chives', 'Summer', 320, 480, s);
  })();
  seed(1014);
  (() => {
    // chiming bells (tall bluebells): arching stem, pink buds opening blue
    const st = S.bez([150, 474], [140, 360], [170, 220], [262, 120], 40);
    let s = '';
    [[0.14, -1, 96], [0.3, 1, 104], [0.46, -1, 92], [0.62, 1, 78], [0.78, -1, 58]].forEach(([t, sd, L]) => { const p = ptAt(st, t); s += S.leaf(p[0], p[1], angAt(st, t) + sd * r(50, 66), L, L * 0.26, g(), { kind: 'ovate', veins: 6, veinFwd: 0.3, petiole: 8, bend: sd * 0.08 }); });
    s += S.stem(st, 3.6, 1.6, '#7b8a62');
    const clusters = [[ptAt(st, 1), 16], [ptAt(st, 0.86), -30], [ptAt(st, 0.7), 34]];
    clusters.forEach(([p, lean], ci) => {
      const hub = [p[0] + lean, p[1] + 14];
      s += stalk(p, hub, 1.2);
      for (let i = 0; i < 5; i++) { const e = [hub[0] + (i - 2) * 11 + r(-3, 3), hub[1] + 16 + r(0, 12)]; s += stalk(hub, e, 0.7, '#7b8a62', 0.2); if (i === 0 && ci < 2) s += S.bud(e[0], e[1], 90, 14, 6, '#c99ab0', { scales: 0 }); else s += bell(e, 90 + (i - 2) * 9, r(22, 26), 12, '#7f98c4', { base: '#b9a0c0', tip: '#6f8ab8', neck: 0.24, flare: 0.56, calyx: '#7b9468' }); }
    });
    add('bluebells', 'Chiming bells', 'Summer', 400, 480, s);
  })();
  seed(1015);
  (() => {
    // shooting star: rosette, bare stalk, nodding flowers with swept-back petals
    let s = '';
    for (const [d, L] of [[-160, 96], [-128, 110], [-58, 104], [-22, 92], [-96, 70]]) s += S.leaf(180, 462, d, L, L * 0.2, g(), { kind: 'spoon', veins: 4, veinFwd: 0.3, bend: r(-0.1, 0.1) });
    const st = S.bez([180, 462], [176, 360], [186, 240], [180, 132], 30);
    s += S.stem(st, 3, 1.8, '#8a6a5a');
    const hub = [180, 132];
    [[-66, 52], [-22, 40], [24, 46], [70, 54], [0, 70]].forEach(([dx, drop]) => {
      const e = [hub[0] + dx, hub[1] + drop - 24], arch = [hub[0] + dx * 0.6, hub[1] - 34];
      s += S.ink([hub, arch, e], { w: 1, color: '#8a5a5a', a: 0.95 });
      const up = -90 + dx * 0.25;
      for (let k = 0; k < 5; k++) s += S.petal(e[0], e[1], up + (k - 2) * 22 + r(-4, 4), r(34, 40), 8.5, '#b8689c', { kind: 'lance', base: '#f1e6b0', mid: 0.28, tip: '#a85890', streaks: 2 });
      s += `<circle cx="${f(e[0])}" cy="${f(e[1])}" r="5" fill="#e3cf6a" stroke="#5a2a3a" stroke-width="1.6"/>`;
      s += S.ink([e, polar(e, up + 180, 16)], { w: 4.6, color: '#3a2630', t0: 0.02, t1: 0.75, min: 0.15, a: 0.95 });
    });
    add('shooting-star', 'Shooting star', 'Spring', 360, 480, s);
  })();
  seed(1016);
  (() => {
    // twinflower: a creeping stem, paired round leaves, forked stalks each with two bells
    const run = S.bez([18, 320], [120, 296], [260, 344], [384, 306], 60);
    let s = S.stem(run, 2, 1.2, '#8a5a48');
    for (let i = 1; i < 12; i++) { const t = i / 12.4, p = ptAt(run, t), a = angAt(run, t); for (const sd of [-1, 1]) s += S.leaf(p[0], p[1], a + sd * r(60, 84), r(17, 22), r(8, 10), g(), { kind: 'round', teeth: 3, tooth: 0.12, veins: 2, petiole: 3 }); }
    [[0.2, 150, -8], [0.5, 190, 6], [0.8, 140, 12]].forEach(([t, h, lean]) => {
      const p = ptAt(run, t), fork = [p[0] + lean, p[1] - h];
      s += S.stem(S.bez(p, [p[0], p[1] - h * 0.4], [fork[0], fork[1] + h * 0.3], fork, 20), 1.4, 0.9, '#a8705a');
      const pb = ptAt([p, fork], 0.3); for (const sd of [-1, 1]) s += S.leaf(pb[0], pb[1], -90 + sd * 70, 14, 6.5, g(), { kind: 'round', veins: 2 });
      for (const sd of [-1, 1]) { const top = [fork[0] + sd * 16, fork[1] - 22], e = [fork[0] + sd * 26, fork[1] - 6]; s += S.ink([fork, top, e], { w: 0.9, color: '#a8705a', a: 0.95 }) + bell(e, 90 + sd * 14, 26, 15, '#e3b8bc', { base: '#f3dcd8', tip: '#d99aa6', neck: 0.2, flare: 0.6, line: '#9a5a66', calyx: '#8a9a68' }); }
    });
    add('twinflower', 'Twinflower', 'Summer', 400, 400, s);
  })();
  seed(1017);
  (() => {
    // pasqueflower: silky hairs on everything, violet cups, feathery leaves
    let s = '';
    const fur = (pts, n, len, col = '#b9b4a8') => { const segs = []; for (let i = 0; i < n; i++) { const t = r(0, 1), p = ptAt(pts, t), a = angAt(pts, t) + pick([-1, 1]) * r(40, 90); segs.push([p, polar(p, a, len * r(0.6, 1.2)), r(-0.2, 0.2)]); } return S.hairs(segs, { w: 0.35, a: 0.6, color: col }); };
    const ferny = (x, y, ang, L) => { let o = ''; const pts = S.arcPts([x, y], ang, L, r(-20, 20), 10); o += S.ink(pts, { raw: true, w: 1.1, color: '#6f8a5e', a: 0.95 }); pts.forEach((p, i) => { if (i < 2) return; const a = angAt(pts, i / 10); for (const sd of [-1, 1]) { const q = polar(p, a + sd * 42, L * 0.24 * (1 - i / 14)); o += S.ink([p, q], { w: 0.9, color: pick(GREEN), a: 0.95 }) + S.ink([ptAt([p, q], 0.5), polar(ptAt([p, q], 0.5), a + sd * 10, L * 0.1)], { w: 0.7, color: '#7b9468', a: 0.9 }); } }); return o; };
    for (const [x, a, L] of [[176, -150, 86], [224, -30, 80], [186, -118, 62], [214, -64, 66]]) s += ferny(x, 452, a, L);
    [[150, 280, -10, 78], [250, 220, 14, 62]].forEach(([x, h, lean, R]) => {
      const top = [x + lean, 456 - h], st = S.bez([200 + (x - 200) * 0.3, 456], [x, 456 - h * 0.4], [top[0] - lean * 0.5, top[1] + h * 0.4], top, 24);
      s += S.stem(st, 4, 3, '#8a8f72') + fur(st, 60, 6);
      const ruff = ptAt(st, 0.72); for (let k = -3; k <= 3; k++) s += S.leaf(ruff[0], ruff[1], -90 + k * 26, r(24, 32), 2.6, '#7b9468', { kind: 'linear', veins: 0, rib: false });
      for (const [d, k] of [[-142, 0.9], [-38, 0.9], [-116, 1], [-64, 1], [-90, 0.96]]) s += S.petal(top[0], top[1] + 6, d + lean * 0.4, R * k, R * 0.3, shade('#a79ac8', 0, 0, 0.02), { kind: 'elliptic', base: '#cfc6e0', mid: 0.35, tip: '#8f82b8', streaks: 5, streakA: 0.4 });
      const an = []; for (let i = 0; i < 26; i++) an.push([top[0] + r(-R * 0.16, R * 0.16), top[1] - R * 0.32 + r(-R * 0.14, R * 0.14)]);
      s += S.dots(an, { color: '#d6b04a', w: 3.2, a: 0.95 }) + S.dots(an.filter((_, i) => i % 3 === 0), { w: 1, a: 0.5 });
      s += fur([[top[0] - R * 0.3, top[1] - 4], [top[0], top[1] + 8], [top[0] + R * 0.3, top[1] - 4]], 30, 7);
    });
    add('pasqueflower', 'Pasqueflower', 'Spring', 400, 460, s);
  })();
  seed(1018);
  (() => {
    // Jacob's ladder: ladder leaves and a loose head of blue bells with pale throats
    const st = S.bez([196, 474], [188, 380], [206, 280], [198, 190], 30);
    let s = '';
    s += S.pinnate(192, 420, -152, 130, 8, g, { ll: 24, lw: 6.5, teeth: 0, veins: 0, even: false, start: 0.2 }) + S.pinnate(200, 380, -28, 124, 8, g, { ll: 23, lw: 6.2, teeth: 0, veins: 0, start: 0.2 }) + S.pinnate(196, 320, -160, 84, 6, g, { ll: 17, lw: 5, teeth: 0, veins: 0, start: 0.2 });
    s += S.stem(st, 3.2, 1.8, '#7b8a62');
    const hub = [198, 190];
    [[-62, -70, 30], [-18, -100, 32], [34, -92, 30], [72, -52, 27], [-80, -22, 24], [6, -50, 28]].forEach(([dx, dy, R]) => {
      const c = [hub[0] + dx, hub[1] + dy];
      s += stalk(hub, c, 1, '#7b8a62', 0.1);
      s += S.flower(c[0], c[1], R, { n: 5, color: '#7d8ec6', base: '#f1ecd8', mid: 0.36, tip: '#6c7cb8', w: 0.56, kind: 'round', streaks: 3, streak: '#4a5690', center: 'stamens', ns: 5, cr: 0.2, filament: '#e9e4d0', anther: '#d9a84a', pistil: '#b9c08a', rot: r(0, 72), squash: r(0.8, 0.95), tilt: r(-20, 20) });
    });
    s += S.bud(250, 190, -30, 12, 6, '#8a94c4') + stalk(hub, [250, 190], 0.9) + S.bud(140, 176, -150, 11, 6, '#8a94c4') + stalk(hub, [140, 176], 0.9);
    add('jacobs-ladder', "Jacob's ladder", 'Summer', 400, 480, s);
  })();
  seed(1019);
  (() => {
    // field horsetail: a green sterile stem in whorls beside a pale fertile stem with its cone
    let s = '';
    const st = S.bez([210, 474], [204, 360], [216, 220], [206, 44], 40);
    for (let k = 1; k <= 13; k++) {
      const t = 0.1 + (k / 13) * 0.86, p = ptAt(st, t), L = 92 * Math.sin(Math.PI * Math.min(1, 0.2 + t * 0.9)) * (1 - t * 0.35) + 6;
      for (let j = 0; j < 9; j++) { const sd = j % 2 ? 1 : -1, a = -90 + sd * r(52, 84) - sd * (j > 5 ? 30 : 0), pts = S.arcPts(p, a, L * r(0.7, 1.05), sd * -r(10, 24), 8); s += S.ink(pts, { raw: true, w: 1.25, color: pick(['#7f9a62', '#8aa56a', '#74905a']), a: 0.95, t0: 0.02, t1: 0.4 }); if (j % 3 === 0) s += S.hair(pts, { w: 0.3, a: 0.4 }); }
    }
    s += S.stem(st, 4, 1.4, '#86a068');
    for (let k = 1; k <= 13; k++) { const p = ptAt(st, 0.1 + (k / 13) * 0.86); s += S.hairs([[[p[0] - 3, p[1]], [p[0] + 3, p[1]], 0.3], [[p[0] - 2, p[1] - 3], [p[0] - 2.4, p[1]], 0], [[p[0] + 2, p[1] - 3], [p[0] + 2.4, p[1]], 0]], { w: 0.5, a: 0.7 }); }
    const f2 = S.bez([104, 474], [100, 400], [110, 330], [104, 262], 20);
    s += S.stem(f2, 6, 5, '#d9c9a4');
    for (let k = 1; k <= 5; k++) { const p = ptAt(f2, k / 5.6); s += S.wash(`M${f(p[0] - 5)},${f(p[1])}L${f(p[0] - 6)},${f(p[1] - 12)}L${f(p[0] - 2)},${f(p[1] - 7)}L${f(p[0])},${f(p[1] - 13)}L${f(p[0] + 2)},${f(p[1] - 7)}L${f(p[0] + 6)},${f(p[1] - 12)}L${f(p[0] + 5)},${f(p[1])}Z`, '#8a6a4a', { size: 4, off: 0 }) + S.hair([[p[0] - 5, p[1]], [p[0] + 5, p[1]]], { w: 0.5, a: 0.7 }); }
    const cone = sampleCR([[94, 262], [92, 236], [98, 212], [104, 204], [110, 212], [116, 236], [114, 262]], true, 6);
    s += S.wash(poly(cone), '#b99a6a', { size: 10 }); const sc = []; for (let y = 212; y < 262; y += 7) for (let x = 94; x < 116; x += 6) if (S.inside(cone, x + (y % 2) * 3, y)) sc.push([x + (y % 14 ? 3 : 0), y]);
    s += S.dots(sc, { w: 3.4, color: '#6a4a30', a: 0.7 }) + S.contour(cone, { raw: true, w: 0.9 });
    add('horsetail', 'Horsetail', 'Botanical', 320, 480, s);
  })();
  seed(1020);
  (() => {
    // reindeer lichen: a pale, finely forked cushion
    let lines = '', wash = '';
    const grow = (p, ang, len, depth) => {
      if (depth === 0 || len < 4) { lines += S.dots([p], { w: 1.4, color: '#8a8f7a', a: 0.7 }); return; }
      const e = polar(p, ang, len), m = polar(ptAt([p, e], 0.5), ang + 90, r(-len * 0.12, len * 0.12));
      wash += `<path d="M${P(p)}Q${P(m)} ${P(e)}" stroke="${pick(['#c9d0bc', '#d6dac8', '#bcc6b0'])}" stroke-width="${f(1.2 + depth * 0.9)}" fill="none" stroke-linecap="round"/>`;
      lines += S.ink([p, m, e], { w: 0.35 + depth * 0.1, a: 0.6, color: '#5d6452' });
      const n = r(0, 1) < 0.35 ? 3 : 2;
      for (let k = 0; k < n; k++) grow(e, ang + (k - (n - 1) / 2) * r(34, 52) + r(-8, 8), len * r(0.66, 0.8), depth - 1);
    };
    [[110, 300, -100, 62], [170, 306, -84, 74], [232, 304, -96, 70], [290, 300, -78, 60], [200, 310, -90, 56], [140, 306, -118, 50], [262, 306, -62, 50]].forEach(([x, y, a, L]) => grow([x, y], a, L, 6));
    let s = S.ground(70, 330, 304, { grass: 0, color: '#a8a488', a: 0.55 }) + `<g filter="url(#wfM1)">${wash}</g>` + lines;
    add('reindeer-lichen', 'Reindeer lichen', 'Botanical', 400, 340, `<g transform="translate(40,52) scale(0.8)">${s}</g>`);
  })();
  seed(1021);
  (() => {
    // lichens on a dead spruce twig: leafy rosettes, a sunburst lichen, and hanging beard lichen
    const main = S.bez([16, 130], [130, 110], [260, 140], [386, 104], 50);
    let s = '';
    [[0.24, 120], [0.3, 150], [0.62, 170], [0.68, 128], [0.74, 96], [0.46, 80]].forEach(([t, len]) => { const p = ptAt(main, t); for (let k = 0; k < 5; k++) { const pts = [p]; let q = p, a = 90 + r(-16, 16); for (let i = 0; i < 9; i++) { a += r(-22, 22); q = polar(q, a, len / 9); pts.push(q); } s += S.ink(pts, { w: r(0.6, 1.1), color: pick(['#a9b89c', '#9aaa8c', '#b8c4a8']), a: 0.95, t0: 0.02, t1: 0.6 }); if (k % 2) s += S.hair(pts, { w: 0.25, a: 0.4 }); } });
    s += S.twig(main, 6.4, 3, '#8a7a6c', { marks: 22 });
    [[0.86, -52, 40], [0.12, 46, 34]].forEach(([t, d, L]) => { const p = ptAt(main, t); s += S.twig(S.arcPts(p, angAt(main, t) + d, L, 12, 10), 2.4, 1, '#8a7a6c', { marks: 2 }); });
    const rosette = (c, R, cols, n = 9) => { let o = ''; for (let i = 0; i < n; i++) { const a = (i / n) * 360 + r(-12, 12), L = R * r(0.75, 1.1); o += S.frame(c[0], c[1], a, () => { const lobe = [[0, -L * 0.14], [L * 0.5, -L * 0.3], [L * 0.86, -L * 0.34], [L, -L * 0.1], [L * 0.92, L * 0.08], [L * 1.02, L * 0.24], [L * 0.8, L * 0.36], [L * 0.45, L * 0.28], [0, L * 0.14]]; return S.form(lobe, pick(cols), { size: L * 0.2, w: 0.55, strokes: 2, per: 4, a: 0.95 }); }); } return o + S.dots([c, [c[0] + 3, c[1] - 2], [c[0] - 3, c[1] + 2]], { w: 2.2, color: darker(cols[0], 0.25), a: 0.7 }); };
    s += rosette(ptAt(main, 0.38), 21, ['#a9b8a0', '#9cae96', '#b6c2aa']) + rosette([ptAt(main, 0.55)[0], ptAt(main, 0.55)[1] - 3], 15, ['#9cae96', '#a9b8a0']) + rosette([ptAt(main, 0.18)[0], ptAt(main, 0.18)[1] - 2], 13, ['#d6a84a', '#cc9a3e', '#e0b65a'], 8) + rosette([ptAt(main, 0.8)[0], ptAt(main, 0.8)[1] + 2], 11, ['#d6a84a', '#cc9a3e'], 7);
    add('lichen-twig', 'Lichens on a twig', 'Botanical', 400, 320, s);
  })();
};
