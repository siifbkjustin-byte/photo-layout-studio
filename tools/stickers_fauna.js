'use strict';
/* Small animals and field-journal still lifes: hare, fox, squirrel, frog, snail, caterpillar, antler, insects on flowers, a teacup. */
module.exports = function (A) {
  const { seed, r, pick, f, shade, darker, add, reuse, D2R } = A;
  const S = A.S;
  const { INK, SEPIA, clamp, lerp, lighter, P, polar, ptAt, angAt, sampleCR, poly, smooth } = S;
  const WHITE = '#f6f3ea';
  const eye = (c, R, o = {}) => (o.ring ? `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R * 1.45)}" fill="${o.ring}"/>` : '') + `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R)}" fill="${o.col || '#1d1612'}"/>` + (o.iris ? `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R * 0.56)}" fill="#17110e"/>` : '') + `<circle cx="${f(c[0] - R * 0.3)}" cy="${f(c[1] - R * 0.34)}" r="${f(R * 0.28)}" fill="#fff" fill-opacity=".92"/><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(R)}" fill="none" stroke="${INK}" stroke-width=".5" stroke-opacity=".8"/>`;
  const shadeIn = (d, col, dx, dy, a = 0.3, b = 4) => `<g clip-path="${S.clipD(d)}"><path d="${d}" fill="${col}" fill-opacity="${a}" transform="translate(${dx},${dy})" filter="url(#bl${b})"/></g>`;
  const snowBank = (x0, x1, y, h = 16) => S.snow([[x0, y + h * 0.5], [lerp(x0, x1, 0.2), y - h * 0.1], [lerp(x0, x1, 0.45), y - h * 0.35], [lerp(x0, x1, 0.7), y - h * 0.15], [x1, y + h * 0.45], [lerp(x0, x1, 0.75), y + h], [lerp(x0, x1, 0.3), y + h * 1.05]]);

  seed(1201);
  (() => {
    // snowshoe hare in winter coat, crouched on snow
    let s = snowBank(30, 380, 276, 16);
    const ear = (base, tip, w, back) => {
      const dx = tip[0] - base[0], dy = tip[1] - base[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, m = [lerp(base[0], tip[0], 0.55), lerp(base[1], tip[1], 0.55)];
      const pts = [[base[0] - nx * w * 0.5, base[1] - ny * w * 0.5], [m[0] - nx * w, m[1] - ny * w], [lerp(m[0], tip[0], 0.7) - nx * w * 0.7, lerp(m[1], tip[1], 0.7) - ny * w * 0.7], tip, [lerp(m[0], tip[0], 0.7) + nx * w * 0.7, lerp(m[1], tip[1], 0.7) + ny * w * 0.7], [m[0] + nx * w, m[1] + ny * w], [base[0] + nx * w * 0.5, base[1] + ny * w * 0.5]];
      const q = sampleCR(pts, true, 6), d = poly(q);
      let o = S.paper(d) + `<g clip-path="${S.clipD(d)}"><path d="${d}" fill="${back ? '#b9c2cc' : '#d9cfc4'}" fill-opacity=".5" filter="url(#bl2)" transform="translate(${f(nx * w * 0.5)},${f(ny * w * 0.5)})"/><circle cx="${f(tip[0])}" cy="${f(tip[1])}" r="${f(w * 1.25)}" fill="#2a2624" filter="url(#bl1)"/></g>`;
      return o + S.hairs([[ptAt([base, tip], 0.15), ptAt([base, tip], 0.8), 0.04]], { w: 0.45, a: 0.4 }) + S.contour(q, { raw: true, w: 0.9, strokes: 3 });
    };
    s += ear([262, 110], [214, 40], 11, true);
    const body = sampleCR([[76, 232], [88, 180], [132, 140], [196, 128], [246, 126], [270, 100], [296, 98], [318, 114], [330, 134], [322, 150], [298, 160], [282, 178], [280, 210], [292, 252], [306, 262], [300, 272], [262, 272], [244, 262], [226, 266], [232, 276], [120, 278], [92, 270]], true, 6), d = poly(body);
    s += S.paper(d, { color: '#f8f6f0' });
    s += shadeIn(d, '#8fa3ba', 10, 34, 0.38, 8);
    s += `<g clip-path="${S.clipD(d)}"><ellipse cx="170" cy="226" rx="74" ry="50" fill="none" stroke="#8fa3ba" stroke-width="5" stroke-opacity=".35" filter="url(#bl4)"/><ellipse cx="318" cy="136" rx="14" ry="10" fill="#d9c0a8" fill-opacity=".5" filter="url(#bl2)"/></g>`;
    s += S.fur(body, 150, { dir: (x, y) => 180 + (y - 200) * 0.25, len: 7, a: 0.36, color: '#5f7084' }) + S.hatch(body, { frac: 0.18, gap: 2.8, a: 0.28, color: '#4a5a6c', len: 0.3 });
    s += S.contour(body, { raw: true, w: 1.05, strokes: 7, gap: 0.03, color: '#3a3f48' }) + S.fringe(body, 60, { len: 5, color: '#4a5560', sweep: 60, where: (p) => p[1] < 250 });
    // haunch and hind foot
    s += S.ink([[150, 180], [200, 190], [226, 230], [214, 262]], { w: 0.9, a: 0.65, color: '#3a3f48' }) + S.ink([[112, 264], [170, 258], [228, 268]], { w: 0.8, a: 0.6, color: '#3a3f48' });
    s += S.hairs([[[214, 270], [224, 276], 0], [[204, 271], [212, 277], 0], [[286, 266], [294, 271], 0], [[278, 267], [284, 272], 0]], { w: 0.5, a: 0.6 });
    s += ear([274, 102], [232, 26], 12, false);
    s += eye([298, 120], 6.4, { col: '#2a1c14' }) + S.hair([[288, 113], [298, 110], [308, 116]], { w: 0.5, a: 0.6 });
    s += S.ink([[326, 128], [330, 133], [326, 138]], { w: 1.2, color: '#8a5a52' }) + S.ink([[326, 138], [318, 146], [308, 146]], { w: 0.7, a: 0.7 });
    const wh = []; for (let i = 0; i < 7; i++) wh.push([[320, 140 + i * 0.8], polar([320, 140], -20 + i * 13, r(28, 44)), r(-0.06, 0.06)]);
    s += S.hairs(wh, { w: 0.35, a: 0.6 });
    add('snowshoe-hare', 'Snowshoe hare', 'Winter', 400, 320, s);
  })();

  seed(1202);
  (() => {
    // red fox curled asleep in the snow, tail over its nose
    const RUST = '#b9683e', DK = '#8a4a2c';
    let s = S.snow([[40, 228], [110, 190], [210, 178], [320, 190], [384, 232], [330, 268], [210, 280], [96, 266]]);
    const body = sampleCR([[92, 186], [104, 128], [160, 90], [240, 78], [314, 98], [356, 150], [356, 206], [318, 244], [240, 256], [150, 250], [100, 226]], true, 6), d = poly(body);
    s += S.paper(d) + S.wash(d, S.radial([[0, '#cf8650'], [0.6, RUST], [1, '#9a5230']], 200, 130, 190), { size: 40, flat: true });
    s += shadeIn(d, '#5a2e1c', 14, 40, 0.34, 8) + `<g clip-path="${S.clipD(d)}"><path d="M150,150Q230,96 320,150" stroke="#8a4a2c" stroke-width="20" stroke-opacity=".3" fill="none" filter="url(#bl8)"/></g>`;
    s += S.fur(body, 190, { dir: (x, y) => 200 - (x - 220) * 0.35, len: 9, a: 0.42, color: '#6a3418' }) + S.fur(body, 60, { dir: (x, y) => 200 - (x - 220) * 0.35, len: 8, a: 0.5, color: '#e3a878', w: 0.5 });
    s += S.contour(body, { raw: true, w: 1.1, strokes: 6, gap: 0.03 }) + S.fringe(body, 70, { len: 6, sweep: 70, color: '#6a3418', where: (p) => p[1] < 200 });
    // tail wrapped along the front
    const tc = S.bez([350, 170], [372, 262], [236, 292], [124, 232], 40);
    const tail = []; const up = [], lo = [];
    tc.forEach((p, i) => { const t = i / 40, a = angAt(tc, t), w = 25 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.8)), 0.6); up.push(polar(p, a - 90, w)); lo.push(polar(p, a + 90, w)); });
    tail.push(...up, [112, 226], ...lo.reverse());
    const td = poly(tail);
    s += S.paper(td) + S.wash(td, S.grad([[0, RUST], [0.66, '#b05e36'], [0.78, '#4a3a34'], [0.86, '#f1ece0'], [1, '#f6f3ea']], 350, 170, 124, 232), { size: 24, flat: true });
    s += shadeIn(td, '#5a2e1c', 0, 22, 0.3, 4) + S.fur(tail, 110, { dir: (x, y) => 180 + (x - 240) * 0.2, len: 10, a: 0.4, color: '#5a2e1c' });
    s += S.contour(tail, { raw: true, w: 1, strokes: 6, gap: 0.04 }) + S.fringe(tail, 80, { len: 7, sweep: 50, color: '#6a3418' });
    // head resting on the tail
    const ears = [[[116, 150], [98, 96], [146, 128]], [[160, 126], [166, 70], [196, 122]]];
    ears.forEach((e) => { const q = S.shapePts([[e[0][0], e[0][1], 1], [lerp(e[0][0], e[1][0], 0.5) - 4, lerp(e[0][1], e[1][1], 0.5)], [e[1][0], e[1][1], 1], [lerp(e[2][0], e[1][0], 0.5) + 4, lerp(e[2][1], e[1][1], 0.5)], [e[2][0], e[2][1], 1]], 6); s += S.paper(poly(q)) + S.wash(poly(q), '#3a2e2a', { size: 8 }) + `<path d="M${P(ptAt([e[0], e[2]], 0.5))}L${P(ptAt([ptAt([e[0], e[2]], 0.5), e[1]], 0.7))}" stroke="#d9b89a" stroke-width="7" stroke-opacity=".8" stroke-linecap="round" filter="url(#bl1)"/>` + S.contour(q, { raw: true, w: 0.95, strokes: 3 }); });
    const head = sampleCR([[100, 172], [112, 138], [150, 118], [190, 126], [208, 158], [198, 194], [164, 220], [130, 232], [106, 226], [96, 204]], true, 6), hd = poly(head);
    s += S.paper(hd) + S.wash(hd, S.radial([[0, '#d08a54'], [1, RUST]], 150, 150, 80), { size: 20, flat: true });
    s += `<g clip-path="${S.clipD(hd)}"><path d="M92,200Q120,188 150,206Q160,226 140,240L96,236Z" fill="#f3efe4" filter="url(#bl2)"/></g>`;
    s += S.fur(head, 60, { dir: (x, y) => 20 + (y - 170) * 0.5, len: 6, a: 0.4, color: '#6a3418' }) + S.contour(head, { raw: true, w: 1, strokes: 5, gap: 0.03 });
    s += S.ink([[126, 176], [138, 183], [152, 178]], { w: 1.5, t0: 0.15, t1: 0.15 }) + S.hairs([[[128, 178], [124, 184], 0], [[136, 183], [134, 189], 0], [[146, 181], [147, 187], 0]], { w: 0.4, a: 0.6 });
    s += S.form(S.eggPts(106, 222, 8, 6, 20, 10), '#2a2220', { size: 4, w: 0.7 }) + S.ink([[112, 226], [122, 232], [134, 230]], { w: 0.7, a: 0.7 });
    const wh = []; for (let i = 0; i < 5; i++) wh.push([[120, 222], polar([120, 222], 150 + i * 12, r(24, 36)), 0.05]);
    s += S.hairs(wh, { w: 0.35, a: 0.6 });
    add('red-fox', 'Red fox, asleep', 'Winter', 420, 300, s);
  })();

  seed(1203);
  (() => {
    // red squirrel with a spruce cone
    const RUST = '#b06c40';
    let s = S.spruceBranch(S.bez([30, 348], [130, 332], [250, 350], [356, 330], 50), { n: 5, len: 44, band: '#c3ccbd', w0: 8, w1: 3.4, nl: 12 });
    // tail up the back
    const tc = S.bez([238, 300], [320, 290], [336, 150], [262, 92], 40), up = [], lo = [];
    tc.forEach((p, i) => { const t = i / 40, a = angAt(tc, t), w = 27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.78)), 0.55); up.push(polar(p, a - 90, w)); lo.push(polar(p, a + 90, w)); });
    const tail = up.concat([[238, 86]], lo.reverse()), td = poly(tail);
    s += S.paper(td) + S.wash(td, S.grad([[0, '#a8603a'], [1, '#c98a52']], 240, 300, 262, 92), { size: 26, flat: true });
    s += `<g clip-path="${S.clipD(td)}"><path d="${poly(tc, false)}" fill="none" stroke="#6a3a22" stroke-width="16" stroke-opacity=".35" filter="url(#bl4)"/></g>` + S.fur(tail, 150, { dir: (x, y) => -70 + (y - 200) * 0.2 + (x > 290 ? 40 : -30), len: 11, a: 0.45, color: '#5a2e1c' }) + S.fur(tail, 50, { dir: -60, len: 10, a: 0.6, color: '#e9c9a0', w: 0.5 });
    s += S.contour(tail, { raw: true, w: 1, strokes: 6, gap: 0.05 }) + S.fringe(tail, 110, { len: 8, sweep: 40, color: '#6a3418' });
    const body = sampleCR([[150, 300], [140, 252], [150, 206], [166, 176], [150, 164], [128, 160], [112, 148], [116, 126], [136, 108], [164, 104], [188, 118], [196, 148], [226, 190], [250, 250], [246, 310], [220, 336], [176, 340], [140, 334], [136, 322]], true, 6), d = poly(body);
    s += S.paper(d) + S.wash(d, S.radial([[0, '#c98654'], [0.7, RUST], [1, '#8a5030']], 180, 180, 170), { size: 30, flat: true });
    s += `<g clip-path="${S.clipD(d)}"><path d="M150,170Q130,230 142,300L176,318Q160,240 174,186Z" fill="#f1ece0" filter="url(#bl2)"/><path d="M112,150Q122,160 138,158L134,172L116,168Z" fill="#f1ece0" filter="url(#bl1)"/><path d="M168,116Q210,150 244,250" stroke="#7a4426" stroke-width="12" stroke-opacity=".3" fill="none" filter="url(#bl4)"/></g>`;
    s += shadeIn(d, '#5a2e1c', 16, 26, 0.26, 8) + S.fur(body, 150, { dir: (x, y) => 80 - (y - 200) * 0.1, len: 7, a: 0.4, color: '#5a2e1c' });
    s += S.contour(body, { raw: true, w: 1.05, strokes: 7, gap: 0.03 }) + S.fringe(body, 50, { len: 5, sweep: 60, color: '#6a3418', where: (p) => p[0] > 180 });
    // ears, eye, nose, whiskers
    for (const [b, t] of [[[160, 108], [164, 82]], [[178, 114], [188, 90]]]) { const q = S.shapePts([[b[0] - 7, b[1], 1], [t[0] - 4, t[1] + 8], [t[0], t[1], 1], [t[0] + 5, t[1] + 10], [b[0] + 8, b[1] + 3, 1]], 5); s += S.paper(poly(q)) + S.wash(poly(q), '#a8603a', { size: 5 }) + S.contour(q, { raw: true, w: 0.9, strokes: 2 }) + S.hairs([[t, [t[0] + 1, t[1] - 7], 0], [t, [t[0] - 3, t[1] - 6], 0], [t, [t[0] + 4, t[1] - 5], 0]], { w: 0.4, a: 0.7, color: '#5a2e1c' }); }
    s += eye([142, 130], 7, { ring: '#f1ece0' }) + S.form(S.eggPts(113, 147, 4.6, 3.4, 20, 8), '#3a2a24', { size: 3, w: 0.6 });
    const wh = []; for (let i = 0; i < 6; i++) wh.push([[120, 152], polar([120, 152], 150 + i * 14, r(24, 38)), 0.05]);
    s += S.hairs(wh, { w: 0.35, a: 0.6 });
    // haunch, hind foot, forepaws and the cone
    s += S.ink([[196, 250], [226, 262], [236, 300], [214, 330]], { w: 0.9, a: 0.65 }) + S.form([[150, 330], [140, 338], [150, 348], [196, 348], [212, 340], [200, 330]], '#a8603a', { size: 6, w: 0.9, paper: true }) + S.hairs([[[146, 338], [140, 342], 0], [[150, 342], [145, 347], 0], [[156, 345], [152, 350], 0]], { w: 0.5, a: 0.7 });
    s += S.cone(96, 168, -62, 62, 26, {});
    const arm = sampleCR([[170, 196], [150, 186], [122, 178], [108, 180], [106, 190], [120, 194], [146, 204], [166, 216]], true, 6);
    s += S.paper(poly(arm)) + S.wash(poly(arm), RUST, { size: 8 }) + S.contour(arm, { raw: true, w: 0.9, strokes: 3 }) + S.hairs([[[108, 182], [102, 184], 0], [[107, 186], [101, 189], 0], [[109, 190], [104, 194], 0]], { w: 0.5, a: 0.7 });
    add('red-squirrel', 'Red squirrel with a cone', 'Fall', 380, 400, s);
  })();

  seed(1204);
  (() => {
    // wood frog: tan back, dark mask through the eye
    const TAN = '#a98c64';
    let s = S.ground(40, 370, 244, { grass: 10, color: '#8f8a66' }) + S.leaf(90, 250, -10, 70, 22, '#a8884a', { kind: 'ovate', veins: 5, teeth: 9, tooth: 0.1 });
    const body = sampleCR([[86, 206], [100, 160], [150, 126], [214, 112], [262, 110], [292, 96], [314, 104], [344, 134], [352, 152], [340, 166], [300, 178], [272, 196], [264, 220], [236, 236], [170, 238], [112, 232]], true, 6), d = poly(body);
    s += S.paper(d) + S.wash(d, S.grad([[0, '#b89a70'], [0.55, TAN], [1, '#d9cdb0']], 0, 100, 0, 238), { size: 30, flat: true });
    s += `<g clip-path="${S.clipD(d)}"><path d="M352,150Q326,138 308,128Q286,124 262,140Q250,150 232,150L236,162Q262,160 282,152Q310,156 350,160Z" fill="#3e3028" fill-opacity=".9" filter="url(#bl1)"/><path d="M350,160Q310,166 282,160Q262,168 240,166" stroke="#f1ead8" stroke-width="3.4" fill="none" stroke-opacity=".9"/><path d="M286,104Q200,112 120,170" stroke="#d9c49a" stroke-width="5" fill="none" stroke-opacity=".7" filter="url(#bl1)"/></g>`;
    s += shadeIn(d, '#4a3a28', 6, 30, 0.3, 8) + S.stipple(body, 130, { w: 1.5, a: 0.3, color: '#5a4630', bias: 0.3 }) + S.stipple(body, 80, { w: 0.6, a: 0.5 });
    // hind leg folded
    const thigh = sampleCR([[96, 178], [130, 150], [176, 160], [200, 196], [196, 232], [150, 246], [104, 232]], true, 6);
    s += S.paper(poly(thigh)) + S.wash(poly(thigh), '#a08460', { size: 20 }) + [[120, 170, 160, 176], [112, 196, 170, 206], [124, 222, 176, 228]].map(([a, b, c, e]) => `<path d="M${a},${b}L${c},${e}" stroke="#5a4630" stroke-width="7" stroke-opacity=".4" stroke-linecap="round" filter="url(#bl1)"/>`).join('') + S.hatch(thigh, { frac: 0.3, gap: 2.6 }) + S.contour(thigh, { raw: true, w: 1, strokes: 4 });
    const shin = sampleCR([[196, 228], [150, 238], [100, 240], [96, 250], [150, 254], [200, 246]], true, 5);
    s += S.paper(poly(shin)) + S.wash(poly(shin), '#a08460', { size: 8 }) + S.contour(shin, { raw: true, w: 0.9, strokes: 3 });
    for (const [a, L] of [[8, 70], [16, 58], [0, 78], [24, 40]]) s += S.ink(S.arcPts([100, 248], a, L, 6, 8), { raw: true, w: 2.6, color: '#a08460', t0: 0.02, t1: 0.2, min: 0.5, a: 1 }) + S.hair(S.arcPts([100, 249], a, L, 6, 8), { w: 0.4, a: 0.6 });
    // front leg
    const arm = sampleCR([[262, 196], [280, 204], [282, 232], [296, 248], [282, 254], [264, 240], [256, 216]], true, 5);
    s += S.paper(poly(arm)) + S.wash(poly(arm), '#b09470', { size: 8 }) + S.contour(arm, { raw: true, w: 0.9, strokes: 3 });
    for (const a of [-4, 14, 32]) s += S.ink(S.arcPts([288, 250], a, 22, 8, 6), { raw: true, w: 2.4, color: '#b09470', t0: 0.02, t1: 0.2, min: 0.5, a: 1 }) + S.hair(S.arcPts([288, 251], a, 22, 8, 6), { w: 0.4, a: 0.6 });
    s += S.contour(body, { raw: true, w: 1.1, strokes: 6 });
    s += `<circle cx="300" cy="118" r="13" fill="#c9a04a"/><ellipse cx="300" cy="118" rx="8.5" ry="5.4" fill="#17110e"/><circle cx="296" cy="113" r="2.6" fill="#fff" fill-opacity=".9"/><circle cx="300" cy="118" r="13" fill="none" stroke="${INK}" stroke-width=".9" stroke-opacity=".85"/>` + S.ink([[282, 108], [298, 100], [316, 108]], { w: 1, a: 0.8 });
    s += `<circle cx="266" cy="146" r="8" fill="#6a5238" fill-opacity=".8" stroke="${INK}" stroke-width=".5" stroke-opacity=".6"/>` + S.dots([[340, 138]], { w: 2.2, a: 0.8 });
    add('wood-frog', 'Wood frog', 'Summer', 400, 280, s);
  })();

  seed(1205);
  (() => {
    // garden snail on the move
    let s = S.ground(30, 380, 250, { grass: 8, color: '#8f8a66', h: 0.7 });
    const foot = sampleCR([[52, 244], [100, 228], [170, 220], [250, 214], [300, 196], [322, 170], [338, 162], [352, 172], [352, 196], [336, 226], [300, 246], [200, 252], [100, 252]], true, 6), d = poly(foot);
    s += S.paper(d) + S.wash(d, S.grad([[0, '#a89a84'], [1, '#c9bca4']], 0, 170, 0, 252), { size: 16, flat: true }) + S.stipple(foot, 220, { w: 1.2, a: 0.32, color: '#5a4e40', bias: 0.3 }) + S.hatch(foot, { frac: 0.3, gap: 2.4 });
    for (const [b, t, w] of [[[340, 164], [356, 110], 3.4], [[330, 166], [332, 114], 3.2], [[350, 180], [372, 166], 2.4], [[346, 188], [366, 184], 2.2]]) { const pts = [b, [lerp(b[0], t[0], 0.5) + 3, lerp(b[1], t[1], 0.5)], t]; s += S.ink(pts, { w, color: '#b9ac96', t0: 0.02, t1: 0.1, min: 0.6, a: 1 }) + S.hair(pts, { w: 0.4, a: 0.6 }) + S.dots([t], { w: w * 1.5, color: '#3a3028', a: 0.9 }); }
    s += S.spiralShell([190, 146], 98, { end: 52, cols: ['#d9bf98', '#c9a878', '#a8845c', '#7a5236'] });
    s += S.contour(foot, { raw: true, w: 1, strokes: 6 });
    add('garden-snail', 'Garden snail', 'Summer', 400, 280, s);
  })();

  seed(1206);
  (() => {
    // woolly bear caterpillar on an alder leaf
    let s = S.lobedLeaf(76, 196, 76, 250, S.SHAPES.alder, '#7b9468', { teeth: 44, tooth: 0.028, petiole: 34, petioleColor: '#7a6a44', edgeColor: '#6f8a5e', edgeA: 0.4 });
    const line = S.bez([132, 176], [176, 132], [236, 170], [292, 128], 26);
    let segs = '', hair = '';
    line.forEach((p, i) => { if (i % 2) return; const t = i / 26, R = 15 * (0.72 + 0.28 * Math.sin(Math.PI * t)), col = t < 0.26 || t > 0.76 ? '#2e2826' : '#a8603a'; segs += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(R)}" fill="${shade(col, 0, 0, 0.02)}"/>`; const hs = []; for (let k = 0; k < 26; k++) { const a = r(0, 360), q = polar(p, a, R * r(0.2, 0.9)); hs.push([q, polar(q, a + r(-30, 30) - 20, r(5, 9)), r(-0.2, 0.2)]); } hair += S.hairs(hs, { w: 0.5, a: 0.75, color: darker(col, 0.1) }) + S.hairs(hs.slice(0, 8), { w: 0.4, a: 0.6, color: lighter(col, 0.25) }); });
    s += `<g filter="url(#wfM2)">${segs}</g>` + hair;
    add('caterpillar-leaf', 'Woolly bear on a leaf', 'Moths & Bugs', 420, 300, s);
  })();

  seed(1207);
  (() => {
    // shed moose antler
    const pts = [[60, 236], [58, 214], [74, 196], [100, 198], [116, 182], [106, 150], [104, 122], [112, 112], [122, 122], [130, 150], [146, 164], [152, 128], [150, 96], [160, 66], [172, 60], [180, 72], [184, 102], [200, 122], [212, 92], [218, 56], [230, 46], [240, 58], [242, 92], [254, 110], [268, 82], [276, 50], [288, 42], [296, 54], [296, 88], [306, 106], [322, 84], [334, 60], [346, 56], [352, 68], [346, 96], [352, 118], [370, 106], [386, 92], [398, 96], [396, 110], [384, 132], [388, 150], [404, 148], [414, 156], [406, 170], [384, 190], [344, 214], [282, 230], [210, 234], [150, 224], [112, 232], [86, 250]];
    const q = S.shapePts(pts, 6), d = poly(q);
    let s = S.paper(d) + S.wash(d, S.grad([[0, '#b89a74'], [0.3, '#d9cbb0'], [1, '#e6dcc6']], 60, 230, 380, 80), { size: 30, flat: true });
    s += shadeIn(d, '#6a5238', 0, 26, 0.3, 8);
    const gr = []; [[90, 214, 176, 70], [100, 216, 226, 60], [110, 220, 282, 54], [120, 224, 338, 66], [130, 228, 386, 96], [150, 228, 400, 142], [96, 208, 122, 116]].forEach(([a, b, c, e]) => { gr.push([[a, b], [lerp(a, c, 0.5), lerp(b, e, 0.5) + 14], [lerp(a, c, 0.9), lerp(b, e, 0.9)]]); });
    gr.forEach((g2) => { s += S.ink(g2, { w: 0.7, a: 0.4, t0: 0.02, t1: 0.6 }) + S.hair(g2.map(([x, y]) => [x + 4, y + 5]), { w: 0.35, a: 0.3 }); });
    s += S.stipple(q, 160, { w: 0.9, a: 0.3, color: '#6a5238' }) + S.hatch(q, { frac: 0.26, gap: 3, a: 0.34 }) + S.contour(q, { raw: true, w: 1.15, strokes: 9 });
    const burr = sampleCR([[52, 232], [56, 212], [72, 200], [90, 206], [96, 226], [90, 248], [70, 252]], true, 5);
    s += S.wash(poly(burr), '#8a6a48', { size: 8, a: 0.8 }) + S.stipple(burr, 40, { w: 1.4, a: 0.5 }) + S.contour(burr, { raw: true, w: 0.9, strokes: 3 });
    add('moose-antler', 'Moose antler shed', 'Fall', 460, 290, s);
  })();

  seed(1208);
  (() => {
    // teacup with a sprig pattern, chamomile on the saucer
    let s = '';
    const el = (cx, cy, rx, ry, n = 28) => { const o = []; for (let i = 0; i < n; i++) o.push([cx + Math.cos((i / n) * Math.PI * 2) * rx * r(0.99, 1.01), cy + Math.sin((i / n) * Math.PI * 2) * ry]); return o; };
    const saucer = sampleCR(el(190, 244, 158, 27), true, 3), sd = poly(saucer);
    s += S.paper(sd) + S.wash(sd, S.grad([[0, '#efe9dc'], [1, '#d6cfc0']], 40, 0, 340, 0), { size: 20, flat: true }) + S.hair(el(190, 242, 110, 16).concat([[300, 242]]), { w: 0.5, a: 0.4 }) + S.hair(el(190, 243, 150, 24).concat([[340, 243]]), { w: 0.9, a: 0.6, color: '#b99a52' }) + S.hatch(saucer, { frac: 0.3, gap: 2.6, a: 0.3 }) + S.contour(saucer, { raw: true, w: 1, strokes: 6 });
    const handle = sampleCR([[272, 132], [304, 126], [324, 150], [312, 182], [270, 200], [266, 190], [300, 174], [308, 152], [296, 140], [274, 144]], true, 6);
    s += S.paper(poly(handle)) + S.wash(poly(handle), '#e6dfd0', { size: 6 }) + S.contour(handle, { raw: true, w: 0.95, strokes: 4 });
    const cup = sampleCR([[104, 112], [108, 160], [128, 204], [156, 228], [190, 234], [224, 228], [252, 204], [272, 160], [276, 112], [190, 124]], true, 6), cd = poly(cup);
    s += S.paper(cd) + S.wash(cd, S.grad([[0, '#f1ece0'], [0.6, '#ece6d8'], [1, '#cfc7b6']], 104, 0, 276, 0), { size: 30, flat: true });
    let pat = '';
    [[140, 168, -70], [190, 184, -90], [240, 168, -110], [166, 208, -80], [218, 208, -100]].forEach(([x, y, a]) => { const st = S.arcPts([x, y + 12], a, 26, r(-20, 20), 8); pat += S.hair(st, { w: 0.7, a: 0.8, color: '#6a7f96' }); for (let j = 2; j < 8; j += 2) for (const k of [-1, 1]) pat += S.leaf(st[j][0], st[j][1], angAt(st, j / 8) + k * 48, 7.5, 2.4, '#8a9db2', { kind: 'lance', veins: 0, rib: false, inkA: 0.35, ic: '#4a5f78' }); pat += S.dots([st[8]], { w: 3, color: '#b98a84', a: 0.8 }); });
    s += `<g clip-path="${S.clipD(cd)}">${pat}</g>` + S.hatch(cup, { frac: 0.24, gap: 2.8, a: 0.3 }) + S.contour(cup, { raw: true, w: 1.1, strokes: 6 });
    const rim = sampleCR(el(190, 112, 86, 14), true, 3);
    s += S.paper(poly(rim)) + S.wash(poly(el(190, 115, 78, 10)), '#b98a52', { size: 8, a: 0.85, off: 0 }) + S.contour(rim, { raw: true, w: 1, strokes: 4 }) + S.hair(el(190, 112.6, 84, 12.6).concat([[274, 112.6]]), { w: 0.9, a: 0.6, color: '#b99a52' });
    s += S.form(el(190, 236, 40, 6, 12), '#d6cfc0', { size: 4, w: 0.8 });
    s += S.stem(S.bez([20, 262], [60, 250], [80, 244], [112, 246], 14), 1.8, 1.2, '#7b9468') + S.flower(118, 244, 20, { n: 16, color: '#f4f0e4', w: 0.17, kind: 'obovate', center: 'dome', cc: '#d9b04a', cr: 0.32, dots: 30, streaks: 0, line: '#857f72', squash: 0.6 }) + S.stem(S.bez([30, 268], [50, 268], [64, 266], [78, 268], 10), 1.4, 1, '#7b9468') + S.flower(84, 268, 14, { n: 14, color: '#f4f0e4', w: 0.18, kind: 'obovate', center: 'dome', cc: '#d9b04a', cr: 0.34, dots: 20, streaks: 0, line: '#857f72', squash: 0.55 });
    add('teacup-sprig', 'Teacup', 'Accents', 380, 290, s);
  })();

  // ------------------------------------------------------------ insects with their plants (borrowing the vintage insects)
  const borrowed = (id, x, y, k, rot) => { const st = reuse(id, 100, 100, 1); return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${k}) translate(-50,-50)">${st}</g>`; };
  seed(1210);
  (() => {
    let s = '';
    const st = S.bez([190, 432], [182, 360], [200, 290], [190, 214], 30);
    s += S.cloverLeaf(120, 330, 44, 3, -150, { stalk: 0.01 }) + S.ink([ptAt(st, 0.4), [150, 330], [120, 330]], { w: 1.6, color: '#7f9460' }) + S.cloverLeaf(258, 300, 40, 3, -30, { stalk: 0.01 }) + S.ink([ptAt(st, 0.5), [230, 300], [258, 300]], { w: 1.6, color: '#7f9460' });
    s += S.stem(st, 3.4, 2.4, '#7f9460') + S.cloverLeaf(190, 238, 30, 3, -90, { stalk: 0.01 });
    const hc = [190, 176];
    for (let i = 0; i < 90; i++) { const a = r(-215, 35), d = Math.pow(r(0, 1), 0.6) * 30, c = polar([hc[0], hc[1] - 6], a, d); s += S.petal(c[0], c[1] + 8, a + r(-12, 12), r(15, 22), 4.4, shade(pick(['#c58aa6', '#b8789a', '#d19ab2', '#ad6c90']), 0, 0, 0.03), { kind: 'lance', base: '#efdde0', mid: 0.35, streaks: 1, lineA: 0.5 }); }
    s += borrowed('honeybee-v', 232, 128, 1.5, 38);
    add('bee-on-clover', 'Honeybee on clover', 'Summer', 380, 440, s);
  })();
  seed(1211);
  (() => {
    let s = '';
    [[70, -72, 250, 16], [236, -104, 280, -20]].forEach(([x, d, L, b]) => { s += S.blade(x, 458, d, L, 7.5, '#8a9566', { bend: b }); });
    s += S.cattail([150, 458], 330, 4) + S.blade(124, 458, -96, 330, 8, '#7f8f60', { bend: -12 }) + S.blade(180, 458, -80, 300, 8, '#97a070', { bend: 20 });
    s += borrowed('dragonfly', 190, 122, 2.3, -62);
    add('dragonfly-cattail', 'Dragonfly on a cattail', 'Summer', 340, 460, s);
  })();
  seed(1212);
  add('beetle-study', 'Beetle study', 'Moths & Bugs', 400, 380, borrowed('stag-beetle', 110, 150, 2.5, -8) + borrowed('jewel-beetle', 274, 120, 2.0, 12) + borrowed('ladybug', 300, 280, 1.5, -24) + borrowed('ladybug', 160, 310, 0.9, 60));
};
