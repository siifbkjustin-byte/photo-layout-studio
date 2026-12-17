'use strict';
/* The original seasonal set, redrawn as pen-and-wash sketchbook studies. Every id here predates the redraw and must stay. */
module.exports = function (A) {
  const { seed, r, pick, f, shade, darker, add, D2R } = A;
  const S = A.S;
  const { INK, SEPIA, clamp, lerp, lighter, P, polar, ptAt, angAt, sampleCR, poly, smooth } = S;
  const fit = (s, w, h, k, dx = 0, dy = 0) => `<g transform="translate(${f((w / 2) * (1 - k) + dx)},${f((h / 2) * (1 - k) + dy)}) scale(${k})">${s}</g>`;
  const loop = (pts, step = 3) => { const d = S.densify(pts.concat([pts[0]]), step); d.pop(); return d; };

  // ================================================================== EVERGREENS AND BIRCH
  seed(11);
  add('spruce-branch', 'Spruce branch', 'Winter', 400, 360, S.spruceBranch(S.bez([26, 320], [130, 266], [250, 214], [374, 98], 60), { n: 7, len: 84, twigs: true, band: '#c3ccbd', w0: 4.6, nl: 13.5 }));

  seed(12);
  (() => {
    // black spruce as a field sketch: thin trunk, short drooping boughs, a dense club at the crown
    const cx = 150, top = 26, bot = 428;
    let wash = '', scr = '';
    const greens = ['#4d6955', '#42594a', '#5b7560', '#3b5145'];
    const bough = (y, side, len) => {
      const pts = S.bez([cx, y], [cx + side * len * 0.4, y + len * 0.08], [cx + side * len * 0.75, y + len * 0.42], [cx + side * len, y + len * 0.3], 14);
      wash += `<path d="${A.taper(pts, len * r(0.26, 0.36) + 5, 2)}" fill="${shade(pick(greens), 0, 0, 0.03)}" fill-opacity="${f(r(0.62, 0.85))}"/>`;
      const segs = [];
      pts.forEach((p, i) => { if (!i) return; const a = angAt(pts, i / 14); for (let k = 0; k < 3; k++) { const b = a + pick([1, 1, -1]) * side * r(30, 100), l = r(3, 8) + len * 0.05; segs.push([p, polar(p, b, l), r(-0.1, 0.1)]); } });
      scr += S.hairs(segs, { w: 0.5, a: 0.62, color: '#2e3a30' }) + S.ink(pts, { raw: true, w: 0.9, a: 0.7, t0: 0.05, t1: 0.5 });
    };
    for (let i = 0; i < 26; i++) {
      const t = i / 25, y = top + 26 + t * (bot - top - 50) + r(-4, 4);
      const env = 12 + 58 * Math.pow(t, 0.75) * (t > 0.86 ? 1 - (t - 0.86) * 2.2 : 1);
      for (const side of [-1, 1]) if (r(0, 1) > 0.12) bough(y + r(-5, 5), side, env * r(0.55, 1.2));
    }
    for (let k = 0; k < 9; k++) bough(top + 12 + k * 4.5, k % 2 ? 1 : -1, r(9, 20));
    const trunk = [[cx + 1, bot + 6], [cx - 1, 330], [cx + 1.5, 220], [cx, 110], [cx + 0.5, top]];
    let s = `<g filter="url(#wfL1)">${wash}</g>` + S.stem(sampleCR(trunk, false, 10), 5.5, 0.8, '#6f5846') + scr;
    for (let k = 0; k < 6; k++) { const y = r(340, 425), sd = pick([-1, 1]); s += S.ink([[cx, y], [cx + sd * r(8, 22), y + r(2, 8)]], { w: 0.7, a: 0.7 }); }
    s += S.ground(96, 206, bot + 6, { grass: 12, color: '#9a9478' });
    add('spruce-tree', 'Black spruce', 'Winter', 300, 460, s);
  })();

  seed(15);
  (() => {
    // paper birch trunks: chalk bark, dark lenticels and branch scars, a curl of peeling bark
    let s = '';
    [[62, 48, -1.6], [152, 36, 1.2], [226, 26, -0.8]].forEach(([x, w, lean], ti) => {
      const L = [], R = [];
      for (let y = 6; y <= 494; y += 14) { const xx = x + (lean * y) / 100; L.push([xx - w / 2 + r(-1, 1), y]); R.push([xx + w / 2 + r(-1, 1), y]); }
      L[0][1] += r(0, 8); R[0][1] += r(0, 8); L[L.length - 1][1] -= r(0, 8);
      const pg = sampleCR(L, false, 3).concat(sampleCR(R, false, 3).reverse()), d = poly(pg), cp = S.clipD(d);
      s += `<path d="${d}" fill="#f5f1e8" fill-opacity=".97"/>`;
      let inner = `<path d="${poly(R.concat([[R[R.length - 1][0] - w * 0.36, 500], [R[0][0] - w * 0.4, 0]]))}" fill="#a9a59c" fill-opacity=".55" filter="url(#bl4)"/>`;
      for (let k = 0; k < 5; k++) inner += `<ellipse cx="${f(x + r(-w * 0.4, w * 0.2))}" cy="${f(r(20, 480))}" rx="${f(w * r(0.2, 0.4))}" ry="${f(r(14, 40))}" fill="${pick(['#e3c9b4', '#d9d2c2', '#e9dcc8'])}" fill-opacity=".5" filter="url(#bl4)"/>`;
      const segs = [], heavy = [];
      for (let y = 10; y < 492; y += r(5, 13)) {
        const xx = x + (lean * y) / 100, len = r(w * 0.08, w * 0.42), off = r(-w * 0.46, w * 0.46 - len);
        (r(0, 1) < 0.25 ? heavy : segs).push([[xx + off, y], [xx + off + len, y + r(-0.8, 0.8)], r(-0.05, 0.05)]);
      }
      inner += S.hairs(segs, { w: 0.55, a: 0.6 }) + S.hairs(heavy, { w: 1.5, a: 0.72 });
      for (let k = 0; k < (ti === 2 ? 2 : 3); k++) {
        const y = 60 + k * 150 + r(-30, 30), xx = x + (lean * y) / 100 + r(-w * 0.18, w * 0.18), sz = w * r(0.13, 0.2);
        inner += `<path d="M${f(xx - sz)},${f(y + sz * 0.3)}Q${f(xx)},${f(y - sz * 1.2)} ${f(xx + sz)},${f(y + sz * 0.3)}Q${f(xx)},${f(y + sz * 0.9)} ${f(xx - sz)},${f(y + sz * 0.3)}Z" fill="#30251e" fill-opacity=".88"/>`;
        for (const sd of [-1, 1]) inner += S.ink([[xx + sd * sz * 0.8, y], [xx + sd * sz * 2.2, y + sz * 0.9], [xx + sd * sz * 3.6, y + sz * 2.6]], { w: 1.6, t0: 0.05, t1: 0.7, a: 0.8 });
      }
      s += `<g clip-path="${cp}">${inner}</g>`;
      s += S.hatch(pg, { frac: 0.22, gap: 3.2, a: 0.3, ang: -30, len: 0.7 });
      s += S.ink(sampleCR(R, false, 3), { raw: true, w: 1.2, t0: 0.03, t1: 0.03, min: 0.5 });
      const g = Math.floor(L.length * r(0.35, 0.6));
      s += S.ink(L.slice(0, g), { w: 0.7, a: 0.75 }) + S.ink(L.slice(g + 2), { w: 0.7, a: 0.75 });
      // peeling curl
      const cy = r(150, 380), ex = x + (lean * cy) / 100 + w / 2;
      const curl = [[ex - 1, cy - 14], [ex + 7, cy - 10], [ex + 11, cy], [ex + 7, cy + 8], [ex + 1, cy + 6], [ex + 3, cy - 1]];
      s += `<path d="${smooth(curl, false)}L${f(ex - 2)},${f(cy + 12)}Z" fill="#d9b99a" fill-opacity=".9"/>` + S.ink(curl, { w: 0.8 });
    });
    add('birch-trunks', 'Birch trunks', 'Winter', 280, 500, s);
  })();

  seed(16);
  (() => {
    // spring birch twig: catkins shedding, leaves just out
    const main = S.bez([14, 104], [112, 92], [226, 108], [338, 82], 50);
    let s = '';
    [[0.3, 78], [0.52, 92], [0.72, 70]].forEach(([t, len]) => {
      const p = ptAt(main, t);
      s += S.catkin(S.bez(p, [p[0] + 5, p[1] + len * 0.3], [p[0] - 7, p[1] + len * 0.7], [p[0] + r(-8, 8), p[1] + len], 30), 9, pick(['#b59a5a', '#a88e58', '#c2a460']), { tip: 0.45 });
    });
    s += S.twig(main, 4.2, 1.3, '#5a4034', { lent: true, marks: 22 });
    [[0.14, -1], [0.3, 1], [0.44, -1], [0.6, -1], [0.78, 1], [0.9, -1], [1, 1]].forEach(([t, sd], i) => {
      const p = ptAt(main, t), a = angAt(main, t);
      s += S.leafOn(main, t, sd, r(42, 54) * (i === 6 ? 0.75 : 1), S.SHAPES.birch, pick(['#8fa866', '#9ab070', '#84a05f']), { teeth: 34, tooth: 0.035, petiole: 9, petioleColor: '#6f7a4a', spread: i === 6 ? 8 : undefined });
      s += S.bud(p[0], p[1], a + sd * 40, 7, 3.4, '#7a5a3c');
    });
    add('birch-twig', 'Birch twig in spring', 'Spring', 400, 220, s);
  })();

  // ================================================================== AUTUMN LEAVES
  const FALL = { rust: '#b0643f', ochre: '#c49a48', brick: '#9c4b3c', gold: '#cfaa52', olive: '#8f9a58', umber: '#a0723f' };
  seed(21);
  add('maple-leaf', 'Maple leaf', 'Fall', 260, 260, S.lobedLeaf(131, 200, -6, 172, S.SHAPES.maple, FALL.rust, { petiole: 46, edgeColor: '#8a3a2e', blotch: { n: 5, color: '#c98a3e' } }));
  seed(22);
  add('maple-leaves', 'Maple leaves', 'Fall', 400, 300,
    S.lobedLeaf(128, 218, -22, 150, S.SHAPES.maple, FALL.rust, { petiole: 38, edgeColor: '#8a3a2e', blotch: { n: 4, color: '#c9953e' } })
    + S.lobedLeaf(284, 196, 20, 142, S.SHAPES.redMaple, FALL.ochre, { petiole: 46, teeth: 44, tooth: 0.022, edgeColor: '#b0643f', blotch: { n: 4, color: '#a9543f' } })
    + S.lobedLeaf(206, 278, 4, 104, S.SHAPES.maple, FALL.brick, { petiole: 20, edgeColor: '#6f3a30' }));
  seed(23);
  add('oak-leaf', 'Oak leaf', 'Fall', 360, 200, S.lobedLeaf(62, 100, 88, 236, S.SHAPES.oak, FALL.umber, { petiole: 30, jit: 0.02, edgeColor: '#7a4a2e', edgeA: 0.4, blotch: { n: 5, color: '#c49a48' } }));
  seed(24);
  (() => {
    let s = '';
    [[66, 118, -30, 84, FALL.gold], [176, 128, 10, 96, FALL.ochre], [296, 196, 36, 84, '#d6b660'], [150, 196, -118, 66, FALL.olive], [312, 92, -12, 72, FALL.gold]].forEach(([x, y, d, R, c]) => {
      s += S.lobedLeaf(x, y, d, R, S.SHAPES.aspen, c, { petiole: R * 0.62, petioleColor: '#8a7a4a', teeth: 26, tooth: 0.022, roundTeeth: true, edgeColor: pick(['#b98a3e', '#9a9a52']), edgeA: 0.45, blotch: { n: 4, color: pick(['#8a5a34', '#9a8a44']) } });
    });
    add('aspen-leaves', 'Aspen leaves', 'Fall', 380, 260, s);
  })();
  /** acorn hanging point-down from 0,0 */
  function acorn(x, y, deg, k = 1, o = {}) {
    return S.frame(x, y, deg, () => {
      const nut = S.shapePts([[-16, 2], [-17.5, 14], [-14, 30], [-6, 41], [0, 46, 1], [6, 41], [14, 30], [17.5, 14], [16, 2], [0, -4]], 6);
      let s = S.paper(poly(nut)) + S.wash(poly(nut), S.radial([[0, '#d2ab68'], [0.6, '#b0844c'], [1, '#86603a']], -6, 12, 34), { size: 16, off: 0.3 });
      const segs = [];
      for (let i = -3; i <= 3; i++) segs.push([[i * 4.6, 6], [i * 2.2, 40 - Math.abs(i) * 3], i * -0.03]);
      s += S.hairs(segs, { w: 0.35, a: 0.32 }) + S.hatch(nut, { frac: 0.3, gap: 2.2, a: 0.35 }) + S.contour(nut, { raw: true, w: 0.9, strokes: 3 });
      if (o.cap === false) return s;
      const cap = sampleCR([[-20, 5], [-22, -4], [-16, -14], [0, -19], [16, -14], [22, -4], [20, 5], [8, 8], [-8, 8]], true, 6);
      s += S.wash(poly(cap), S.radial([[0, '#9a7a56'], [1, '#6b5038']], -6, -10, 30), { size: 14, off: 0.2 });
      const sc = [];
      for (let row = 0; row < 5; row++) for (let i = -5; i <= 5; i++) { const cx = i * 4 + (row % 2 ? 2 : 0), cy = -15 + row * 5; if (S.inside(cap, cx, cy)) sc.push([[cx - 2, cy], [cx + 2, cy], -0.45]); }
      s += S.hairs(sc, { w: 0.45, a: 0.6 }) + S.contour(cap, { raw: true, w: 0.95, strokes: 3 });
      return s + S.ink([[0, -18], [1.5, -25], [6, -31]], { w: 3, color: '#5a4532', t0: 0.05, t1: 0.15, min: 0.6 });
    }, { scale: k });
  }
  S.acorn = acorn;
  seed(25);
  add('acorns', 'Acorns', 'Fall', 320, 260,
    S.lobedLeaf(26, 150, 62, 205, S.SHAPES.oak, '#9c7a45', { petiole: 14, edgeColor: '#7a5a34', edgeA: 0.4 })
    + acorn(214, 138, 14, 1.25) + acorn(266, 128, -12, 1.1) + S.frame(120, 222, 100, () => acorn(0, 0, 0, 0.95, { cap: false })));
  seed(26);
  (() => {
    // field pumpkin: scalloped outline, ribs drawn as form lines, corky stem, one leaf and a tendril
    const cx = 160, cy = 180, rx = 128, ry = 90;
    const out = [];
    for (let i = 0; i < 90; i++) { const th = (i / 90) * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th); out.push([cx + rx * c * (1 + 0.012 * Math.cos(th * 9)), cy + ry * sn * (0.93 + 0.07 * Math.abs(Math.cos(Math.PI * 2.5 * c))) + (sn < 0 ? 5 * Math.exp(-c * c * 30) : 0)]); }
    const d = poly(out), cp = S.clipD(d);
    let s = S.lobedLeaf(116, 104, -62, 78, S.SHAPES.cloudberry, '#7f8f5c', { teeth: 30, tooth: 0.03, petiole: 22, petioleColor: '#7f8a5a' });
    s += S.paper(d) + S.wash(d, S.radial([[0, '#d79a58'], [0.6, '#c98448'], [1, '#b06c3a']], cx - 40, cy - 40, 190), { size: 40, flat: true, a: 0.93 });
    const ribs = [];
    for (const [a, b] of [[0.2, 0.31], [0.6, 0.74], [-0.2, -0.31], [-0.6, -0.74]]) {
      const yt = cy - ry * Math.sqrt(1 - a * a) * 0.93, yb = cy + ry * Math.sqrt(1 - a * a) * 0.93;
      ribs.push([[cx + a * rx * 0.5, yt + 6], [cx + b * rx * 0.86, cy - ry * 0.55], [cx + b * rx, cy + 4], [cx + b * rx * 0.88, cy + ry * 0.58], [cx + a * rx * 0.7, yb]]);
    }
    let inner = '';
    ribs.forEach((p) => { inner += `<path d="${smooth(p, false)}" fill="none" stroke="#8f4f2c" stroke-width="13" stroke-opacity=".3" filter="url(#bl4)"/>`; });
    inner += `<ellipse cx="${cx - 52}" cy="${cy - 30}" rx="16" ry="34" fill="#f6e2c0" fill-opacity=".4" filter="url(#bl4)" transform="rotate(14 ${cx - 52} ${cy - 30})"/>`;
    inner += `<path d="${d}" fill="#7a4428" fill-opacity=".3" transform="translate(40,34)" filter="url(#bl8)"/>`;
    s += `<g clip-path="${cp}">${inner}</g>`;
    ribs.forEach((p) => { const q = sampleCR(p, false, 8), g = Math.floor(q.length * r(0.45, 0.7)); s += S.ink(q.slice(0, g), { raw: true, w: 0.9, a: 0.75, t0: 0.05, t1: 0.5 }) + S.ink(q.slice(g + 3), { raw: true, w: 0.9, a: 0.75, t0: 0.5, t1: 0.05 }); });
    s += S.hatch(out, { frac: 0.3, gap: 3, a: 0.36, len: 0.3 }) + S.contour(out, { raw: true, w: 1.25, strokes: 6 });
    const stemPts = S.shapePts([[cx - 13, cy - ry + 12], [cx - 9, cy - ry - 10], [cx - 2, cy - ry - 32], [cx + 8, cy - ry - 46, 1], [cx + 22, cy - ry - 40, 1], [cx + 14, cy - ry - 22], [cx + 12, cy - ry - 4], [cx + 16, cy - ry + 12], [cx + 2, cy - ry + 17]], 6);
    s += S.wash(poly(stemPts), '#8a8558', { size: 10 }) + S.hairs([[[cx - 4, cy - ry + 8], [cx + 10, cy - ry - 40], -0.08], [[cx + 4, cy - ry + 10], [cx + 16, cy - ry - 38], -0.06], [[cx - 9, cy - ry + 6], [cx + 4, cy - ry - 36], -0.1]], { w: 0.5, a: 0.55 }) + S.contour(stemPts, { raw: true, w: 0.95 });
    const ten = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 9.5; ten.push([cx + 26 + t * 78 + Math.cos(a) * 9 * (0.4 + t), cy - ry - 26 + t * 16 + Math.sin(a) * 9 * (0.4 + t)]); }
    s += S.ink(ten, { raw: true, w: 1.1, color: '#6f7a4a', t0: 0.05, t1: 0.5, a: 0.95 });
    add('pumpkin', 'Pumpkin', 'Fall', 320, 290, s);
  })();
  /** ear of wheat or barley rising from p toward ang */
  function wheatEar(p, ang, L, o = {}) {
    let s = '';
    const axis = S.arcPts(p, ang, L, o.bend || 0, 20), n = o.n || 9, awn = [];
    for (let k = 0; k < n; k++) {
      const t = (k + 0.3) / n, q = ptAt(axis, t), a = angAt(axis, t), gl = L * 0.2 * (1 - t * 0.25);
      for (const sd of k % 2 ? [1, -1] : [-1, 1]) {
        const gp = polar(q, a + sd * 90, gl * 0.14);
        s += S.petal(gp[0], gp[1], a + sd * 24, gl, gl * 0.3, shade(o.color || '#cdb06e', 0, 0, 0.03), { kind: 'elliptic', streaks: 1, line: '#5d4838', base: '#dcc68e' });
        const tip = polar(gp, a + sd * 24, gl);
        awn.push(S.arcPts(tip, a + sd * r(6, 14), L * r(0.5, 0.85) * (o.awn == null ? 1 : o.awn), -sd * r(2, 8), 6));
      }
    }
    const e = axis[axis.length - 1];
    s += S.petal(e[0], e[1], angAt(axis, 1), L * 0.17, L * 0.05, o.color || '#cdb06e', { kind: 'elliptic', streaks: 0, line: '#5d4838' });
    awn.forEach((pts) => { s += S.hair(pts, { w: 0.38, a: 0.7, color: '#8a7448' }); });
    return s;
  }
  S.wheatEar = wheatEar;
  seed(27);
  (() => {
    let s = '';
    const tie = [150, 296];
    [[-27, 232], [-13, 262], [1, 276], [15, 258], [29, 226]].forEach(([lean, len], i) => {
      const base = [tie[0] + lean * 1.5 + r(-4, 4), 394], top = polar(tie, -90 + lean, len - 90);
      const st = S.bez(base, [tie[0] + lean * 0.3, 340], tie, top, 30);
      s += S.stem(st, 2.6, 1.6, '#b9a468');
      if (i % 2 === 0) s += S.blade(...ptAt(st, 0.5), -90 + lean * 1.7, 110, 4.5, '#a8a25e', { bend: lean * 1.2 });
      s += wheatEar(top, -90 + lean * 1.05, 92, { bend: lean * 0.25 });
    });
    s += S.tie(tie[0], tie[1] + 4, 36);
    add('wheat', 'Wheat sheaf', 'Fall', 300, 400, fit(s, 300, 400, 0.84, 0, 28));
  })();

  // ================================================================== WINTER AND HOLIDAY
  seed(31);
  (() => {
    const cx = 200, cy = 204;
    let s = '';
    for (let i = 0; i < 4; i++) s += S.leaf(cx, cy, 40 + i * 92 + r(-10, 10), r(160, 180), r(42, 50), pick(['#4f6b55', '#5a7a5c', '#46604f']), { kind: 'lance', veins: 7, petiole: 0, bend: r(-0.05, 0.05) });
    for (let i = 0; i < 6; i++) s += S.leaf(cx, cy, i * 60 + r(-9, 9), r(138, 162), r(36, 44), pick(['#a94a44', '#b0524a', '#9e4440']), { kind: 'lance', veins: 7, under: '#7f2f30', bend: r(-0.07, 0.07), tipColor: '#8a3034' });
    for (let i = 0; i < 5; i++) s += S.leaf(cx, cy, 28 + i * 72 + r(-9, 9), r(84, 104), r(25, 31), pick(['#b85d55', '#b0524a']), { kind: 'lance', veins: 5, under: '#8a3838', bend: r(-0.08, 0.08), baseColor: '#c98a6a' });
    for (let i = 0; i < 9; i++) { const a = r(0, 360), d = r(2, 15), p = polar([cx, cy], a, d); s += S.berry(p[0], p[1], r(4.4, 6), pick(['#a9a04e', '#8f9a4e', '#b8a94f']), { calyx: 'tip', shine: false }); s += S.dots([polar(p, a, 2)], { color: '#b0463c', w: 2.2, a: 0.9 }); }
    add('poinsettia', 'Poinsettia', 'Holidays', 400, 400, s);
  })();
  /** hand-drawn snow crystal: six arms that match but are not traced */
  function flake(cx, cy, R, type, col = '#5f7389', rot = 0) {
    const w = clamp(R * 0.04, 1, 4.2);
    const arm = () => {
      let s = '', plates = '';
      const br = (t, bl, o = {}) => {
        for (const sd of [-1, 1]) {
          const p = [R * t, 0], e = polar(p, sd * (o.ang || 60) + r(-2, 2), R * bl * r(0.94, 1.06));
          s += S.ink([p, e], { w: w * (o.w || 0.7), color: col, t0: 0.04, t1: 0.5, min: 0.35, a: 0.9 });
          if (o.sub) for (const k of [0.45, 0.72]) { const q = [lerp(p[0], e[0], k), lerp(p[1], e[1], k)]; for (const s2 of [0, sd * (o.ang || 60) * 2]) s += S.ink([q, polar(q, s2 + r(-3, 3), R * bl * 0.34 * (1.2 - k))], { w: w * 0.45, color: col, t0: 0.05, t1: 0.5, a: 0.85 }); }
        }
      };
      const hex = (x, rad, fill = true) => { const pts = []; for (let k = 0; k < 6; k++) pts.push([x + Math.cos((k * 60) * D2R) * rad * r(0.95, 1.05), Math.sin((k * 60) * D2R) * rad * r(0.95, 1.05)]); if (fill) plates += `<path d="${poly(pts)}" fill="#dfe8ef" fill-opacity=".72"/>`; s += S.contour(loop(pts, 2), { raw: true, w: w * 0.5, color: col, strokes: 2, a: 0.85, lit: 0.6 }); };
      if (type === 0) { [[0.26, 0.17], [0.44, 0.3, { sub: true }], [0.62, 0.22, { sub: true }], [0.78, 0.14], [0.9, 0.07]].forEach(([t, bl, o]) => br(t, bl, o)); }
      else if (type === 1) { for (let t = 0.16; t < 0.97; t += 0.085) br(t, 0.36 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.1)) * (1 - t * 0.55) + 0.03, { w: 0.55 }); }
      else if (type === 2) { hex(R * 0.9, R * 0.12); br(0.55, 0.16); br(0.7, 0.12); s += S.ink([[R * 0.3, 0], [R * 0.34, -R * 0.1]], { w: w * 0.4, color: col, a: 0.7 }) + S.ink([[R * 0.3, 0], [R * 0.34, R * 0.1]], { w: w * 0.4, color: col, a: 0.7 }); }
      else { br(0.5, 0.24, { sub: true }); br(0.74, 0.13); const tp = [[R * 0.9, 0], [R * 0.96, -R * 0.05], [R * 1.04, 0], [R * 0.96, R * 0.05]]; plates += `<path d="${poly(tp)}" fill="#dfe8ef" fill-opacity=".8"/>`; s += S.contour(loop(tp, 2), { raw: true, w: w * 0.45, color: col, strokes: 2, a: 0.85, lit: 0.6 }); }
      return plates + S.ink([[R * (type === 2 ? 0.3 : 0.02), 0], [R * (type === 2 ? 0.8 : 0.99), 0]], { w, color: col, t0: 0.03, t1: 0.45, min: 0.3, a: 0.92 }) + s;
    };
    let s = '';
    if (type === 2) { const pts = []; for (let k = 0; k < 6; k++) pts.push(polar([cx, cy], rot + 30 + k * 60, R * 0.36)); s += `<path d="${poly(pts)}" fill="#dfe8ef" fill-opacity=".72"/>` + S.contour(loop(pts, 2), { raw: true, w: w * 0.75, color: col, strokes: 4, lit: 0.6 }); const in2 = pts.map((p) => [lerp(cx, p[0], 0.55), lerp(cy, p[1], 0.55)]); s += S.contour(loop(in2, 2), { raw: true, w: w * 0.4, color: col, strokes: 3, a: 0.7, lit: 0.6 }); pts.forEach((p) => { s += S.ink([[cx, cy], p], { w: w * 0.4, color: col, a: 0.6 }); }); }
    for (let k = 0; k < 6; k++) s += S.frame(cx, cy, rot + k * 60, arm);
    if (type !== 2) s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(w * 1.1)}" fill="${col}" fill-opacity=".9"/>`;
    return s;
  }
  S.flake = flake;
  seed(33);
  add('snowflake-1', 'Snow crystal, star', 'Winter', 300, 300, flake(150, 150, 134, 0, '#5f7389', 30));
  seed(34);
  add('snowflake-2', 'Snow crystal, fern', 'Winter', 300, 300, flake(150, 150, 136, 1, '#66798c', 30));
  seed(35);
  add('snowflakes', 'Snow crystal studies', 'Winter', 420, 300, flake(88, 92, 70, 2, '#5f7389', 12) + flake(236, 150, 60, 0, '#6b7f93', 30) + flake(350, 70, 44, 3, '#5f7389', 5) + flake(128, 228, 42, 3, '#6b7f93', 20) + flake(348, 222, 56, 1, '#5f7389', 40));
  seed(36);
  (() => {
    // blown-glass ornament: window highlight left as paper, a painted band, pen shading
    const cx = 150, cy = 168, R = 86;
    const ball = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; ball.push([cx + Math.cos(a) * R * (1 + 0.006 * Math.cos(a * 5)), cy + Math.sin(a) * R * 0.99]); }
    const d = poly(ball), cp = S.clipD(d);
    const win = `M${cx - 50},${cy - 34}Q${cx - 46},${cy - 58} ${cx - 22},${cy - 66}L${cx - 18},${cy - 48}Q${cx - 34},${cy - 42} ${cx - 38},${cy - 28}Z`;
    let s = S.ink([[cx + 2, 6], [cx - 1, 30], [cx, 56]], { w: 0.9, color: SEPIA }) + S.ink([[cx - 7, 62], [cx - 8, 50], [cx, 46], [cx + 8, 50], [cx + 7, 62]], { w: 1.2, color: '#7a6a4a' });
    s += S.paper(d) + S.wash(d + win, S.radial([[0, '#a85a54'], [0.55, '#8a3f40'], [1, '#6a2c30']], cx - 30, cy - 34, R * 1.5), { size: 40, eo: true, off: 0.4, flat: true });
    let inner = `<path d="${d}" fill="#3f171c" fill-opacity=".34" transform="translate(30,30)" filter="url(#bl8)"/>`;
    const band = (yy, bend) => [[cx - R, cy + yy - bend * 0.2], [cx - R * 0.5, cy + yy + bend * 0.7], [cx, cy + yy + bend], [cx + R * 0.5, cy + yy + bend * 0.7], [cx + R, cy + yy - bend * 0.2]];
    inner += `<path d="${smooth(band(-6, 16), false)}L${cx + R},${cy + 26}${smooth(band(26, 22).reverse(), false).replace('M', 'L')}Z" fill="#d9c08a" fill-opacity=".9"/>`;
    s += `<g clip-path="${cp}">${inner}`;
    s += S.ink(band(-6, 16), { w: 1, color: '#6a4a2e' }) + S.ink(band(26, 22), { w: 1, color: '#6a4a2e' });
    const mid = sampleCR(band(10, 19), false, 10), segs = [], dts = [];
    for (let i = 3; i < mid.length - 3; i += 5) { const p = mid[i], q = mid[Math.min(mid.length - 1, i + 2)]; segs.push([[p[0], p[1] + 8], [q[0], q[1] - 8], 0.1], [[q[0], q[1] - 8], [mid[Math.min(mid.length - 1, i + 5)][0], mid[Math.min(mid.length - 1, i + 5)][1] + 8], 0.1]); dts.push([p[0], p[1] - 6], [q[0] + 2, q[1] + 9]); }
    s += S.hairs(segs, { w: 0.9, color: '#8a4a3e', a: 0.85 }) + S.dots(dts, { w: 2.4, color: '#5f7a66', a: 0.9 }) + '</g>';
    s += S.hatch(ball, { frac: 0.32, gap: 3, a: 0.42, len: 0.35 }) + S.contour(ball, { raw: true, w: 1.3, strokes: 4 });
    const capP = S.shapePts([[cx - 15, 86, 1], [cx - 13, 62], [cx - 8, 58], [cx, 61], [cx + 8, 58], [cx + 13, 62], [cx + 15, 86, 1], [cx, 90]], 5);
    s += S.wash(poly(capP), '#c2aa6a', { size: 8 }) + S.hairs([-9, -4.5, 0, 4.5, 9].map((k) => [[cx + k, 64], [cx + k * 1.1, 86], 0]), { w: 0.45, a: 0.6 }) + S.contour(capP, { raw: true, w: 0.9 });
    add('ornament', 'Glass ornament', 'Holidays', 300, 270, s);
  })();
  /** folded-paper star in pen and wash */
  function star(cx, cy, R, color, rot = -90, o = {}) {
    const v = [];
    for (let i = 0; i < 10; i++) v.push(polar([cx, cy], rot + i * 36 + r(-2, 2), (i % 2 ? R * (o.inner || 0.42) : R) * r(0.95, 1.04)));
    const out = loop(v, 3), d = poly(out), c = shade(color, 0, 0, 0.02);
    let s = S.paper(d) + S.wash(d, c, { size: R * 0.35, off: R * 0.02 });
    let facets = '';
    for (let i = 0; i < 10; i += 1) { const a = v[i], b = v[(i + 1) % 10]; if ((i % 2 === 0) === (S.light()[0] * ((a[0] + b[0]) / 2 - cx) + S.light()[1] * ((a[1] + b[1]) / 2 - cy) > -R * 0.1)) facets += `<path d="M${P([cx, cy])}L${P(a)}L${P(b)}Z" fill="${darker(c, 0.13)}" fill-opacity=".5"/>`; }
    s += `<g clip-path="${S.clipD(d)}" filter="url(#bl1)">${facets}</g>`;
    for (let i = 0; i < 10; i++) s += S.ink([[cx, cy], v[i]], { w: i % 2 ? 0.5 : 0.75, a: 0.6, t0: 0.3, t1: 0.1 });
    return s + S.hatch(out, { frac: 0.3, gap: clamp(R * 0.035, 1.8, 3), a: 0.35 }) + S.contour(out, { raw: true, w: clamp(R * 0.013, 0.7, 1.3), strokes: 5, gap: 0.004 });
  }
  S.star = star;
  seed(37);
  add('gold-star', 'Star', 'Holidays', 260, 250, star(130, 136, 116, '#c9a54f', -90));
  seed(38);
  add('stars', 'Stars, red white and blue', 'Holidays', 380, 240, star(92, 122, 72, '#9c4b48', -96) + star(212, 96, 58, '#ebe5d6', -82) + star(300, 152, 68, '#465a7a', -100) + star(186, 202, 30, '#c9a54f', -88));

  // ================================================================== SPRING: HEARTS, CLOVER, TULIPS
  function heart(x, y, sz, color, deg = 0) {
    return S.frame(x, y, deg, () => {
      const k = sz / 32, lop = r(-0.04, 0.04), pts = [];
      for (let i = 0; i < 80; i++) { const t = (i / 80) * Math.PI * 2, st = Math.sin(t); pts.push([16 * st * st * st * k * (1 + lop * Math.sign(st)), -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * k * (1 + lop * 0.6 * Math.sign(st)) - 2 * k]); }
      const d = poly(pts), c = shade(color, 0, 0, 0.02);
      let s = S.paper(d) + S.wash(d, S.radial([[0, lighter(c, 0.07)], [0.7, c], [1, darker(c, 0.06)]], -5 * k, -7 * k, 26 * k), { size: sz * 0.3, off: sz * 0.014, a: 0.9 });
      s += `<g clip-path="${S.clipD(d)}"><ellipse cx="${f(-7 * k)}" cy="${f(-6 * k)}" rx="${f(5 * k)}" ry="${f(3.4 * k)}" fill="#f6ebe2" fill-opacity=".4" transform="rotate(-36 ${f(-7 * k)} ${f(-6 * k)})" filter="url(#bl4)"/></g>`;
      s += `<g clip-path="${S.clipD(d)}"><path d="${d}" fill="${darker(c, 0.2)}" fill-opacity=".3" transform="translate(${f(5 * k)},${f(6 * k)})" filter="url(#bl4)"/></g>`;
      s += S.hatch(pts, { frac: 0.32, gap: clamp(sz * 0.02, 1.8, 3.4), a: 0.36, len: 0.35 });
      return s + S.contour(pts, { raw: true, w: clamp(sz * 0.009, 0.7, 1.4), strokes: 4, gap: 0.01 });
    });
  }
  S.heart = heart;
  seed(41);
  add('heart', 'Heart', 'Spring', 260, 240, heart(130, 124, 226, '#c58c88', -3));
  seed(42);
  add('hearts', 'Hearts', 'Spring', 380, 260, heart(112, 132, 158, '#c58c88', -12) + heart(256, 104, 112, '#d6a7a0', 13) + heart(268, 206, 66, '#b9726e', -7));
  /** white clover leaf: toothed leaflets with a pale chevron, on a long stalk */
  function clover(cx, cy, sz, n, deg, o = {}) {
    let s = S.stem(S.bez([cx, cy], [cx + sz * 0.1, cy + sz * 0.6], [cx - sz * 0.22, cy + sz * 1.1], [cx - sz * (o.sway || 0.3), cy + sz * (o.stalk || 1.75)], 20), sz * 0.055, sz * 0.045, '#7f9460');
    for (let i = 0; i < n; i++) {
      const a = deg + i * (360 / n) + r(-6, 6), L = sz * r(0.9, 1.02);
      s += S.leaf(cx, cy, a, L, L * 0.4, pick(['#7d9a6b', '#86a07a', '#74925f']), { kind: 'obovate', teeth: 15, tooth: 0.045, veins: 7, veinFwd: 0.2, inkA: 0.48,
        over: (lp) => { const j = Math.round(lp.n * 0.56), k = Math.round(lp.n * 0.36), m = lp.mid[j]; return `<path d="M${P([lp.up[k][0], lp.up[k][1] * 0.86])}Q${f(m[0] - L * 0.03)},${f(m[1] - L * 0.06)} ${P(m)}Q${f(m[0] - L * 0.03)},${f(m[1] + L * 0.06)} ${P([lp.lo[k][0], lp.lo[k][1] * 0.86])}" fill="none" stroke="#dfe7cf" stroke-width="${f(L * 0.045)}" stroke-opacity=".6" stroke-linecap="round" filter="url(#bl1)"/>`; } });
    }
    return s;
  }
  S.cloverLeaf = clover;
  seed(43);
  add('clover', 'Clover', 'Spring', 300, 300, clover(156, 112, 100, 3, -90));
  seed(44);
  add('four-leaf-clover', 'Four-leaf clover', 'Spring', 300, 300, clover(156, 118, 94, 4, -45));
  seed(45);
  add('clover-scatter', 'Clover scatter', 'Spring', 400, 260, clover(88, 84, 62, 3, -70, { stalk: 1.5 }) + clover(236, 66, 50, 3, -100, { stalk: 1.4, sway: -0.3 }) + clover(322, 150, 56, 4, -40, { stalk: 1.5 }) + clover(172, 170, 42, 3, -120, { stalk: 1.5, sway: -0.2 }));
  /** garden tulip rising from x,y */
  function tulip(x, y, h, color, lean, o = {}) {
    const top = [x + lean, y - h], st = S.bez([x, y], [x, y - h * 0.4], [top[0] - lean * 0.2, top[1] + h * 0.4], top, 24);
    let s = S.leaf(x - 3, y, -90 - 13 + lean * 0.3, h * 0.6, h * 0.052, '#8aa07c', { kind: 'lance', veins: 0, bend: -0.22, under: '#6f8a66', halfA: 0.45 }) + S.leaf(x + 3, y, -90 + 15 + lean * 0.3, h * 0.47, h * 0.046, '#819a74', { kind: 'lance', veins: 0, bend: 0.3, under: '#6f8a66', halfA: 0.45 });
    s += S.stem(st, 4.6, 3.8, '#8fa27a');
    const c = shade(color, 0, 0, 0.02), L = o.L || h * 0.27, tilt = lean * 0.5 - 90;
    const pet = (d, w, len, col, bend) => S.petal(top[0], top[1] + 3, tilt + d, len, w, col, { kind: 'elliptic', base: o.base || lighter(col, 0.12), mid: 0.35, tip: darker(col, 0.05), streaks: 5, streakA: 0.3, bend });
    s += pet(-25, L * 0.3, L * 0.98, darker(c, 0.06), -0.1) + pet(25, L * 0.3, L * 0.98, darker(c, 0.06), 0.1) + pet(-13, L * 0.34, L * 1.02, c, -0.12) + pet(14, L * 0.34, L * 1.02, c, 0.12) + pet(0, L * 0.33, L * 0.96, lighter(c, 0.03), 0);
    return s;
  }
  S.tulip = tulip;
  seed(49);
  add('tulips', 'Tulips', 'Spring', 380, 400, tulip(122, 398, 272, '#c88a86', -20) + tulip(268, 398, 250, '#d0a08c', 24) + tulip(196, 398, 300, '#d8aaa2', 5));

  // ================================================================== SUMMER
  seed(52);
  (() => {
    // lavender: whorled spikes on wiry stems, tied in a loose bunch
    let s = '';
    const tie = [160, 322];
    [[-22, 300], [-11, 330], [0, 348], [11, 320], [22, 292], [-4, 276]].forEach(([lean, h]) => {
      const top = polar(tie, -90 + lean, h - 70), st = S.bez([tie[0] + lean * 1.3 + r(-3, 3), 396], [tie[0] + lean * 0.4, 350], tie, top, 36);
      s += S.stem(st, 1.9, 1.1, '#86977a');
      const a = angAt(st, 1);
      for (let k = 0; k < 9; k++) {
        const t = 1 - (k / 9) * 0.34 - (k > 6 ? 0.05 : 0), p = ptAt(st, t), sz = 4.2 + k * 0.42;
        for (const sd of [-1, 1, 0]) { const q = polar(p, a + 90, sd * sz * 0.8); s += S.petal(q[0], q[1], a + sd * r(20, 40) + r(-8, 8), sz * 2.1, sz * 0.62, shade(pick(['#8f86b4', '#9a8fbb', '#857ba8', '#a69bc4']), 0, 0, 0.03), { kind: 'elliptic', streaks: 0, lineA: 0.45 }); }
      }
      for (const t of [0.42, 0.5]) { const p = ptAt(st, t); for (const sd of [-1, 1]) s += S.leaf(p[0], p[1], a + sd * r(20, 34), r(34, 46), 2.6, '#9aa893', { kind: 'linear', veins: 0, inkA: 0.4 }); }
    });
    s += S.tie(tie[0], tie[1] + 6, 30, '#b59a78');
    add('lavender', 'Lavender', 'Summer', 320, 400, s);
  })();
  /** cattail spike centered on c along angle a */
  function cattail(base, h, lean) {
    const top = [base[0] + lean * 3, base[1] - h], st = S.bez(base, [base[0], base[1] - h * 0.4], [top[0] - lean, top[1] + h * 0.3], top, 40);
    let s = S.stem(st, 3.6, 1.2, '#8a8f62');
    const c = ptAt(st, 0.78), a = angAt(st, 0.78), L = 46, W = 10.5;
    s += S.frame(c[0], c[1], a, () => {
      const pts = [[-L, 0], [-L * 0.92, -W * 0.8], [-L * 0.5, -W], [L * 0.5, -W], [L * 0.92, -W * 0.8], [L, 0], [L * 0.92, W * 0.8], [L * 0.5, W], [-L * 0.5, W], [-L * 0.92, W * 0.8]];
      const q = sampleCR(pts, true, 6), d = poly(q);
      let o = S.wash(d, S.grad([[0, '#8a6444'], [0.45, '#6f4c34'], [1, '#4f3526']], 0, -W, 0, W), { size: 10, off: 0.3 });
      o += `<path d="M${-L * 0.8},${-W * 0.45}L${L * 0.8},${-W * 0.45}" stroke="#c9a888" stroke-width="2.6" stroke-opacity=".35" stroke-linecap="round" filter="url(#bl1)"/>`;
      return o + S.stipple(q, 150, { w: 0.6, a: 0.5, bias: 0.5 }) + S.hatch(q, { frac: 0.35, gap: 2, a: 0.4 }) + S.contour(q, { raw: true, w: 0.95, strokes: 4 });
    });
    return s;
  }
  S.cattail = cattail;
  seed(61);
  (() => {
    let s = '';
    [[48, -66, 190, 14], [236, -106, 232, -22], [184, -78, 244, 24]].forEach(([x, d, L, b]) => { s += S.blade(x, 418, d, L, 7, '#8a9566', { bend: b }); });
    s += cattail([104, 418], 318, -5) + cattail([212, 418], 290, 7);
    [[84, -97, 296, -10], [134, -82, 330, 16], [176, -92, 250, -34]].forEach(([x, d, L, b]) => { s += S.blade(x, 418, d, L, 8, pick(['#8a9566', '#7f8f60', '#97a070']), { bend: b }); });
    s += cattail([160, 418], 384, 1);
    add('cattails', 'Cattails', 'Summer', 300, 420, s);
  })();
  seed(63);
  (() => {
    // oxeye daisies
    let s = '';
    const heads = [[118, 150, 66, -8], [236, 208, 52, 14]];
    heads.forEach(([x, y]) => { s += S.stem(S.bez([166, 398], [160, 330], [x + 10, y + 130], [x, y + 8], 30), 3.4, 2.2, '#7d9a6b'); });
    [[160, 372, -150, 62], [168, 350, -34, 56], [150, 316, -160, 44], [196, 300, -20, 40]].forEach(([x, y, d, L]) => { s += S.leaf(x, y, d, L, L * 0.2, '#7f9a70', { kind: 'spoon', teeth: 5, tooth: 0.34, veins: 0 }); });
    heads.forEach(([x, y, R, tilt]) => { s += S.flower(x, y, R, { n: 21, color: '#f5f2e9', base: '#ebe7d8', tip: '#f8f5ee', w: 0.15, kind: 'obovate', notch: 0.05, center: 'dome', cc: '#d3aa4a', cr: 0.27, dots: 90, streaks: 2, line: '#857f72', streak: '#bdb6a2', tilt, squash: 0.9 }); });
    s += S.flower(288, 96, 18, { n: 9, color: '#f0ede2', w: 0.2, kind: 'obovate', center: 'dome', cc: '#c9a44a', cr: 0.5, dots: 20, streaks: 0, line: '#857f72', squash: 0.55 }) + S.stem(S.bez([170, 340], [220, 300], [270, 200], [288, 104], 20), 2, 1.4, '#7d9a6b');
    add('daisies', 'Oxeye daisies', 'Summer', 340, 400, s);
  })();
  seed(64);
  (() => {
    let s = '';
    const st = S.bez([204, 468], [196, 400], [206, 330], [200, 250], 30);
    s += S.leaf(200, 396, -158, 120, 44, '#7f8f5c', { kind: 'heart', teeth: 10, tooth: 0.1, veins: 6, petiole: 16, bend: 0.1 }) + S.leaf(202, 352, -18, 108, 40, '#87965f', { kind: 'heart', teeth: 10, tooth: 0.1, veins: 6, petiole: 14, bend: -0.1 });
    s += S.stem(st, 9, 7, '#8a9462');
    const tk = []; for (let i = 0; i < 26; i++) { const p = ptAt(st, r(0.05, 0.9)), sd = pick([-1, 1]); tk.push([[p[0] + sd * 3.5, p[1]], [p[0] + sd * 6.5, p[1] - 2], 0]); }
    s += S.hairs(tk, { w: 0.4, a: 0.5 });
    const cx = 200, cy = 196;
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 17; i++) {
      const a = i * (360 / 17) + ring * 10.5 + r(-3, 3), col = shade(ring ? '#d6b057' : '#c79c47', 0, 0, 0.03);
      const p = polar([cx, cy], a, 44);
      s += S.petal(p[0], p[1], a + r(-4, 4), r(62, 78) - ring * 8, 13, col, { kind: 'lance', base: '#b98634', mid: 0.3, streaks: 3, streakA: 0.3, bend: r(-0.06, 0.06), line: '#6a4a26' });
    }
    const disc = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; disc.push([cx + Math.cos(a) * 50 * r(0.97, 1.03), cy + Math.sin(a) * 50 * r(0.97, 1.03)]); }
    const dq = sampleCR(disc, true, 4);
    s += S.wash(poly(dq), S.radial([[0, '#8a6a3c'], [0.45, '#6a4a30'], [1, '#4c3424']], cx - 8, cy - 10, 56), { size: 30, off: 0.3 });
    const d1 = [], d2 = [];
    for (let i = 0; i < 230; i++) { const a = i * 2.39996, dd = Math.sqrt(i / 230) * 47; (dd > 30 ? d1 : d2).push([cx + Math.cos(a) * dd, cy + Math.sin(a) * dd]); }
    s += S.dots(d1, { w: 2.1, color: '#b08a4a', a: 0.75 }) + S.dots(d1, { w: 0.8, a: 0.55 }) + S.dots(d2, { w: 1.3, color: '#2e2018', a: 0.6 });
    s += S.contour(dq, { raw: true, w: 1, strokes: 4 });
    add('sunflower', 'Sunflower', 'Fall', 400, 470, s);
  })();
  /** fern frond: pinnae with rounded lobes that shorten toward the tip; o.cut 0..1 = how deeply lobed */
  function frond(rach, o = {}) {
    let s = S.stem(rach, o.w0 || 3.6, 0.8, o.stem || '#6d7f55');
    const n = o.n || 26, cols = o.cols || ['#7d9a62', '#86a06a', '#6f8a58'];
    for (let k = 0; k < n; k++) {
      const t = (o.t0 || 0.12) + (k / n) * (0.98 - (o.t0 || 0.12)), p = ptAt(rach, t), a = angAt(rach, t);
      const env = o.env ? o.env(t) : Math.sin(Math.PI * Math.min(1, 0.1 + ((t - 0.1) / 0.9) * 0.96)) * (1 - t * 0.45);
      const L = (o.L || 80) * env + 5;
      for (const sd of [-1, 1]) {
        s += S.frame(p[0], p[1], a + sd * (o.ang || 66) - sd * t * 14 + r(-4, 4), () => {
          const lp = S.leafPts(L, L * (o.pw || 0.15), { kind: 'narrow', bend: sd * -0.1, N: 30, wig: 0.03 });
          const nt = Math.max(3, Math.round(L / (o.lobe || 6)));
          const dn = L > 14 ? S.serrate(sampleCR(lp.outline, true, 3), nt * 2, L * (o.pw || 0.15) * (o.cut == null ? 0.55 : o.cut), { round: true, from: 0.02, to: 0.98 }) : sampleCR(lp.outline, true, 2);
          return S.wash(poly(dn), shade(pick(cols), 0, 0, 0.03), { size: L * 0.1, off: 0.25, a: 0.9 }) + S.contour(dn, { raw: true, w: 0.42, strokes: 2, a: 0.62 }) + S.hair(lp.mid.slice(0, 26), { w: 0.35, a: 0.5 });
        });
      }
    }
    return s;
  }
  S.frond = frond;
  seed(65);
  add('fern', 'Wood fern', 'Summer', 380, 400, frond(S.bez([40, 386], [130, 300], [226, 172], [338, 44], 80), { n: 27, L: 92, pw: 0.17, lobe: 5.5, env: (t) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.7)), 0.8) * (1 - t * 0.35) }));

  // ================================================================== ACCENTS
  seed(66);
  (() => {
    // high peaks as a pen-and-wash field study: paper-white snow, hatched shadow faces, blue foothills
    const ridge = [[18, 226], [58, 208], [92, 190], [118, 162], [148, 130], [170, 98], [188, 72], [204, 52], [216, 64], [230, 86], [246, 98], [262, 90], [276, 76], [290, 94], [310, 120], [330, 132], [352, 118], [368, 106], [384, 124], [406, 152], [430, 178], [456, 198], [484, 216]];
    const jag = S.densify(ridge, 5).map((p) => [p[0] + r(-1.4, 1.4), p[1] + r(-1.6, 1.6)]);
    const base = []; for (let x = 470; x >= 30; x -= 26) base.push([x, 246 + r(-5, 5)]);
    const body = jag.concat(base), bd = poly(body);
    let s = `<path d="${bd}" fill="#f8f6f1" fill-opacity=".96"/>`;
    const faces = [
      [[204, 52], [216, 64], [230, 86], [246, 98], [250, 128], [238, 160], [246, 196], [236, 240], [214, 240], [222, 190], [210, 150], [214, 104]],
      [[276, 76], [290, 94], [310, 120], [330, 132], [322, 160], [330, 200], [318, 240], [296, 240], [300, 190], [288, 150], [284, 110]],
      [[368, 106], [384, 124], [406, 152], [430, 178], [456, 198], [470, 240], [392, 240], [386, 190], [376, 150]],
      [[118, 162], [148, 130], [152, 160], [140, 196], [150, 240], [112, 240], [122, 200]],
    ];
    faces.forEach((fc) => { const q = S.densify(fc.concat([fc[0]]), 6).map((p) => [p[0] + r(-1.5, 1.5), p[1] + r(-1.5, 1.5)]); s += `<g clip-path="${S.clipD(bd)}">` + S.wash(poly(q), pick(['#8fa3b5', '#99abbb', '#8799ad']), { size: 14, a: 0.78, off: 1.5 }) + S.hatch(q, { frac: 1, gap: 4.2, a: 0.4, ang: -62, len: 0.75 }) + '</g>'; });
    [[[204, 52], [196, 96], [176, 140], [168, 190]], [[188, 72], [168, 120], [150, 150]], [[276, 76], [266, 120], [270, 170]], [[352, 118], [346, 160], [352, 200]], [[92, 190], [84, 214], [70, 236]], [[246, 98], [256, 140]]].forEach((pts) => { s += S.ink(pts.map((p) => [p[0] + r(-2, 2), p[1]]), { w: 0.7, a: 0.6, t0: 0.02, t1: 0.6 }); });
    s += S.ink(jag, { raw: true, w: 1.3, t0: 0.04, t1: 0.04, press: 0.7, wob: 0.5 });
    const hill = (y0, amp, col, a, ph) => { const top = []; for (let x = 6; x <= 494; x += 16) { const e = Math.pow(Math.sin(((x - 6) / 488) * Math.PI), 0.45); top.push([x, y0 + 22 - (22 + amp * (0.5 + 0.5 * Math.sin(x / 47 + ph)) * (0.6 + 0.4 * Math.sin(x / 19 + ph * 2))) * e]); } const bot = []; for (let x = 470; x >= 30; x -= 30) bot.push([x, y0 + 22 + (10 + r(-5, 7)) * Math.sin(((x - 6) / 488) * Math.PI)]); return { top, d: smooth(top, false) + 'L' + bot.map(P).join('L') + 'Z', col, a }; };
    const h1 = hill(232, 20, '#7d92a3', 0.9, 1.3), h2 = hill(258, 14, '#87957f', 0.92, 4.1);
    s += S.wash(h1.d, h1.col, { size: 20, a: h1.a, flat: true }) + S.ink(h1.top, { w: 0.7, a: 0.5 });
    s += S.wash(h2.d, h2.col, { size: 20, a: h2.a, flat: true });
    const trees = [];
    sampleCR(h2.top, false, 6).forEach((p, i) => { if (i % 2 || r(0, 1) < 0.25) return; const hgt = r(5, 13); trees.push([[p[0], p[1] + 2], [p[0] + r(-0.6, 0.6), p[1] - hgt], 0]); for (let k = 1; k < 4; k++) trees.push([[p[0] - k * 0.9, p[1] - hgt + k * hgt * 0.26], [p[0] + k * 0.9, p[1] - hgt + k * hgt * 0.26 + 0.6], 0]); });
    s += S.hairs(trees, { w: 0.6, a: 0.7, color: '#34453a' });
    add('mountains', 'Mountain study', 'Accents', 500, 300, s);
  })();
  seed(71);
  (() => {
    // bay laurel wreath, open at the top, stems crossed below
    let s = '';
    for (const side of [-1, 1]) {
      const arc = [];
      for (let deg = 96; deg >= -62; deg -= 3) { const a = deg * D2R, rad = 148 + Math.sin(deg * 0.11) * 3; arc.push([200 + side * Math.cos(a) * rad - side * 6, 204 + Math.sin(a) * rad * 1.0]); }
      for (let i = 3; i < arc.length - 1; i += 3) {
        const p = arc[i], ang = angAt(arc, i / (arc.length - 1)), t = i / arc.length;
        for (const sd of [-1, 1]) if (r(0, 1) > 0.08) s += S.leaf(p[0], p[1], ang + sd * r(26, 46), r(34, 46) * (1 - t * 0.25), r(9, 12), pick(['#86a07a', '#7d9a6b', '#8a9566', '#748f66']), { kind: 'lance', veins: 3 });
        if (i % 9 === 6) s += S.berry(p[0] + r(-5, 5), p[1] + r(-5, 5), 4, '#4a4a56', { bloom: 0.15 });
      }
      s += S.stem(arc, 3, 0.8, '#7a7058');
    }
    s += S.tie(200, 356, 26, '#b59a78');
    add('laurel-wreath', 'Laurel wreath', 'Accents', 400, 400, s);
  })();
  seed(72);
  (() => {
    let s = S.spruceBranch(S.bez([22, 26], [40, 130], [26, 230], [48, 326], 50), { n: 6, len: 62, band: '#c3ccbd', w0: 4, nl: 12 });
    s += S.spruceBranch(S.bez([18, 24], [130, 40], [236, 26], [344, 54], 50), { n: 6, len: 62, band: '#c3ccbd', w0: 4, nl: 12 });
    s += S.spruceSprig(S.arcPts([22, 22], 44, 78, 8), { band: '#c3ccbd', nl: 12 });
    s += S.cone(74, 60, -34, 74, 28, {});
    [[46, 66], [58, 80], [40, 84], [56, 60], [66, 94]].forEach(([x, y]) => { s += S.berry(x, y, r(6.5, 8), pick(['#a8433d', '#b24a40']), { calyx: 'tip' }); });
    add('evergreen-corner', 'Evergreen corner', 'Holidays', 360, 340, `<g transform="translate(22,22) scale(0.93)">${s}</g>`);
  })();
  seed(73);
  (() => {
    const pts = [];
    for (let x = 16; x <= 584; x += 6) pts.push([x, 60 + Math.sin(x / 46 + 0.4) * 15 + Math.sin(x / 17) * 2]);
    let s = '';
    for (let i = 5; i < pts.length - 4; i += 7) {
      const p = pts[i], a = angAt(pts, i / (pts.length - 1)), up = (i / 7) % 2 ? -1 : 1;
      s += S.leaf(p[0], p[1], a + up * r(48, 70), r(24, 32), r(9, 11.5), pick(['#86a07a', '#7d9a6b', '#8f9f74']), { kind: 'heart', veins: 3, petiole: 5 });
      if ((i / 7) % 4 === 1) { const ten = []; for (let k = 0; k <= 22; k++) { const t = k / 22, aa = t * 8; ten.push([p[0] + t * 12 + Math.cos(aa) * 4 * (0.3 + t), p[1] - up * (4 + t * 14) + Math.sin(aa) * 4 * (0.3 + t)]); } s += S.ink(ten, { raw: true, w: 0.7, color: '#6f7f58', a: 0.9 }); }
      if ((i / 7) % 4 === 3) s += S.berry(p[0] + 5, p[1] - up * 9, 3.6, '#b98a8a', {});
    }
    s += S.stem(pts, 2.2, 1.2, '#7f8f6a');
    add('vine-divider', 'Vine divider', 'Accents', 600, 120, s);
  })();
  seed(74);
  (() => {
    // ribbon banner, blank for a text box
    const c = '#c9a29a', dk = darker(c, 0.12);
    let s = '';
    for (const sx of [1, -1]) {
      const X = (x) => 250 + sx * (x - 250);
      const tail = S.shapePts([[X(20), 72, 1], [X(56), 66], [X(94), 62, 1], [X(94), 126, 1], [X(56), 131], [X(20), 136, 1], [X(44), 104, 1]], 6);
      s += S.paper(poly(tail)) + S.wash(poly(tail), dk, { size: 20, flat: true, off: 0.6 }) + S.hatch(tail, { frac: 0.45, gap: 2.6, a: 0.36 }) + S.contour(tail, { raw: true, w: 1, strokes: 4 });
      const fold = S.shapePts([[X(68), 112, 1], [X(94), 126, 1], [X(94), 104, 1]], 6);
      s += S.wash(poly(fold), darker(c, 0.28), { size: 6, off: 0 }) + S.contour(fold, { raw: true, w: 0.8, strokes: 2 });
    }
    const band = S.shapePts([[68, 50, 1], [160, 40], [250, 36], [340, 40], [432, 50, 1], [433, 112, 1], [340, 102], [250, 98], [160, 102], [67, 112, 1]], 8);
    s += S.paper(poly(band)) + S.wash(poly(band), S.grad([[0, darker(c, 0.05)], [0.5, lighter(c, 0.05)], [1, darker(c, 0.06)]], 68, 0, 432, 0), { size: 30, flat: true, off: 0.8 });
    s += S.hairs([[[80, 58], [80, 104], 0], [[86, 58], [86, 100], 0], [[420, 58], [420, 104], 0], [[414, 60], [414, 100], 0]], { w: 0.4, a: 0.35 });
    s += S.contour(band, { raw: true, w: 1.1, strokes: 6, gap: 0.004 });
    add('ribbon-banner', 'Ribbon banner', 'Accents', 500, 170, s);
  })();
  seed(75);
  (() => {
    // strip of paper tape with a penned sprig pattern and torn ends
    const top = [], bot = [];
    for (let x = 14; x <= 386; x += 12) { top.push([x, 20 + r(-0.7, 0.7)]); bot.push([x, 72 + r(-0.7, 0.7)]); }
    const endR = [[390, 24], [386, 30], [392, 37], [387, 45], [393, 52], [388, 60], [391, 68]], endL = [[9, 68], [13, 61], [8, 54], [13, 46], [7, 38], [12, 30], [9, 23]];
    const pg = top.concat(endR, bot.reverse(), endL), d = poly(pg);
    let s = `<path d="${d}" fill="#e6dac4" fill-opacity=".86"/>`;
    let pat = '';
    for (let x = 34, k = 0; x < 380; x += 43, k++) {
      const y = 46 + (k % 2 ? 5 : -5), up = k % 2 ? 1 : -1, a = -90 * up + r(-25, 25);
      const st = S.arcPts([x, y + up * 13], a, 27, r(-25, 25), 8);
      pat += S.hair(st, { w: 0.7, a: 0.75, color: '#6f7f5c' });
      for (let j = 2; j < 8; j += 2) for (const sd of [-1, 1]) pat += S.leaf(st[j][0], st[j][1], angAt(st, j / 8) + sd * 48, 7.5, 2.4, '#8a9c78', { kind: 'lance', veins: 0, rib: false, inkA: 0.4, a: 0.8 });
      pat += S.dots([[x + 20, y + r(-8, 8)], [x + 24, y + r(-10, 10)]], { w: 2.4, color: '#b98a84', a: 0.7 });
    }
    s += `<g clip-path="${S.clipD(d)}">${pat}</g>`;
    s += S.ink(top, { w: 0.5, a: 0.3 }) + S.ink(bot, { w: 0.6, a: 0.4 }) + S.ink(endR, { w: 0.5, a: 0.4, raw: true }) + S.ink(endL, { w: 0.5, a: 0.4, raw: true });
    add('washi-tape', 'Paper tape', 'Accents', 400, 92, s);
  })();
  seed(76);
  (() => {
    // stamp frame: perforated paper, hand-ruled double border, a sprig in each corner
    const W = 260, H = 320, x0 = 20, y0 = 20, step = 20, rr = 6;
    let d = `M${x0},${y0}`;
    for (let x = x0; x < x0 + W; x += step) d += ` L${x + step / 2 - rr},${y0} A${rr},${rr} 0 0 0 ${x + step / 2 + rr},${y0} L${x + step},${y0}`;
    for (let y = y0; y < y0 + H; y += step) d += ` L${x0 + W},${y + step / 2 - rr} A${rr},${rr} 0 0 0 ${x0 + W},${y + step / 2 + rr} L${x0 + W},${y + step}`;
    for (let x = x0 + W; x > x0; x -= step) d += ` L${x - step / 2 + rr},${y0 + H} A${rr},${rr} 0 0 0 ${x - step / 2 - rr},${y0 + H} L${x - step},${y0 + H}`;
    for (let y = y0 + H; y > y0; y -= step) d += ` L${x0},${y - step / 2 + rr} A${rr},${rr} 0 0 0 ${x0},${y - step / 2 - rr} L${x0},${y - step}`;
    let s = `<path d="${d}Z" fill="#f6f1e6" stroke="#b9ad9b" stroke-width=".8" stroke-opacity=".8"/>`;
    s += `<path d="${d}Z" fill="none" stroke="#8a7d6c" stroke-width="5" stroke-opacity=".12" filter="url(#bl2)" clip-path="${S.clipD(d + 'Z')}"/>`;
    const rule = (ins, w, a) => { const X0 = x0 + ins, Y0 = y0 + ins, X1 = x0 + W - ins, Y1 = y0 + H - ins; let o = ''; [[[X0 - r(1, 4), Y0], [X1 + r(1, 4), Y0 + r(-0.6, 0.6)]], [[X1, Y0 - r(1, 4)], [X1 + r(-0.6, 0.6), Y1 + r(1, 4)]], [[X1 + r(1, 4), Y1], [X0 - r(1, 4), Y1 + r(-0.6, 0.6)]], [[X0, Y1 + r(1, 4)], [X0 + r(-0.6, 0.6), Y0 - r(1, 4)]]].forEach((l) => { o += S.ink(l, { w, a, t0: 0.03, t1: 0.06, min: 0.5, color: SEPIA }); }); return o; };
    s += rule(22, 1.1, 0.8) + rule(27.5, 0.5, 0.6);
    [[x0 + 36, y0 + 36, 45], [x0 + W - 36, y0 + 36, 135], [x0 + W - 36, y0 + H - 36, 225], [x0 + 36, y0 + H - 36, 315]].forEach(([x, y, a]) => { const st = S.arcPts([x, y], a, 20, 20, 6); s += S.hair(st, { w: 0.6, a: 0.7, color: '#6f7a5c' }); for (let j = 1; j < 6; j += 2) for (const sd of [-1, 1]) s += S.leaf(st[j][0], st[j][1], angAt(st, j / 6) + sd * 50, 7, 2.3, '#9aa888', { kind: 'lance', veins: 0, rib: false, inkA: 0.4 }); });
    add('stamp-frame', 'Postage stamp frame', 'Accents', 300, 360, s);
  })();
  seed(77);
  add('feather', 'Gray feather', 'Accents', 360, 360, S.feather({ base: [58, 334], c1: [118, 250], c2: [196, 132], tip: [300, 42], W: 36, col: '#a9b3ba', tipCol: '#8a959e', tipAt: 0.7, down: 34, downCol: '#c9ced0', splits: 3 }));
};
