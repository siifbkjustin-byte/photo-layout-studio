'use strict';
/* Northern birds as sketchbook studies. One profile builder (body, head, bill, folded wing, tail, legs) takes the proportions
   and plumage of each species; a few birds (owl, flying raven) have their own drawings. All face right before any flip. */
module.exports = function (A) {
  const { seed, r, pick, f, shade, darker, add, D2R } = A;
  const S = A.S;
  const { INK, SEPIA, clamp, lerp, lighter, P, polar, ptAt, angAt, sampleCR, poly, smooth } = S;
  const WHITE = '#f6f3ea';

  /** Side-view bird. Units are the sticker's; the body center is the origin and the bird faces +x.
      sp: a, b (body half length and depth), tilt (deg, head end raised), head {r, at:[x,y] in body units, tilt},
      bill {l, d, hook, up, lo, droop}, tail {l, w0, w1, ang, tip, n, col, edge}, wing {...}, legs {...},
      base (underlying color), paint(B) and detail(B) callbacks, perch() drawn between the tail and the body. */
  function bird(sp) {
    const a = sp.a, b = sp.b, tilt = sp.tilt || 0, hr = sp.head.r, ht = sp.head.tilt || 0;
    const bf = (x, y) => S.rotP([x * a, y * b], -tilt);
    const Hc = bf(sp.head.at[0], sp.head.at[1]);
    const hf = (x, y) => { const p = S.rotP([x * hr, y * hr], -ht); return [Hc[0] + p[0], Hc[1] + p[1]]; };
    const bp = (th, k = 1) => bf(Math.cos(th * D2R) * k, Math.sin(th * D2R) * k);
    const hp = (ph, k = 1) => hf(Math.cos(ph * D2R) * k, Math.sin(ph * D2R) * k);
    const inBody = (p, k) => { const q = S.rotP(p, tilt); return (q[0] / (a * k)) ** 2 + (q[1] / (b * k)) ** 2 < 1; };
    const inHead = (p, k) => Math.hypot(p[0] - Hc[0], p[1] - Hc[1]) < hr * k;
    const hShape = sp.head.shape || (() => 1), tp = sp.taper == null ? 1 : sp.taper, g = (th, c, w) => Math.exp(-(((th - c) / w) ** 2));
    const bShape = sp.bodyShape || ((th) => 1 + 0.035 * Math.cos((th - 55) * D2R) + tp * (0.1 * g(th, 186, 26) - 0.07 * g(th, 136, 30) - 0.05 * g(th, 236, 30)));
    // ---- silhouette: head circle and body ellipse joined into one outline
    const hs = [];
    for (let ph = -6; ph >= -354; ph -= 12) { const p = hp(ph, hShape(ph)); hs.push(inBody(p, sp.neck || 1.1) ? null : p); }
    const first = hs.indexOf(null), last = hs.lastIndexOf(null);
    const top = first < 0 ? hs : hs.slice(0, first), chin = first < 0 ? [] : hs.slice(last + 1);
    const thH = Math.atan2(sp.head.at[1], sp.head.at[0]) / D2R;
    const body = [];
    for (let th = thH - 8; th >= thH - 352; th -= 11) { const p = bp(th, bShape(((th % 360) + 360) % 360)); if (!inHead(p, sp.neck2 || 1.14)) body.push(p); }
    const sil = sampleCR(top.concat(body, chin), true, 6), silD = poly(sil), clip = S.clipD(silD);
    const rear = 180 - tilt;
    const G0 = sp.legs, legTop = G0 ? bf(G0.x == null ? -0.08 : G0.x, 0.78) : [0, b];
    const foot = G0 ? [legTop[0] + (G0.dx == null ? 4 : G0.dx), G0.y] : [0, b];
    const B = { a, b, hr, bf, hf, bp, hp, sil, Hc, rear, foot,
      blob: (pts) => smooth(pts),
      patch: (pts, color, o = {}) => (o.soft ? `<path d="${smooth(pts)}" fill="${color}" fill-opacity="${o.a == null ? 0.9 : o.a}" filter="url(#bl${o.soft === true ? 2 : o.soft})"/>` : S.wash(smooth(pts), color, { size: o.size || 12, a: o.a == null ? 0.93 : o.a, off: 0.3 })),
      bpatch: (xy, color, o) => B.patch(xy.map(([x, y]) => bf(x, y)), color, o),
      hpatch: (xy, color, o) => B.patch(xy.map(([x, y]) => hf(x, y)), color, o),
      /** short feather strokes scattered in a polygon, running back along the body */
      ticks: (pg, o = {}) => {
        const [x0, y0, x1, y1] = S.bbox(pg), segs = [];
        let tries = 0;
        while (segs.length < (o.n || 30) && tries++ < 4000) {
          const x = r(x0, x1), y = r(y0, y1);
          if (!S.inside(pg, x, y) || !S.inside(sil, x, y)) continue;
          const d = (o.dir == null ? rear : o.dir) + r(-(o.jit == null ? 18 : o.jit), o.jit == null ? 18 : o.jit), l = (o.len || 5) * r(0.6, 1.3);
          segs.push([[x, y], polar([x, y], d, l), o.bow == null ? r(-0.2, 0.2) : o.bow]);
        }
        return S.hairs(segs, { w: o.w || 0.4, a: o.a == null ? 0.45 : o.a, color: o.color });
      },
      bticks: (xy, o) => B.ticks(sampleCR(xy.map(([x, y]) => bf(x, y)), true, 4), o),
      hticks: (xy, o) => B.ticks(sampleCR(xy.map(([x, y]) => hf(x, y)), true, 4), o),
    };
    let s = '';
    // ---- tail (behind everything)
    const T = sp.tail;
    if (T) {
      const tb = bp(T.rootAt == null ? 190 : T.rootAt, T.root == null ? 0.74 : T.root);
      s += S.frame(tb[0], tb[1], rear - (T.ang || 0), () => {
        const l = T.l, w0 = T.w0, w1 = T.w1;
        let ctrl;
        if (T.tip === 'notch') ctrl = [[0, -w0, 1], [l * 0.5, -(w0 + w1) / 2], [l * 0.93, -w1 * 1.02], [l, -w1 * 0.8, 1], [l - (T.notch || l * 0.08), 0], [l, w1 * 0.8, 1], [l * 0.93, w1 * 1.02], [l * 0.5, (w0 + w1) / 2], [0, w0, 1]];
        else if (T.tip === 'round') ctrl = [[0, -w0, 1], [l * 0.5, -(w0 + w1) / 2], [l * 0.9, -w1], [l * 0.98, -w1 * 0.55], [l, 0], [l * 0.98, w1 * 0.55], [l * 0.9, w1], [l * 0.5, (w0 + w1) / 2], [0, w0, 1]];
        else if (T.tip === 'wedge') ctrl = [[0, -w0, 1], [l * 0.45, -(w0 + w1) / 2], [l * 0.78, -w1], [l * 0.93, -w1 * 0.5], [l, 0], [l * 0.93, w1 * 0.5], [l * 0.78, w1], [l * 0.45, (w0 + w1) / 2], [0, w0, 1]];
        else if (T.tip === 'point') ctrl = [[0, -w0, 1], [l * 0.5, -w1], [l * 0.85, -w1 * 0.5], [l, 0, 1], [l * 0.85, w1 * 0.5], [l * 0.5, w1], [0, w0, 1]];
        else ctrl = [[0, -w0, 1], [l * 0.5, -(w0 + w1) / 2], [l * 0.96, -w1], [l, -w1 * 0.8], [l, w1 * 0.8], [l * 0.96, w1], [l * 0.5, (w0 + w1) / 2], [0, w0, 1]];
        const q = S.shapePts(ctrl, 6), d = poly(q), cp = S.clipD(d);
        let o = S.paper(d) + S.wash(d, T.grad ? S.grad(T.grad, 0, 0, l, 0) : T.col, { size: w1, off: 0.3 });
        let inner = '';
        if (T.edge) inner += `<path d="M0,${f(w0 * 0.9)}L${f(l * 0.5)},${f((w0 + w1) / 2 * 0.92)}L${f(l)},${f(w1 * 0.9)}" fill="none" stroke="${T.edge}" stroke-width="${f(w1 * (T.edgeW || 0.5))}" stroke-opacity=".95"/>`;
        if (T.band) inner += `<path d="M${f(l * (1 - T.band[1]))},${f(-w1 * 2)}L${f(l * 1.1)},${f(-w1 * 2)}L${f(l * 1.1)},${f(w1 * 2)}L${f(l * (1 - T.band[1]))},${f(w1 * 2)}Z" fill="${T.band[0]}" fill-opacity=".95" filter="url(#bl1)"/>`;
        if (T.over) inner += T.over(l, w0, w1);
        o += `<g clip-path="${cp}">${inner}</g>`;
        const n = T.n || 4, segs = [];
        for (let k = 1; k < n; k++) { const t = k / n - 0.5; segs.push([[l * 0.08, t * 2 * w0 * 0.8], [l * r(0.9, 0.98), t * 2 * w1 * 0.9], 0.01]); }
        return o + S.hairs(segs, { w: 0.45, a: 0.55, color: T.ink }) + S.contour(q, { raw: true, w: 0.85, strokes: 4, color: T.ink });
      }, { flipY: true });
    }
    if (sp.perch) s += sp.perch(B);
    if (sp.legs) s += (sp.farLeg === false ? '' : leg(sp, B, true)) + leg(sp, B, false);
    // ---- body paint
    s += S.paper(silD, { color: sp.paper || WHITE });
    s += `<g clip-path="${clip}">`;
    if (sp.base) s += `<path d="${silD}" fill="${sp.base}" fill-opacity=".92"/>`;
    if (sp.paint) s += sp.paint(B);
    if (sp.shade !== false) s += `<path d="${silD}" fill="${sp.shadeCol || '#5a5f6a'}" fill-opacity="${sp.shade || 0.2}" transform="translate(${f(a * 0.16)},${f(b * 0.62)})" filter="url(#bl4)"/>`;
    if (sp.detail) s += sp.detail(B);
    s += '</g>';
    // ---- folded wing
    const W = sp.wing;
    if (W) {
      const sh = bf(W.sx == null ? 0.42 : W.sx, W.sy == null ? -0.34 : W.sy);
      s += S.frame(sh[0], sh[1], rear - (W.ang == null ? 6 : W.ang), () => {
        const L = W.len * a, D = (W.depth == null ? 0.56 : W.depth) * b;
        const yu = (u) => -L * 0.06 * Math.sin(Math.PI * Math.pow(u, 0.9));
        const yl = (u) => D * (u < 0.26 ? Math.pow(Math.sin((Math.PI / 2) * (u / 0.26)), 0.7) : Math.pow(1 - (u - 0.26) / 0.74, 0.8));
        const up = [], lo = [];
        for (let i = 0; i <= 20; i++) { const u = i / 20; up.push([L * u, yu(u)]); lo.push([L * u, yl(u)]); }
        const wd = poly(up.concat(lo.slice(1, -1).reverse())), cp = S.clipD(wd);
        let o = S.paper(wd, { color: W.paper || W.col });
        let fills = '', lines = '', fringe = '';
        const blade = (bx, by, tx, ty, w, col, edge, o2 = {}) => {
          const dx = tx - bx, dy = ty - by, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
          const m1 = [bx + dx * 0.5, by + dy * 0.5], m2 = [bx + dx * 0.86, by + dy * 0.86];
          const upE = [[bx + nx * -w, by + ny * -w], [m1[0] - nx * w * 1.05, m1[1] - ny * w * 1.05], [m2[0] - nx * w * 0.7, m2[1] - ny * w * 0.7], [tx, ty]];
          const loE = [[tx, ty], [m2[0] + nx * w * 0.8, m2[1] + ny * w * 0.8], [m1[0] + nx * w * 1.05, m1[1] + ny * w * 1.05], [bx + nx * w, by + ny * w]];
          fills += `<path d="${smooth(upE, false)}${smooth(loE, false).replace('M', 'L')}Z" fill="${col}"/>`;
          if (edge) fringe += `<path d="${smooth(loE, false)}" fill="none" stroke="${edge}" stroke-width="${f(w * (o2.ew || 0.55))}" stroke-opacity=".92" stroke-linecap="round"/>`;
          lines += S.ink(loE, { w: 0.6, a: 0.7, t0: 0.05, t1: 0.4, color: W.ink }) + (o2.top ? S.ink(upE, { w: 0.45, a: 0.5, color: W.ink }) : '');
        };
        const nP = W.nP || 4, nT = 3, uc = 0.34;
        const pc = W.col, tc = W.tert || W.col;
        for (let j = nP - 1; j >= 0; j--) { const u = 0.86 + (j / Math.max(1, nP - 1)) * 0.14; blade(L * uc, lerp(yu(uc), yl(uc), 0.62 + j * 0.09), L * u, lerp(yu(u), yl(u), 0.35), L * 0.034, shade(pc, 0, 0, 0.012), W.pEdge === undefined ? W.edge : W.pEdge, { ew: 0.4 }); }
        for (let k = 2; k >= 0; k--) { const u = 0.74 + k * 0.045; blade(L * uc, lerp(yu(uc), yl(uc), 0.42 + k * 0.07), L * u, lerp(yu(u), yl(u), 0.2), L * 0.03, shade(W.sec || pc, 0, 0, 0.012), W.sEdge === undefined ? W.edge : W.sEdge, { ew: 0.6 }); }
        for (let k = nT - 1; k >= 0; k--) { const u = 0.56 + k * 0.085; blade(L * 0.28, lerp(yu(0.28), yl(0.28), 0.12 + k * 0.12), L * u, yu(u) + L * (0.02 + k * 0.012), L * 0.052, shade(tc, 0, 0, 0.012), W.tEdge === undefined ? W.edge : W.tEdge, { ew: 0.5, top: k === 0 }); }
        // coverts
        const cov = W.cov || W.col, cu = 0.4;
        const covPts = [[0, yu(0) - 1], [L * 0.2, yu(0.2) - 1], [L * cu, yu(cu)], [L * (cu + 0.03), lerp(yu(cu), yl(cu), 0.5)], [L * cu, yl(cu) * 0.98], [L * 0.2, yl(0.2) + 1], [L * 0.05, yl(0.05) + 1], [-L * 0.03, yl(0) + D * 0.3]];
        fills += `<path d="${smooth(covPts)}" fill="${cov}"/>`;
        const nG = W.nG || 6;
        for (let k = 0; k < nG; k++) {
          const t = (k + 0.5) / nG, y = lerp(yu(cu), yl(cu), t), x = L * (cu + 0.035 * Math.sin(Math.PI * t));
          fills += `<ellipse cx="${f(x - L * 0.05)}" cy="${f(y)}" rx="${f(L * 0.075)}" ry="${f((yl(cu) - yu(cu)) / nG * 0.62)}" fill="${shade(W.gcov || cov, 0, 0, 0.015)}"/>`;
          if (W.bar) fringe += `<path d="M${f(x + L * 0.012)},${f(y - (yl(cu) - yu(cu)) / nG * 0.42)}Q${f(x + L * 0.032)},${f(y)} ${f(x + L * 0.012)},${f(y + (yl(cu) - yu(cu)) / nG * 0.42)}" fill="none" stroke="${W.bar}" stroke-width="${f(L * (W.barW || 0.026))}" stroke-linecap="round" stroke-opacity=".96"/>`;
          lines += S.hair([[x - L * 0.03, y - (yl(cu) - yu(cu)) / nG * 0.5], [x + L * 0.024, y], [x - L * 0.03, y + (yl(cu) - yu(cu)) / nG * 0.5]], { w: 0.4, a: 0.5, color: W.ink });
        }
        const mu = 0.2, segs = [];
        for (let k = 0; k < 5; k++) {
          const t = (k + 0.5) / 5, y = lerp(yu(mu), yl(mu), t), x = L * (mu + 0.02 * Math.sin(Math.PI * t)), hh = (yl(mu) - yu(mu)) / 5 * 0.5;
          if (W.bar2) fringe += `<path d="M${f(x)},${f(y - hh * 0.8)}Q${f(x + L * 0.022)},${f(y)} ${f(x)},${f(y + hh * 0.8)}" fill="none" stroke="${W.bar2}" stroke-width="${f(L * 0.022)}" stroke-linecap="round" stroke-opacity=".95"/>`;
          segs.push([[x - L * 0.02, y - hh], [x - L * 0.02, y + hh], -0.5]);
        }
        for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, y = lerp(yu(0.09), yl(0.09), t); segs.push([[L * 0.07, y - 3], [L * 0.07, y + 3], -0.5]); }
        o += `<g clip-path="${cp}"><g filter="${S.wfid(8, true)}">${fills}</g>${fringe}${W.over ? W.over(L, yu, yl) : ''}</g>`;
        o += lines + S.hairs(segs, { w: 0.4, a: 0.5, color: W.ink });
        if (W.blend) {
          const sc = [[-L * 0.03, -D * 0.1], [L * 0.07, -D * 0.02], [L * 0.12, D * 0.35], [L * 0.08, D * 0.8], [L * 0.0, D * 1.08], [-L * 0.05, D * 0.5]], q = sampleCR(sc, true, 6);
          o += `<path d="${poly(q)}" fill="${W.blend}" fill-opacity=".97" filter="url(#bl1)"/>`;
          const bs = [];
          for (let i = 0; i < 6; i++) { const y = lerp(D * 0.05, D * 0.95, (i + r(0.2, 0.8)) / 6), x = L * (0.08 + 0.05 * Math.sin(Math.PI * (i + 0.5) / 6)); bs.push([[x - L * 0.05, y - 2.4], [x - L * 0.05, y + 2.4], -0.55]); }
          o += S.hairs(bs, { w: 0.45, a: 0.5, color: W.ink });
        }
        o += S.ink(lo.slice(1), { raw: true, w: 1, t0: 0.12, t1: 0.05, a: 0.85, color: W.ink }) + S.ink(up.slice(8), { raw: true, w: 0.55, a: 0.6, color: W.ink });
        return o;
      }, { flipY: true });
    }
    // ---- outline with a few breaks, and soft feather ends where the belly meets the paper
    s += S.contour(sil, { raw: true, w: sp.lineW || 0.95, strokes: 5, gap: 0.03, color: sp.ink, lit: 0.35 });
    if (sp.hatch !== false) s += S.hatch(sil, { frac: 0.2, gap: 2.8, a: 0.26, len: 0.3, color: sp.ink });
    const fl = [];
    for (let i = 0; i < 26; i++) { const th = r(40, 165), p = bp(th, bShape(th) * 0.99); if (inHead(p, 1.1)) continue; fl.push([p, polar(p, rear + r(-30, 10) - (th - 90) * 0.3, r(2, 4.5)), r(-0.2, 0.2)]); }
    s += S.hairs(fl, { w: 0.4, a: 0.5, color: sp.ink });
    if (sp.crest) s += sp.crest(B);
    // ---- bill
    const bl = sp.bill, tipDrop = (bl.droop || 0) * bl.l;
    const tU = Math.asin(clamp((bl.d * 0.52) / hr, -1, 1)) / D2R, tL = Math.asin(clamp((bl.d * 0.6) / hr, -1, 1)) / D2R;
    const kB = bl.inset == null ? 0.97 : bl.inset;
    const topB = hp(-tU, kB), botB = hp(tL, kB), gape = hp(bl.gape == null ? 4 : bl.gape, kB * 0.97), tip = hf(Math.cos(0) * (1 + bl.l / hr), tipDrop / hr);
    const tip2 = hf(1 + (bl.l * (bl.lower || 0.92)) / hr, (tipDrop + bl.d * 0.05) / hr);
    const cul = [topB, hf(1 + (bl.l * 0.5) / hr, (-bl.d * (0.3 + (bl.arch || 0)) + tipDrop * 0.3) / hr), tip];
    const upper = sampleCR(cul, false, 6).concat(bl.hook ? [hf(1 + (bl.l * 0.98) / hr, (tipDrop + bl.hook) / hr)] : [], [hf(1 + (bl.l * 0.45) / hr, (bl.d * 0.06 + tipDrop * 0.4) / hr), gape]);
    const lower = [gape, hf(1 + (bl.l * 0.45) / hr, (bl.d * 0.08 + tipDrop * 0.4) / hr), tip2, hf(1 + (bl.l * 0.4) / hr, (bl.d * 0.42 + tipDrop * 0.2) / hr), botB];
    s += S.paper(poly(lower)) + `<path d="${poly(lower)}" fill="${bl.lo || bl.up}" fill-opacity=".95"/>` + S.contour(S.densify(lower.concat([lower[0]]), 1.5), { raw: true, w: 0.7, strokes: 2 });
    s += S.paper(poly(upper)) + `<path d="${poly(upper)}" fill="${bl.up}" fill-opacity=".95"/>` + S.contour(S.densify(upper.concat([upper[0]]), 1.5), { raw: true, w: 0.75, strokes: 2 });
    if (bl.shine !== false) s += S.hair([hf(1 + (bl.l * 0.12) / hr, (-bl.d * 0.22) / hr), hf(1 + (bl.l * 0.55) / hr, (-bl.d * 0.14 + tipDrop * 0.3) / hr)], { w: 0.5, a: 0.5, color: '#f4efe4' });
    // ---- eye
    const E = sp.eye || {}, ec = hf(E.x == null ? 0.42 : E.x, E.y == null ? -0.14 : E.y), er = hr * (E.r || 0.15);
    if (E.ring) s += `<circle cx="${f(ec[0])}" cy="${f(ec[1])}" r="${f(er * 1.5)}" fill="none" stroke="${E.ring}" stroke-width="${f(er * 0.42)}" stroke-opacity=".95" stroke-dasharray="${E.arcs ? `${f(er * 2.1)} ${f(er * 2.6)}` : 'none'}" transform="rotate(${E.arcs ? 20 : 0} ${f(ec[0])} ${f(ec[1])})"/>`;
    s += `<circle cx="${f(ec[0])}" cy="${f(ec[1])}" r="${f(er)}" fill="${E.col || '#1d1612'}"/>`;
    if (E.iris) s += `<circle cx="${f(ec[0])}" cy="${f(ec[1])}" r="${f(er * 0.55)}" fill="#17110e"/>`;
    s += `<circle cx="${f(ec[0] - er * 0.3)}" cy="${f(ec[1] - er * 0.34)}" r="${f(er * 0.27)}" fill="#fff" fill-opacity=".92"/>`;
    s += `<circle cx="${f(ec[0])}" cy="${f(ec[1])}" r="${f(er)}" fill="none" stroke="${INK}" stroke-width="${f(clamp(er * 0.16, 0.3, 0.6))}" stroke-opacity=".8"/>`;
    return s;
  }
  /** leg and foot. legs: {x (body units), len, col, y (perch height below the body center), type 'twig'|'ground', dx, pr} */
  function leg(sp, B, far) {
    const G = sp.legs, top = B.bf((G.x == null ? -0.08 : G.x) + (far ? 0.12 : 0), 0.78);
    const foot = [top[0] + (G.dx == null ? 4 : G.dx) + (far ? (G.gap == null ? 9 : G.gap) : 0), G.y];
    const col = far ? darker(G.col, 0.07) : G.col, w = G.w || 2.4;
    const knee = [lerp(top[0], foot[0], 0.45) - (G.bend == null ? 3 : G.bend), lerp(top[1], foot[1], 0.5)];
    let s = S.ink([top, knee, foot], { w, color: col, t0: 0.02, t1: 0.02, min: 0.8, a: 1, wob: 0.15 }) + S.ink([[top[0] + w * 0.4, top[1]], [knee[0] + w * 0.4, knee[1]], [foot[0] + w * 0.4, foot[1]]], { w: 0.45, a: 0.7 });
    if (G.feathered) {
      const lp = [top, knee, foot], d = A.taper(sampleCR(lp, false, 6), w * 3.6, w * 2.6);
      s = `<path d="${d}" fill="${WHITE}" fill-opacity=".97" stroke="#4a5560" stroke-width=".7" stroke-opacity=".7"/>`;
      const segs = []; for (let i = 0; i < 14; i++) { const p = ptAt(lp, r(0.1, 1)); segs.push([[p[0] + r(-4, 4), p[1]], [p[0] + r(-5, 5), p[1] + r(3, 7)], 0]); } s += S.hairs(segs, { w: 0.4, a: 0.5, color: '#5f7084' });
      for (const [dx, dy] of [[w * 4.4, 1.5], [w * 3.6, 4], [w * 2.2, 5.5], [-w * 2, 2]]) { const t = [foot, [foot[0] + dx * 0.5, foot[1] + dy * 0.4 - 1], [foot[0] + dx, foot[1] + dy]]; s += S.ink(t, { w: w * 1.5, color: '#4a5560', t0: 0.02, t1: 0.2, min: 0.6, a: 0.75 }) + S.ink(t, { w: w * 1.15, color: WHITE, t0: 0.02, t1: 0.2, min: 0.6, a: 1 }); }
      return s;
    }
    const toe = (pts) => S.ink(pts, { w: w * 0.72, color: col, t0: 0.02, t1: 0.3, min: 0.5, a: 1, wob: 0.1 }) + S.hair(pts, { w: 0.35, a: 0.55 });
    if (G.type === 'ground') {
      for (const [dx, dy] of [[w * 5.2, 1.5], [w * 4.6, -1.5 + (far ? -1 : 2.5)], [w * 3.4, 3.4]]) s += toe([foot, [foot[0] + dx * 0.5, foot[1] + dy * 0.3 - 0.8], [foot[0] + dx, foot[1] + dy]]);
      s += toe([foot, [foot[0] - w * 1.6, foot[1] + 0.4], [foot[0] - w * 3, foot[1] + 1.6]]);
    } else {
      const pr = G.pr || 5;
      for (const dx of [-w * 1.1, w * 0.5, w * 2.1]) s += toe([foot, [foot[0] + dx * 0.8 + 1, foot[1] + pr * 0.35], [foot[0] + dx + 1.5, foot[1] + pr * 1.05], [foot[0] + dx + 0.8, foot[1] + pr * 1.6]]);
      s += toe([foot, [foot[0] - w * 1.9, foot[1] + pr * 0.25], [foot[0] - w * 2.5, foot[1] + pr * 1.1]]);
    }
    return s;
  }
  S.bird = bird;

  // ------------------------------------------------------------ perches
  const BIRCH = '#5a4034', ALDER = '#5f4a3c';
  /** bare winter twig along pts with buds; kind adds catkins, alder cones or snow */
  function perchTwig(pts, w0, w1, o = {}) {
    const q = pts.length > 6 ? pts : sampleCR(pts, false, 10);
    let s = S.twig(q, w0, w1, o.color || BIRCH, { lent: o.lent !== false, marks: o.marks == null ? 16 : o.marks });
    (o.buds || [0.12, 0.3, 0.52, 0.7, 0.9]).forEach((t, i) => { const p = ptAt(q, t), a = angAt(q, t); s += S.bud(p[0], p[1], a + (i % 2 ? 1 : -1) * r(28, 44), o.budL || 8, o.budW || 3.6, o.budCol || '#7a5a3c'); });
    const e = q[q.length - 1];
    s += S.bud(e[0], e[1], angAt(q, 1), (o.budL || 8) * 1.2, (o.budW || 3.6) * 1.1, o.budCol || '#7a5a3c');
    (o.side || []).forEach(([t, d, L, bend]) => { const p = ptAt(q, t), sub = S.arcPts(p, angAt(q, t) + d, L, bend || 0, 14); s += S.twig(sub, lerp(w0, w1, t) * 0.55, 0.9, o.color || BIRCH, { lent: false, marks: 3 }); const ee = sub[sub.length - 1]; s += S.bud(ee[0], ee[1], angAt(sub, 1), 8, 3.4, o.budCol || '#7a5a3c') + S.bud(...ptAt(sub, 0.5), angAt(sub, 0.5) + 35, 7, 3.2, o.budCol || '#7a5a3c'); if (o.sideEnd) s += o.sideEnd(ee, angAt(sub, 1)); });
    return s;
  }
  S.perchTwig = perchTwig;
  const twigThrough = (x0, y0, x1, y1, sag = 6) => S.bez([x0, y0], [lerp(x0, x1, 0.33), lerp(y0, y1, 0.33) + sag], [lerp(x0, x1, 0.66), lerp(y0, y1, 0.66) - sag * 0.4], [x1, y1], 40);

  /** a twig that passes under the bird's feet: slope in degrees, reach to the left and right of the foot */
  const twigAt = (B, slope, L0, L1, w = 6, sag = 5) => { const c = [B.foot[0] + 5, B.foot[1] + w * 0.42], d = [Math.cos(slope * D2R), Math.sin(slope * D2R)]; return twigThrough(c[0] - d[0] * L0, c[1] - d[1] * L0 - sag * 0.4, c[0] + d[0] * L1, c[1] + d[1] * L1, sag); };
  /** a length of trunk running along +x in its own frame (rotate it into place); kind 'birch' or 'spruce' */
  function trunk(len, w, kind) {
    const top = [], bot = [];
    for (let x = 0; x <= len; x += 12) { top.push([x, -w / 2 + r(-1, 1)]); bot.push([x, w / 2 + r(-1.2, 1.2)]); }
    const t2 = sampleCR(top, false, 3), b2 = sampleCR(bot, false, 3), pg = t2.concat(b2.slice().reverse()), d = poly(pg);
    let s = '', inner = '';
    if (kind === 'birch') {
      s += `<path d="${d}" fill="#f5f1e8" fill-opacity=".97"/>`;
      inner += `<path d="M0,${f(w * 0.12)}L${len},${f(w * 0.12)}L${len},${w}L0,${w}Z" fill="#a9a59c" fill-opacity=".5" filter="url(#bl4)"/>`;
      for (let k = 0; k < len / 50; k++) inner += `<ellipse cx="${f(r(10, len - 10))}" cy="${f(r(-w * 0.35, w * 0.2))}" rx="${f(r(12, 30))}" ry="${f(w * r(0.15, 0.3))}" fill="${pick(['#e3c9b4', '#d9d2c2', '#e9dcc8'])}" fill-opacity=".5" filter="url(#bl4)"/>`;
      const segs = [], heavy = [];
      for (let x = 6; x < len - 4; x += r(5, 12)) { const l = r(w * 0.08, w * 0.4), y = r(-w * 0.46, w * 0.46 - l); (r(0, 1) < 0.25 ? heavy : segs).push([[x, y], [x + r(-0.8, 0.8), y + l], r(-0.05, 0.05)]); }
      inner += S.hairs(segs, { w: 0.55, a: 0.6 }) + S.hairs(heavy, { w: 1.5, a: 0.72 });
      for (let k = 0; k < Math.max(1, len / 150); k++) { const x = r(len * 0.15, len * 0.85), y = r(-w * 0.2, w * 0.15), sz = w * r(0.1, 0.15); inner += `<path d="M${f(x - sz * 0.3)},${f(y - sz)}Q${f(x + sz * 1.2)},${f(y)} ${f(x - sz * 0.3)},${f(y + sz)}Q${f(x - sz * 0.9)},${f(y)} ${f(x - sz * 0.3)},${f(y - sz)}Z" fill="#30251e" fill-opacity=".88"/>`; for (const sd of [-1, 1]) inner += S.ink([[x, y + sd * sz * 0.8], [x - sz * 0.9, y + sd * sz * 2.2], [x - sz * 2.6, y + sd * sz * 3.4]], { w: 1.5, t0: 0.05, t1: 0.7, a: 0.8 }); }
    } else {
      s += S.paper(d) + S.wash(d, S.grad([[0, '#9a8674'], [0.5, '#84705e'], [1, '#6a5848']], 0, -w / 2, 0, w / 2), { size: 30, flat: true, off: 0.5 });
      const segs = [];
      for (let k = 0; k < (len * w) / 130; k++) { const x = r(4, len - 8), y = r(-w * 0.46, w * 0.46), l = r(5, 12); segs.push([[x, y - 2], [x + l, y + r(-1, 1)], 0.35], [[x + l * 0.2, y + 2.5], [x + l * 0.9, y + 2], 0]); }
      inner += S.hairs(segs, { w: 0.6, a: 0.6 });
      for (let k = 0; k < len / 40; k++) inner += `<ellipse cx="${f(r(8, len - 8))}" cy="${f(r(-w * 0.4, w * 0.4))}" rx="${f(r(5, 12))}" ry="${f(r(3, 6))}" fill="${pick(['#a9b09a', '#b8b4a2', '#8f9a86'])}" fill-opacity=".55" filter="url(#bl1)"/>`;
    }
    s += `<g clip-path="${S.clipD(d)}">${inner}</g>` + S.hatch(pg, { frac: 0.24, gap: 3, a: 0.32, len: 0.8, ang: 30 });
    return s + S.ink(b2, { raw: true, w: 1.2, t0: 0.02, t1: 0.02, min: 0.5 }) + S.ink(t2.slice(0, Math.floor(t2.length * 0.5)), { raw: true, w: 0.7, a: 0.7 }) + S.ink(t2.slice(Math.floor(t2.length * 0.56)), { raw: true, w: 0.7, a: 0.7 });
  }
  S.trunk = trunk;
  /** a drift of snow under a ground bird */
  const snowBank = (x0, x1, y, h = 16) => S.snow([[x0, y + h * 0.5], [lerp(x0, x1, 0.2), y - h * 0.1], [lerp(x0, x1, 0.45), y - h * 0.35], [lerp(x0, x1, 0.7), y - h * 0.15], [x1, y + h * 0.45], [lerp(x0, x1, 0.75), y + h], [lerp(x0, x1, 0.3), y + h * 1.05]]);
  // sticker-level helper: put a bird drawing at x,y
  const place = (x, y, k, fn, o = {}) => S.frame(x, y, o.rot || 0, fn, { scale: k, flipX: o.flip });

  // ------------------------------------------------------------ species
  const CHICK = { a: 56, b: 43, tilt: 20, head: { r: 30, at: [0.66, -0.62], tilt: 2 }, bill: { l: 10, d: 8, up: '#2b2624', lo: '#3a3430' }, eye: { x: 0.44, y: -0.12, r: 0.125 },
    tail: { l: 98, w0: 8.5, w1: 9, ang: 8, tip: 'notch', notch: 5, n: 4 }, legs: { x: -0.1, col: '#5d6470', y: 54, dx: 5 },
    wing: { len: 1.56, depth: 0.6, ang: 4 } };
  function chickadee(o) {
    return bird({ ...CHICK, ...o.sp,
      tail: { ...CHICK.tail, col: o.tail, edge: o.tailEdge, edgeW: 0.34 },
      wing: { ...CHICK.wing, col: o.wing, cov: o.cov, edge: o.edge, bar: o.bar, blend: o.side },
      perch: o.perch,
      paint: (B) => B.bpatch([[0.46, -1.4], [-1.3, -1.4], [-1.3, -0.1], [-0.7, -0.22], [0.0, -0.4], [0.4, -0.66]], o.back, { size: 16 })
        + B.bpatch([[0.3, 0.12], [-0.2, 0.3], [-0.9, 0.2], [-1.2, 0.5], [-0.8, 1.2], [0.0, 1.25], [0.45, 0.9]], o.flank, { soft: 4, a: o.flankA || 0.85 })
        + (o.nape ? B.hpatch([[-0.3, 0.08], [-1.2, 0.2], [-1.3, 1.0], [-0.6, 1.1], [-0.15, 0.6]], o.nape, { soft: 2, a: 0.95 }) : '')
        + B.hpatch([[1.3, 0.0], [0.6, 0.1], [-0.1, 0.14], [-0.7, 0.44], [-1.0, 0.92], [-1.7, 0.9], [-1.7, -0.6], [-0.8, -1.5], [0.7, -1.5], [1.4, -0.6]], o.cap, { size: 10, a: 1 })
        + B.hpatch([[1.25, 0.14], [0.75, 0.2], [0.45, 0.45], [0.36, 0.82], [0.58, 1.1], [1.0, 1.05], [1.3, 0.62]], o.bib, { size: 8 }),
      detail: (B) => B.bticks([[0.4, -0.9], [-1.2, -0.9], [-1.2, -0.2], [0.3, -0.5]], { n: 26, len: 6, a: 0.35 })
        + B.bticks([[0.4, 0.2], [-0.9, 0.3], [-0.8, 0.95], [0.3, 0.9]], { n: 22, len: 5, a: 0.3, color: darker(o.flank, 0.3) })
        + B.hticks([[0.9, -0.2], [-0.8, -0.1], [-0.8, -0.9], [0.6, -0.95]], { n: 14, len: 4, a: 0.3, color: lighter(o.cap, 0.25) })
        + B.hticks([[0.9, 0.7], [0.4, 0.7], [0.3, 1.1], [0.8, 1.3]], { n: 14, len: 3, a: 0.6, dir: 90, jit: 40, color: o.bib }),
    });
  }
  seed(801);
  add('bird-chickadee', 'Black-capped chickadee', 'Birds', 400, 340,
    place(196, 152, 1.32, () => chickadee({ cap: '#27221f', bib: '#27221f', back: '#8f9391', flank: '#d9c3a0', side: '#ece6d8', wing: '#5c5f62', cov: '#74787a', edge: '#eceae2', bar: '#eceae2', tail: '#5c6064', tailEdge: '#e8e6de',
      perch: (B) => perchTwig(twigAt(B, -5, 136, 118, 7), 7, 3.4, { side: [[0.2, -34, 52, 10], [0.76, 30, 46, -14]] }) })));
  seed(802);
  add('bird-boreal-chickadee', 'Boreal chickadee', 'Birds', 400, 340,
    place(204, 150, 1.32, () => chickadee({ cap: '#6f5644', bib: '#2b2522', back: '#8a7f72', flank: '#b5825c', side: '#cfae90', flankA: 0.9, nape: '#9c9c9a', wing: '#62605e', cov: '#77736d', edge: '#a9a59c', bar: null, tail: '#66656a', tailEdge: '#aeb0b0',
      sp: { tilt: 14 },
      perch: (B) => S.spruceBranch(twigAt(B, 4, 128, 132, 5, -4), { n: 5, len: 44, band: '#c3ccbd', w0: 5, w1: 2.4, nl: 11.5 }) }), { flip: true }));

  seed(803);
  add('bird-redpoll', 'Common redpoll', 'Birds', 400, 340, place(200, 150, 1.4, () => bird({
    a: 52, b: 37, tilt: 20, head: { r: 24, at: [0.7, -0.62], tilt: 4 }, bill: { l: 8.5, d: 8.5, up: '#c9a24c', lo: '#dcb85e', arch: -0.1 }, eye: { x: 0.4, y: -0.1, r: 0.125 },
    tail: { l: 76, w0: 8, w1: 10, ang: 8, tip: 'notch', notch: 13, n: 4, col: '#5c4e42', edge: '#d9d2c2', edgeW: 0.25 },
    legs: { x: -0.1, col: '#3a322c', y: 48, dx: 5, w: 2.1 },
    wing: { len: 1.55, depth: 0.6, ang: 4, col: '#57493e', cov: '#6a5a4a', edge: '#d9cfba', bar: '#f1eee4', bar2: '#f1eee4', blend: '#cdbfa8' },
    perch: (B) => perchTwig(twigAt(B, -8, 128, 106, 5.5), 5.5, 2.6, { buds: [0.1, 0.34, 0.9], side: [[0.68, 32, 40, 30]], sideEnd: (e, a) => S.catkin(S.bez(e, [e[0] + 3, e[1] + 14], [e[0] - 3, e[1] + 30], [e[0] + 2, e[1] + 44], 20), 7, '#a88e58', { tip: 0.5 }) })
      + S.catkin(S.bez([B.foot[0] - 92, B.foot[1] + 12], [B.foot[0] - 90, B.foot[1] + 26], [B.foot[0] - 96, B.foot[1] + 40], [B.foot[0] - 92, B.foot[1] + 54], 20), 7, '#b59a5a', { tip: 0.5 }),
    paint: (B) => B.bpatch([[0.5, -1.4], [-1.3, -1.4], [-1.3, -0.1], [-0.7, -0.2], [0.0, -0.36], [0.4, -0.62]], '#a48e74', { size: 16 })
      + B.bpatch([[0.75, -0.2], [0.25, 0.1], [0.0, 0.55], [0.35, 0.95], [0.85, 0.75], [1.05, 0.2]], '#d49a9c', { soft: 4, a: 0.75 })
      + B.hpatch([[0.3, 0.0], [-0.5, -0.1], [-1.3, 0.2], [-1.4, 0.9], [-0.5, 1.0], [0.1, 0.6]], '#b9a488', { soft: 2, a: 0.85 })
      + B.hpatch([[0.5, -0.4], [-0.3, -0.5], [-1.2, -0.3], [-1.5, 0.3], [-1.6, -0.8], [-0.6, -1.5], [0.3, -1.4]], '#9c8870', { soft: 1, a: 0.9 })
      + B.hpatch([[1.0, -0.42], [0.62, -0.36], [0.2, -0.56], [0.18, -0.98], [0.62, -1.12], [1.02, -0.8]], '#a2343a', { size: 6 })
      + B.hpatch([[1.2, -0.2], [0.82, -0.16], [0.7, 0.2], [0.8, 0.62], [1.12, 0.6], [1.3, 0.2]], '#2e2623', { size: 5 }),
    detail: (B) => B.bticks([[0.4, -0.95], [-1.2, -0.95], [-1.2, -0.2], [0.3, -0.45]], { n: 26, len: 9, a: 0.6, w: 1.1, color: '#4a3c32', jit: 8 })
      + B.bticks([[0.2, 0.2], [-0.9, 0.25], [-1.0, 0.8], [0.1, 0.85]], { n: 16, len: 10, a: 0.5, w: 1, color: '#6a5646', jit: 8 })
      + B.hticks([[0.2, -0.2], [-1.0, -0.1], [-1.0, -0.9], [0.1, -0.95]], { n: 12, len: 4, a: 0.5, w: 0.7, color: '#4a3c32' }),
  })));

  seed(804);
  add('bird-nuthatch', 'Red-breasted nuthatch', 'Birds', 340, 420,
    S.frame(96, 0, 90, () => trunk(420, 92, 'spruce'))
    + place(193, 196, 1.42, () => bird({
      a: 54, b: 31, tilt: 2, head: { r: 23, at: [0.84, -0.42], tilt: 30 }, bill: { l: 21, d: 6, up: '#3a3d44', lo: '#8a8f96', droop: -0.05, arch: -0.25, lower: 0.96 }, eye: { x: 0.36, y: -0.1, r: 0.12 },
      tail: { l: 36, w0: 10, w1: 11, ang: -4, tip: 'square', n: 3, col: '#5f6c7a', edge: '#d9d6cc', edgeW: 0.3 },
      legs: { x: 0.05, col: '#4a4038', y: 36, dx: 9, type: 'ground', w: 2.3, bend: -2, gap: -20 },
      wing: { len: 1.5, depth: 0.62, ang: 2, col: '#58687a', cov: '#6f8496', edge: '#8fa2b2', blend: '#c78a5a' },
      paint: (B) => B.bpatch([[1.2, -0.2], [0.5, 0.0], [-0.4, 0.05], [-1.2, 0.2], [-1.2, 1.3], [0.9, 1.3], [1.3, 0.6]], '#c78a5a', { soft: 2, a: 0.95 })
        + B.bpatch([[0.6, -1.4], [-1.3, -1.4], [-1.3, 0.05], [-0.5, -0.1], [0.3, -0.3], [0.62, -0.6]], '#6f8496', { size: 16 })
        + B.hpatch([[1.2, -0.52], [0.3, -0.6], [-0.6, -0.42], [-1.3, 0.0], [-1.6, -0.6], [-0.8, -1.5], [0.6, -1.5], [1.3, -0.9]], '#2a2624', { size: 8 })
        + B.hpatch([[1.2, -0.2], [0.6, -0.16], [0.1, -0.14], [-0.5, 0.02], [-1.2, 0.46], [-1.3, 0.72], [-0.5, 0.3], [0.1, 0.1], [0.7, 0.04], [1.2, 0.02]], '#2a2624', { size: 5 }),
      detail: (B) => B.bticks([[0.4, -0.9], [-1.2, -0.9], [-1.2, -0.1], [0.3, -0.4]], { n: 20, len: 6, a: 0.35 }) + B.bticks([[0.8, 0.3], [-0.9, 0.3], [-0.8, 0.95], [0.6, 0.9]], { n: 22, len: 5, a: 0.35, color: '#8a5a38' }),
    }), { rot: 104 }));

  seed(805);
  (() => {
    // Bohemian waxwing with mountain ash berries
    const body = '#a8958a';
    const wax = () => bird({
      a: 64, b: 35, tilt: 32, head: { r: 24, at: [0.74, -0.74], tilt: 0 }, bill: { l: 10, d: 8, up: '#26211f', lo: '#3a3430', droop: 0.08 }, eye: { x: 0.4, y: -0.12, r: 0.12 },
      tail: { l: 62, w0: 10, w1: 12, ang: 4, tip: 'square', n: 4, grad: [[0, '#8a8a8e'], [0.55, '#55555c'], [0.8, '#2c2a2e']], band: ['#d8b63c', 0.15] },
      legs: { x: -0.2, col: '#2e2a28', y: 56, dx: 4, w: 2.4 },
      wing: { len: 1.5, depth: 0.58, ang: 5, col: '#3c3a40', cov: '#9a8a80', gcov: '#4a474c', tert: '#8f8078', edge: null, pEdge: '#d8ba48', sEdge: '#ece9df', bar: '#f1eee4', blend: body,
        over: (L, yu, yl) => [0.76, 0.8, 0.84].map((u, i) => `<path d="M${f(L * u)},${f(lerp(yu(u), yl(u), 0.22 + i * 0.06))}l${f(L * 0.035)},${f(L * 0.012)}" stroke="#b03a34" stroke-width="${f(L * 0.02)}" stroke-linecap="round"/>`).join('') },
      base: body,
      perch: (B) => perchTwig(twigAt(B, 6, 150, 130, 6.5), 6.5, 3, { color: '#6a4c3a', buds: [0.1, 0.32, 0.9], lent: false }),
      paint: (B) => B.bpatch([[0.5, 0.3], [-0.5, 0.2], [-1.2, 0.3], [-1.2, 1.3], [0.4, 1.3]], '#aaa7a4', { soft: 4, a: 0.9 })
        + B.bpatch([[-0.62, 0.52], [-1.3, 0.3], [-1.4, 1.2], [-0.7, 1.1]], '#9a4a30', { soft: 2, a: 0.95 })
        + B.bpatch([[-0.5, -1.3], [-1.3, -1.3], [-1.3, 0.0], [-0.8, -0.3]], '#96959a', { soft: 4, a: 0.9 })
        + B.hpatch([[1.3, -0.7], [0.2, -0.9], [-0.3, 0.0], [0.2, 0.9], [1.0, 1.0], [1.4, 0.3]], '#b98058', { soft: 4, a: 0.8 })
        + B.hpatch([[1.2, -0.3], [0.7, -0.36], [0.25, -0.34], [-0.4, -0.5], [-1.0, -0.86], [-0.5, -0.3], [0.1, 0.0], [0.7, 0.02], [1.2, 0.0]], '#241f1d', { size: 5 })
        + B.hpatch([[1.2, 0.1], [0.7, 0.16], [0.42, 0.5], [0.5, 0.95], [0.95, 0.9], [1.25, 0.5]], '#241f1d', { size: 5 })
        + `<path d="${S.smooth([B.hf(0.74, 0.1), B.hf(0.4, 0.12), B.hf(0.1, 0.06)], false)}" fill="none" stroke="#f1eee4" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".9"/>`,
      detail: (B) => B.bticks([[0.5, -0.9], [-1.1, -0.9], [-1.1, 0.9], [0.5, 0.9]], { n: 46, len: 6, a: 0.28 }),
      crest: (B) => { const up = [B.hf(0.92, -0.5), B.hf(0.45, -0.98), B.hf(-0.3, -1.24), B.hf(-1.0, -1.4), B.hf(-1.6, -1.38)], dn = [B.hf(-1.6, -1.38), B.hf(-1.2, -1.08), B.hf(-1.0, -0.62)]; const q = sampleCR(up, false, 6).concat(sampleCR(dn, false, 6), [B.hf(-0.5, -0.3), B.hf(0.4, -0.42)]); return `<path d="${poly(q)}" fill="${S.grad([[0, '#b98058'], [0.6, '#a8907c'], [1, body]], ...B.hf(0.9, -0.6), ...B.hf(-1.6, -1.4))}"/>` + S.hairs([[B.hf(0.3, -0.9), B.hf(-1.2, -1.3), 0.04], [B.hf(-0.2, -0.8), B.hf(-1.1, -1.16), 0.04]], { w: 0.4, a: 0.5 }) + S.ink(up, { w: 1 , t0: 0.1, t1: 0.1 }) + S.ink(dn, { w: 0.8, a: 0.85, t0: 0.05, t1: 0.3 }); },
    });
    // rowan cluster hanging from the twig
    const berries = (x, y, tx, ty) => { let s = S.ink([[tx, ty], [lerp(tx, x, 0.5) + 4, lerp(ty, y, 0.4)], [x, y]], { w: 1.6, color: '#6a4c3a', t0: 0.05, t1: 0.3, min: 0.5 }); const pts = []; for (let i = 0; i < 17; i++) { const a = r(0, 360), d = Math.sqrt(r(0, 1)) * 30; pts.push([x + Math.cos(a * D2R) * d, y + 30 + Math.sin(a * D2R) * d * 0.8]); } pts.forEach((p) => { s += S.hair([[x, y], [lerp(x, p[0], 0.5) + r(-3, 3), lerp(y, p[1], 0.5)], p], { w: 0.5, a: 0.6, color: '#7a5a40' }); }); pts.sort((p, q) => p[1] - q[1]).forEach((p) => { s += S.berry(p[0], p[1], r(6.4, 7.8), pick(['#c4552f', '#b94a2e', '#cc6236']), { calyx: 'star', ca: 90 }); }); return s; };
    seed(805);
    add('bird-waxwing', 'Bohemian waxwing', 'Birds', 400, 380, berries(300, 262, 286, 232) + berries(96, 244, 110, 214) + place(196, 150, 1.34, wax));
  })();

  seed(806);
  add('bird-pine-grosbeak', 'Pine grosbeak', 'Birds', 420, 340, place(214, 146, 1.2, () => bird({
    a: 70, b: 46, tilt: 16, head: { r: 28, at: [0.7, -0.62], tilt: 0 }, bill: { l: 13, d: 13, up: '#3a3634', lo: '#4a4644', droop: 0.22, hook: 1.5, arch: 0.1 }, eye: { x: 0.4, y: -0.12, r: 0.115 },
    tail: { l: 96, w0: 10, w1: 12, ang: 6, tip: 'notch', notch: 9, n: 4, col: '#3e3c40', edge: '#8a8a90', edgeW: 0.2 },
    legs: { x: -0.1, col: '#2e2a28', y: 58, dx: 5, w: 2.6 },
    wing: { len: 1.5, depth: 0.58, ang: 4, col: '#38363a', cov: '#4a464a', edge: '#e9e6dc', bar: '#f1eee4', bar2: '#f1eee4', barW: 0.03, blend: '#b06064' },
    base: '#a9aaae',
    perch: (B) => S.spruceBranch(twigAt(B, -4, 158, 132, 6, 3), { n: 6, len: 50, band: '#c3ccbd', w0: 5.6, w1: 2.4, nl: 12 }) + S.snow([[B.foot[0] - 120, B.foot[1] + 2], [B.foot[0] - 96, B.foot[1] - 9], [B.foot[0] - 62, B.foot[1] - 6], [B.foot[0] - 40, B.foot[1] + 3], [B.foot[0] - 70, B.foot[1] + 8], [B.foot[0] - 104, B.foot[1] + 9]]) + S.snow([[B.foot[0] + 52, B.foot[1] + 0], [B.foot[0] + 80, B.foot[1] - 9], [B.foot[0] + 118, B.foot[1] - 6], [B.foot[0] + 134, B.foot[1] + 4], [B.foot[0] + 96, B.foot[1] + 8], [B.foot[0] + 64, B.foot[1] + 7]]),
    paint: (B) => B.bpatch([[1.3, -1.4], [-1.3, -1.4], [-1.3, 0.0], [-0.6, 0.1], [-0.1, 0.5], [0.5, 0.9], [1.3, 0.8]], '#b25e62', { soft: 4, a: 0.95 })
      + B.hpatch([[1.5, -1.5], [-1.5, -1.5], [-1.5, 1.3], [1.5, 1.3]], '#b65a5e', { soft: 2, a: 0.9 })
      + B.hpatch([[1.2, -0.3], [0.8, -0.34], [0.5, -0.2], [0.75, 0.0], [1.2, 0.0]], '#5a3c3e', { soft: 1, a: 0.7 }),
    detail: (B) => B.bticks([[0.4, -0.95], [-1.2, -0.95], [-1.2, -0.2], [0.3, -0.45]], { n: 26, len: 7, a: 0.55, w: 1, color: '#5a3438', jit: 10 })
      + B.bticks([[0.9, 0.0], [-0.3, 0.3], [-0.9, 0.9], [0.6, 0.9]], { n: 30, len: 6, a: 0.3 }) + B.hticks([[0.8, -0.8], [-0.9, -0.8], [-0.9, 0.6], [0.6, 0.8]], { n: 20, len: 4, a: 0.35, color: '#7a3a40' }),
  })));

  seed(807);
  add('bird-canada-jay', 'Canada jay', 'Birds', 440, 360, place(234, 150, 1.16, () => bird({
    a: 72, b: 50, tilt: 22, head: { r: 31, at: [0.66, -0.64], tilt: 2 }, bill: { l: 15, d: 9, up: '#26221f', lo: '#33302c', droop: 0.1 }, eye: { x: 0.46, y: -0.1, r: 0.12 },
    tail: { l: 128, w0: 11, w1: 13, ang: 6, tip: 'round', n: 5, grad: [[0, '#84878c'], [0.86, '#72757a'], [0.95, '#d6d4cc']] },
    legs: { x: -0.12, col: '#2c2826', y: 62, dx: 5, w: 2.8 },
    wing: { len: 1.5, depth: 0.6, ang: 5, col: '#6f7277', cov: '#84878c', edge: '#b9bbbb', blend: '#c2c1bc' },
    perch: (B) => S.frame(B.foot[0] + 2, B.foot[1] + 4, 96, () => trunk(150, 22, 'spruce')) + S.spruceSprig(S.arcPts([B.foot[0] + 4, B.foot[1] + 40], 150, 60, -20), { band: '#c3ccbd', nl: 12, w0: 2.6 }) + S.spruceSprig(S.arcPts([B.foot[0], B.foot[1] + 84], 26, 54, 18), { band: '#c3ccbd', nl: 12, w0: 2.6 }),
    paint: (B) => B.bpatch([[1.2, -0.3], [0.4, 0.0], [-0.5, 0.1], [-1.2, 0.2], [-1.2, 1.3], [1.2, 1.3]], '#c2c1bc', { soft: 4, a: 0.9 })
      + B.bpatch([[0.42, -1.4], [-1.3, -1.4], [-1.3, 0.0], [-0.6, -0.14], [0.1, -0.34], [0.4, -0.7]], '#8a8d92', { size: 16 })
      + B.hpatch([[-0.1, -1.5], [-0.16, -0.62], [-0.46, 0.0], [-0.95, 0.62], [-1.7, 0.95], [-1.8, -0.4], [-1.0, -1.6]], '#55524f', { size: 8 }),
    detail: (B) => B.bticks([[0.4, -0.95], [-1.2, -0.95], [-1.2, -0.1], [0.3, -0.4]], { n: 26, len: 7, a: 0.35 }) + B.bticks([[0.9, 0.0], [-0.9, 0.3], [-0.9, 1.0], [0.7, 0.95]], { n: 40, len: 7, a: 0.3 }) + B.hticks([[1, -0.6], [-0.1, -0.9], [0.0, 0.9], [0.9, 0.9]], { n: 12, len: 4, a: 0.25 }),
  })));

  seed(808);
  add('bird-junco', 'Dark-eyed junco', 'Birds', 400, 300, place(190, 128, 1.36, () => bird({
    a: 54, b: 38, tilt: 12, head: { r: 25, at: [0.7, -0.58], tilt: 0 }, bill: { l: 9, d: 8.5, up: '#dbb0a2', lo: '#e3bdb0', arch: -0.1 }, eye: { x: 0.42, y: -0.12, r: 0.12 },
    tail: { l: 80, w0: 8.5, w1: 10, ang: 4, tip: 'notch', notch: 4, n: 4, col: '#4c4f55', edge: '#f1eee6', edgeW: 0.55 },
    legs: { x: -0.08, col: '#a8796a', y: 56, dx: 5, type: 'ground', w: 2 },
    wing: { len: 1.52, depth: 0.58, ang: 4, col: '#4a4d53', cov: '#5a5d63', edge: '#8a8d92', blend: '#5d6066' },
    base: '#5d6066', paper: '#f6f3ea',
    perch: (B) => snowBank(B.foot[0] - 120, B.foot[1] ? B.foot[0] + 120 : 0, B.foot[1] + 2, 14) + S.dots([[B.foot[0] + 60, B.foot[1] + 4], [B.foot[0] + 74, B.foot[1] + 8], [B.foot[0] + 48, B.foot[1] + 9], [B.foot[0] + 86, B.foot[1] + 5]], { w: 2.2, color: '#6a5646', a: 0.9 }),
    paint: (B) => B.bpatch([[0.42, 0.42], [-0.1, 0.22], [-0.7, 0.2], [-1.3, 0.2], [-1.3, 1.4], [0.5, 1.4], [0.62, 0.9]], '#f4f1e8', { soft: 2, a: 1 })
      + B.bpatch([[0.3, -1.3], [-1.2, -1.3], [-1.2, -0.3], [0.2, -0.5]], '#665f5a', { soft: 4, a: 0.5 }),
    detail: (B) => B.bticks([[1, -0.9], [-1.2, -0.9], [-1.2, 0.1], [0.9, 0.3]], { n: 40, len: 6, a: 0.3, color: '#2a2a2e' }) + B.hticks([[0.9, -0.9], [-0.9, -0.9], [-0.9, 0.9], [0.8, 0.9]], { n: 16, len: 4, a: 0.3, color: '#2a2a2e' }),
  }), { flip: true }));

  seed(809);
  add('bird-snow-bunting', 'Snow bunting', 'Birds', 400, 300, place(206, 130, 1.34, () => bird({
    a: 58, b: 38, tilt: 8, head: { r: 25, at: [0.72, -0.56], tilt: 0 }, bill: { l: 9, d: 8, up: '#d3a040', lo: '#dcae52', arch: -0.1 }, eye: { x: 0.42, y: -0.12, r: 0.12 },
    tail: { l: 70, w0: 9, w1: 11, ang: 2, tip: 'notch', notch: 8, n: 4, col: '#2f2b29', edge: '#f1eee6', edgeW: 0.55 },
    legs: { x: -0.08, col: '#2c2826', y: 54, dx: 5, type: 'ground', w: 2 },
    wing: { len: 1.6, depth: 0.58, ang: 3, col: '#2f2b29', sec: '#f0ede4', cov: '#f0ede4', gcov: '#f0ede4', tert: '#3a322c', tEdge: '#c9955c', sEdge: null, pEdge: '#d9d6cc', ink: '#4a4038', blend: '#f3f0e8' },
    perch: (B) => snowBank(B.foot[0] - 124, B.foot[0] + 120, B.foot[1] + 2, 13) + [[-80, -6], [-96, -2], [70, -5]].map(([dx, dy]) => S.blade(B.foot[0] + dx, B.foot[1] + 4, -90 + r(-20, 20), r(26, 44), 1.6, '#b9a070', {})).join(''),
    paint: (B) => B.bpatch([[0.4, -1.4], [-1.3, -1.4], [-1.3, -0.15], [-0.6, -0.24], [0.0, -0.4], [0.36, -0.66]], '#c9a87a', { size: 14 })
      + B.bpatch([[0.9, -0.1], [0.4, 0.05], [0.25, 0.5], [0.6, 0.7], [1.0, 0.4]], '#cfa070', { soft: 4, a: 0.8 })
      + B.hpatch([[1.0, -0.6], [0.2, -0.62], [-0.8, -0.3], [-1.5, 0.3], [-1.6, -0.8], [-0.6, -1.5], [0.6, -1.4]], '#c08a54', { soft: 2, a: 0.9 })
      + B.hpatch([[0.1, 0.0], [-0.5, -0.05], [-0.8, 0.4], [-0.3, 0.6], [0.1, 0.4]], '#c9955c', { soft: 2, a: 0.8 }),
    detail: (B) => B.bticks([[0.3, -0.95], [-1.2, -0.95], [-1.2, -0.3], [0.2, -0.5]], { n: 20, len: 9, a: 0.75, w: 1.5, color: '#2f2826', jit: 8 }) + B.bticks([[0.8, 0.2], [-0.9, 0.3], [-0.9, 0.95], [0.6, 0.9]], { n: 22, len: 5, a: 0.22 }),
  })));

  seed(810);
  add('bird-ptarmigan', 'Willow ptarmigan in winter', 'Birds', 420, 360, place(204, 168, 1.12, () => bird({
    a: 86, b: 56, tilt: 14, taper: 1.3, head: { r: 26, at: [0.84, -0.86], tilt: 0 }, bill: { l: 11, d: 11, up: '#27221f', lo: '#322c29', droop: 0.25, hook: 1, arch: 0.15 }, eye: { x: 0.36, y: -0.14, r: 0.11 },
    neck: 1.02, neck2: 1.05,
    tail: { l: 34, w0: 15, w1: 16, ang: -2, tip: 'round', n: 4, col: '#2b2725', root: 0.82, over: (l, w0, w1) => `<path d="M${-l * 0.2},${-w0 * 1.6}L${l * 0.56},${-w1 * 1.6}Q${l * 0.74},0 ${l * 0.5},${w1 * 1.6}L${-l * 0.2},${w0 * 1.6}Z" fill="#f7f4ec" filter="url(#bl1)"/>` },
    legs: { x: -0.06, col: '#f1eee6', y: 76, dx: 6, type: 'ground', w: 3.2, feathered: true, gap: 14 },
    wing: { len: 1.3, depth: 0.56, ang: 6, col: '#f3f0e8', cov: '#f6f3ec', edge: null, ink: '#6f7f90', sy: -0.26 },
    ink: '#4a5560', shade: 0.3, shadeCol: '#7f93a8',
    perch: (B) => snowBank(B.foot[0] - 170, B.foot[0] + 150, B.foot[1] + 3, 18) + perchTwig(S.arcPts([B.foot[0] + 96, B.foot[1] + 6], -68, 74, 12, 16), 2.6, 1, { color: '#8a5a44', buds: [0.3, 0.5, 0.7, 0.86], lent: false, marks: 0, budCol: '#a8734f' }) + perchTwig(S.arcPts([B.foot[0] + 110, B.foot[1] + 6], -50, 52, -10, 16), 2.2, 1, { color: '#8a5a44', buds: [0.4, 0.7], lent: false, marks: 0, budCol: '#a8734f' }),
    paint: (B) => `<path d="${S.smooth([B.hf(0.62, -0.42), B.hf(0.36, -0.52), B.hf(0.12, -0.4)], false)}" fill="none" stroke="#b0423a" stroke-width="2.6" stroke-linecap="round"/>`,
    detail: (B) => B.bticks([[1, -0.9], [-1.1, -0.9], [-1.1, 0.9], [0.9, 0.9]], { n: 80, len: 7, a: 0.3, color: '#5f7084', bow: 0.3 }) + B.hticks([[0.8, -0.8], [-0.9, -0.8], [-0.9, 0.9], [0.6, 0.9]], { n: 14, len: 4, a: 0.3, color: '#5f7084' }),
  })));

  seed(811);
  add('bird-robin', 'American robin', 'Birds', 400, 360, place(190, 150, 1.22, () => bird({
    a: 68, b: 43, tilt: 32, head: { r: 25.5, at: [0.72, -0.74], tilt: 4 }, bill: { l: 17, d: 7.5, up: '#d3a23a', lo: '#dcb04a', droop: 0.08 }, eye: { x: 0.4, y: -0.14, r: 0.125, ring: '#f1eee6', arcs: true },
    tail: { l: 88, w0: 10, w1: 12, ang: 8, tip: 'round', n: 4, col: '#45423f', edge: '#8a8780', edgeW: 0.15 },
    legs: { x: -0.1, col: '#7a5a40', y: 80, dx: 7, type: 'ground', w: 2.7, bend: 4 },
    wing: { len: 1.5, depth: 0.6, ang: 6, col: '#55514c', cov: '#66625c', edge: '#9a968c', blend: '#bf6a3c' },
    perch: (B) => S.ground(B.foot[0] - 110, B.foot[0] + 120, B.foot[1] + 2, { grass: 22, gh: 0.9 }),
    paint: (B) => B.bpatch([[1.2, -0.5], [0.45, -0.2], [-0.2, 0.1], [-0.75, 0.3], [-0.6, 1.3], [1.2, 1.3]], '#bf6a3c', { size: 16 })
      + B.bpatch([[0.42, -1.4], [-1.3, -1.4], [-1.3, 0.1], [-0.7, -0.05], [0.0, -0.3], [0.4, -0.7]], '#6a665f', { size: 16 })
      + B.hpatch([[1.5, -1.5], [-1.5, -1.5], [-1.5, 0.9], [-0.2, 1.0], [0.5, 0.6], [1.3, 0.2]], '#3b3733', { size: 10 })
      + B.hpatch([[1.2, 0.15], [0.7, 0.2], [0.4, 0.6], [0.6, 1.0], [1.0, 0.95], [1.2, 0.6]], '#f1eee6', { soft: 1, a: 0.95 }),
    detail: (B) => B.bticks([[0.4, -0.95], [-1.2, -0.95], [-1.2, -0.1], [0.3, -0.4]], { n: 26, len: 7, a: 0.35 }) + B.bticks([[0.9, -0.2], [-0.5, 0.3], [-0.5, 0.95], [0.8, 0.95]], { n: 36, len: 6, a: 0.3, color: '#7a3a20' })
      + B.hticks([[1.1, 0.25], [0.6, 0.3], [0.5, 0.9], [1.0, 0.9]], { n: 9, len: 5, a: 0.8, w: 0.8, dir: 100, jit: 12, color: '#2b2724' }),
  })));

  seed(812);
  add('bird-magpie', 'Black-billed magpie', 'Birds', 480, 340, place(310, 128, 1.02, () => bird({
    a: 74, b: 46, tilt: 20, head: { r: 27, at: [0.72, -0.66], tilt: 0 }, bill: { l: 21, d: 10.5, up: '#221e1c', lo: '#2c2826', droop: 0.14, hook: 1 }, eye: { x: 0.42, y: -0.12, r: 0.11 },
    tail: { l: 230, w0: 11, w1: 15, ang: 2, tip: 'point', n: 5, grad: [[0, '#2f4a50'], [0.5, '#34525a'], [0.85, '#3a4466'], [1, '#2a2a36']] },
    legs: { x: -0.1, col: '#231f1d', y: 64, dx: 6, w: 3 },
    wing: { len: 1.46, depth: 0.58, ang: 5, col: '#33506a', cov: '#2c2a2e', gcov: '#34485e', tert: '#365a6c', edge: null, ink: '#1f1c1b', blend: '#2c2a2e',
      over: (L, yu, yl) => `<ellipse cx="${f(L * 0.2)}" cy="${f(yu(0.2) + 2)}" rx="${f(L * 0.2)}" ry="${f(L * 0.065)}" fill="#f4f1e8" transform="rotate(4 ${f(L * 0.2)} ${f(yu(0.2))})"/>` },
    base: '#2c2a2e',
    perch: (B) => perchTwig(twigAt(B, -3, 250, 110, 8, 3), 8, 4, { color: '#6a5444', buds: [0.5, 0.92], side: [[0.86, 36, 44, -10]], lent: false }),
    paint: (B) => B.bpatch([[0.42, 0.36], [0.0, 0.2], [-0.7, 0.22], [-1.3, 0.3], [-1.3, 1.4], [0.3, 1.4], [0.56, 0.9]], '#f4f1e8', { soft: 1, a: 1 })
      + B.bpatch([[1, -1.2], [0, -1.3], [-0.4, -0.7], [0.5, -0.5]], '#3d4658', { soft: 4, a: 0.5 }),
    detail: (B) => B.bticks([[1, -0.9], [-1.2, -0.9], [-1.2, 0.1], [0.9, 0.3]], { n: 40, len: 6, a: 0.35, color: '#6a7488' }) + B.hticks([[0.9, -0.9], [-0.9, -0.9], [-0.9, 0.9], [0.8, 0.9]], { n: 18, len: 4, a: 0.35, color: '#6a7488' }),
  })));

  seed(813);
  add('bird-downy', 'Downy woodpecker', 'Birds', 340, 420,
    S.frame(248, 0, 90, () => trunk(420, 96, 'birch'))
    + place(158, 214, 1.4, () => bird({
      a: 54, b: 31, tilt: 10, head: { r: 22, at: [0.82, -0.66], tilt: -8 }, bill: { l: 13, d: 6, up: '#3a3836', lo: '#55524e', arch: -0.3, lower: 0.97 }, eye: { x: 0.4, y: -0.14, r: 0.12 },
      tail: { l: 66, w0: 9, w1: 9, ang: 30, tip: 'point', n: 3, col: '#2b2725', edge: '#f1eee6', edgeW: 0.4 },
      legs: { x: 0.2, col: '#5a5d63', y: 34, dx: 8, type: 'ground', w: 2.2, bend: -2, gap: -16 },
      wing: { len: 1.52, depth: 0.62, ang: 3, col: '#2b2725', cov: '#2b2725', edge: null, ink: '#191513',
        over: (L, yu, yl) => { let o = ''; for (const [u0, n, t0, t1] of [[0.3, 4, 0.1, 0.9], [0.44, 5, 0.1, 0.9], [0.58, 5, 0.08, 0.8], [0.72, 4, 0.1, 0.7], [0.85, 3, 0.1, 0.6]]) for (let i = 0; i < n; i++) { const t = lerp(t0, t1, i / (n - 1)), u = u0 + 0.03 * (i % 2); o += `<ellipse cx="${f(L * u)}" cy="${f(lerp(yu(u), yl(u), t))}" rx="${f(L * 0.024)}" ry="${f(L * 0.016)}" fill="#f4f1e8"/>`; } return o; } },
      paint: (B) => B.bpatch([[0.3, -1.4], [-1.3, -1.4], [-1.3, -0.5], [-0.4, -0.62], [0.3, -0.7]], '#2b2725', { size: 10 })
        + B.bpatch([[0.2, -1.5], [-0.9, -1.5], [-0.9, -0.74], [0.1, -0.8]], '#f6f3ea', { soft: 1, a: 1 })
        + B.hpatch([[1.2, -0.56], [0.2, -0.64], [-0.8, -0.5], [-1.4, -0.3], [-1.5, -1.0], [-0.6, -1.6], [0.7, -1.5], [1.3, -0.9]], '#2b2725', { size: 8 })
        + B.hpatch([[0.75, -0.2], [0.2, -0.24], [-0.4, -0.14], [-1.2, 0.14], [-1.4, 0.56], [-0.5, 0.2], [0.2, 0.02], [0.72, 0.0]], '#2b2725', { size: 5 })
        + B.hpatch([[1.05, 0.26], [0.5, 0.3], [-0.1, 0.56], [-0.7, 1.0], [-0.4, 1.1], [0.2, 0.74], [0.9, 0.5]], '#2b2725', { size: 4 })
        + B.hpatch([[-0.5, -1.0], [-0.98, -0.6], [-1.1, -0.2], [-0.82, -0.22], [-0.56, -0.56]], '#b0423a', { size: 4, a: 1 }),
      detail: (B) => B.bticks([[0.9, 0.0], [-0.9, 0.2], [-0.9, 0.95], [0.7, 0.9]], { n: 30, len: 5, a: 0.28 }),
    }), { rot: -76 }));

  seed(814);
  add('bird-raven', 'Common raven', 'Birds', 460, 380, place(214, 168, 1.06, () => bird({
    a: 96, b: 52, tilt: 22, head: { r: 31, at: [0.84, -0.62], tilt: 6, shape: (ph) => 1 + 0.07 * Math.exp(-Math.pow((ph + 60) / 30, 2)) }, bill: { l: 44, d: 19, up: '#211e1e', lo: '#2a2727', droop: 0.14, hook: 2.5, arch: 0.18, gape: 6, lower: 0.9 }, eye: { x: 0.36, y: -0.16, r: 0.1 },
    tail: { l: 122, w0: 16, w1: 22, ang: 4, tip: 'wedge', n: 6, col: '#2a282c' },
    legs: { x: -0.12, col: '#211e1e', y: 84, dx: 6, w: 3.8, bend: 5, pr: 7 },
    wing: { len: 1.62, depth: 0.6, ang: 4, col: '#2c2a30', cov: '#302e34', tert: '#33323a', edge: '#4a4c5c', ink: '#131112', nP: 5, blend: '#2e2c30' },
    base: '#2e2c30', ink: '#171415', shade: 0.25, shadeCol: '#100e10', hatch: false,
    perch: (B) => S.frame(B.foot[0] + 4, B.foot[1] + 6, 93, () => trunk(140, 34, 'spruce')) + S.ink([[B.foot[0] - 12, B.foot[1] + 60], [B.foot[0] - 46, B.foot[1] + 44], [B.foot[0] - 78, B.foot[1] + 46]], { w: 3.4, color: '#6a5848', t0: 0.02, t1: 0.5, min: 0.3 }),
    paint: (B) => B.bpatch([[0.9, -1.2], [-0.2, -1.3], [-0.9, -0.6], [0.4, -0.4]], '#474c66', { soft: 4, a: 0.6 }) + B.hpatch([[0.8, -0.9], [-0.2, -1.1], [-0.7, -0.3], [0.5, -0.2]], '#474c66', { soft: 2, a: 0.55 })
      + B.bpatch([[0.9, 0.0], [0.1, 0.3], [-0.5, 0.8], [0.5, 0.9]], '#3e4254', { soft: 4, a: 0.45 }),
    detail: (B) => B.bticks([[1, -0.9], [-1.2, -0.9], [-1.2, 0.9], [0.9, 0.9]], { n: 70, len: 8, a: 0.4, color: '#7a809a', bow: 0.25 })
      + B.hticks([[0.9, 0.2], [0.2, 0.3], [-0.3, 1.2], [0.5, 1.6], [1.0, 0.9]], { n: 24, len: 9, a: 0.55, w: 0.6, dir: 110, jit: 14, color: '#8a90a8' })
      + B.hticks([[1.0, -0.4], [0.5, -0.5], [0.5, -0.1], [1.0, -0.1]], { n: 8, len: 7, a: 0.6, dir: 0, jit: 10, color: '#6a6a70' }),
  })));

  seed(815);
  (() => {
    // boreal owl, facing the viewer on a spruce bough
    const BR = '#6b5443', cx = 180;
    const silC = [[180, 58], [215, 62], [244, 82], [256, 115], [251, 150], [246, 172], [256, 215], [254, 262], [237, 305], [214, 327], [180, 331], [146, 327], [123, 305], [106, 262], [104, 215], [114, 172], [109, 150], [104, 115], [116, 82], [145, 62]];
    const sil = sampleCR(silC, true, 6), d = poly(sil), cp = S.clipD(d);
    let s = '';
    // tail under the branch
    const tail = S.shapePts([[156, 318, 1], [204, 318, 1], [202, 372], [180, 378], [158, 372]], 6);
    s += S.paper(poly(tail)) + S.wash(poly(tail), BR, { size: 14 }) + [338, 352, 365].map((y) => `<path d="M158,${y}Q180,${y + 5} 202,${y}" stroke="#efe9da" stroke-width="3.4" fill="none" stroke-opacity=".9"/>`).join('') + S.contour(tail, { raw: true, w: 0.9 });
    s += S.spruceBranch(S.bez([14, 338], [110, 322], [250, 334], [346, 316], 50), { n: 6, len: 44, band: '#c3ccbd', w0: 9, w1: 3.4, nl: 12 });
    s += S.paper(d);
    let inner = '';
    // breast streaks
    for (let i = 0; i < 34; i++) { const x = r(128, 232), y = r(172, 296), l = r(14, 30); inner += `<path d="M${f(x)},${f(y)}q${f(r(-3, 3))},${f(l * 0.5)} ${f(r(-2, 2))},${f(l)}" stroke="${pick(['#7a5c46', '#6b5443', '#8a6a50'])}" stroke-width="${f(r(2.6, 5.4))}" stroke-opacity="${f(r(0.5, 0.8))}" stroke-linecap="round" fill="none" filter="url(#bl1)"/>` + S.hairs([[[x + r(-2, 2), y + 2], [x + r(-2, 2), y + l], r(-0.1, 0.1)]], { w: 0.5, a: 0.5, color: '#4a3628' }); }
    // wings down each side, crown
    for (const sx of [-1, 1]) {
      const X = (x) => cx + sx * (x - cx);
      inner += S.wash(smooth([[X(250), 160], [X(236), 176], [X(228), 230], [X(232), 290], [X(222), 330], [X(270), 330], [X(272), 160]]), BR, { size: 20, off: 0.5 });
      const sp = []; for (let k = 0; k < 9; k++) sp.push([X(240 + (k % 3) * 5 + r(-2, 2)), 190 + k * 14 + r(-3, 3)]);
      inner += S.dots(sp, { color: '#f1ebdc', w: 6, a: 0.95 }) + S.hairs([[[X(236), 186], [X(232), 290], 0.04], [[X(244), 200], [X(240), 310], 0.03]], { w: 0.5, a: 0.5 });
    }
    inner += S.wash(smooth([[96, 160], [100, 60], [180, 44], [260, 60], [264, 160], [240, 120], [222, 92], [196, 86], [180, 104], [164, 86], [138, 92], [120, 120]]), BR, { size: 20, off: 0.4, a: 0.96 });
    const cs = []; for (let i = 0; i < 80; i++) { const x = r(112, 248), y = r(60, 104); if (Math.hypot(x - 180, y - 150) > 62 && Math.abs(x - 180) < 16 + (y - 56) * 1.9) cs.push([x, y]); }
    inner += S.dots(cs, { color: '#f1ebdc', w: 3, a: 0.95 });
    // facial discs
    for (const sx of [-1, 1]) {
      const c = [cx + sx * 30, 124];
      const disc = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * 360; disc.push(polar(c, a, 37 * (1 + 0.03 * Math.cos((a - (sx > 0 ? 180 : 0)) * D2R)))); }
      inner += `<path d="${smooth(disc)}" fill="#e6e1d6" fill-opacity=".98"/>`;
      const rad = []; for (let k = 0; k < 46; k++) { const a = r(0, 360); rad.push([polar(c, a, r(13, 18)), polar(c, a, r(26, 35)), 0]); }
      inner += S.hairs(rad, { w: 0.4, a: 0.35, color: '#6a6258' });
      const rim = []; for (let a = (sx > 0 ? -80 : 100); a <= (sx > 0 ? 120 : 300); a += 12) rim.push(polar(c, a, 37));
      inner += S.ink(rim, { w: 3.6, color: '#2e2420', t0: 0.18, t1: 0.25, min: 0.15, a: 0.92 });
      inner += `<ellipse cx="${f(c[0] - sx * 9)}" cy="${f(c[1] + 4)}" rx="7" ry="11" fill="#3a2e28" fill-opacity=".55" filter="url(#bl2)"/>`;
    }
    s += `<g clip-path="${cp}">${inner}<path d="${d}" fill="#4a4038" fill-opacity=".22" transform="translate(26,30)" filter="url(#bl8)"/></g>`;
    // brows, bill, eyes
    s += S.ink([[178, 132], [170, 108], [150, 92], [132, 94]], { w: 3, color: '#f4efe2', a: 1, t0: 0.05, t1: 0.5 }) + S.ink([[182, 132], [190, 108], [210, 92], [228, 94]], { w: 3, color: '#f4efe2', a: 1, t0: 0.05, t1: 0.5 });
    const bill = S.shapePts([[173, 132], [180, 128], [187, 132], [184, 146], [180, 154, 1], [176, 146]], 5);
    s += S.paper(poly(bill)) + S.wash(poly(bill), '#d6c9a2', { size: 5, off: 0 }) + S.contour(bill, { raw: true, w: 0.8, strokes: 2 });
    for (const sx of [-1, 1]) { const e = [cx + sx * 27, 121]; s += `<circle cx="${e[0]}" cy="${e[1]}" r="12.5" fill="#2a211c"/><circle cx="${e[0]}" cy="${e[1]}" r="10.6" fill="#d8b43c"/><circle cx="${e[0]}" cy="${e[1]}" r="10.6" fill="#a8792a" fill-opacity=".35" transform="translate(1.5,2)" clip-path="${S.clipD(`M${e[0] - 10.6},${e[1]}a10.6,10.6 0 1 0 21.2,0a10.6,10.6 0 1 0 -21.2,0`)}"/><circle cx="${e[0] + sx * -0.6}" cy="${e[1]}" r="5.6" fill="#17110e"/><circle cx="${e[0] - 3.2}" cy="${e[1] - 3.6}" r="2.2" fill="#fff" fill-opacity=".95"/>`; }
    s += S.hatch(sil, { frac: 0.2, gap: 3, a: 0.3, len: 0.3 }) + S.contour(sil, { raw: true, w: 1.1, strokes: 6, gap: 0.02 });
    const fl = []; for (let i = 0; i < 40; i++) { const p = sil[Math.floor(r(0, sil.length))]; if (p[1] < 150) continue; fl.push([p, [p[0] + r(-2, 2), p[1] + r(3, 7)], 0]); } s += S.hairs(fl, { w: 0.4, a: 0.5 });
    // feet
    for (const sx of [-1, 1]) for (const k of [-1, 0, 1]) {
      const x = cx + sx * 22 + k * 8.5, toe = sampleCR([[x - 4, 318], [x - 4.4, 330], [x - 2.4, 338], [x + 2.4, 338], [x + 4.4, 330], [x + 4, 318]], false, 5);
      s += `<path d="${poly(toe)}" fill="#efe9da" fill-opacity=".98"/>` + S.ink(toe, { raw: true, w: 0.7, a: 0.8 }) + S.ink([[x, 337], [x + 0.6, 343], [x - 1.4, 348]], { w: 2, color: '#2a211c', t0: 0.05, t1: 0.6 });
    }
    add('bird-boreal-owl', 'Boreal owl', 'Birds', 360, 400, s);
  })();

  seed(816);
  (() => {
    // feather study: three found feathers laid side by side
    let s = S.feather({ base: [70, 356], c1: [64, 250], c2: [86, 130], tip: [74, 30], W: 30, narrow: 0.5, col: '#5c5f66', edge: '#eceae2', tipCol: '#4a4d54', tipAt: 0.8, down: 18, splits: 2 });
    s += S.feather({ base: [196, 362], c1: [206, 250], c2: [186, 130], tip: [204, 24], W: 34, narrow: 0.55, col: '#7f97b4', bars: 9, bar: '#2e3442', barW: 4.5, tipCol: '#efede6', tipAt: 0.9, down: 16, splits: 2 });
    s += S.feather({ base: [318, 352], c1: [326, 270], c2: [306, 170], tip: [322, 84], W: 38, narrow: 0.9, col: '#f1eee6', baseCol: '#b9b3a8', baseAt: 0.3, down: 40, downCol: '#d9d6cf', barbCol: '#8a8f96', barbA: 0.4, shaft: '#b9b3a8', splits: 3, round: 0.9, pw: 0.42 });
    add('feather-study', 'Feather study', 'Birds', 400, 380, s);
  })();
};
