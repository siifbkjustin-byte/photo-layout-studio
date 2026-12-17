'use strict';
/* Layout library. All slot rectangles are fractions (0..1) of the page's inner area.
   "tile" slots get uniform gutters between neighbors; "free" slots are placed as-is. */
(function () {
  function G(cols, rows, cells) {
    return cells.map(([c, r, w, h]) => ({ fx: c / cols, fy: r / rows, fw: w / cols, fh: h / rows }));
  }
  function grid(cols, rows) {
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r, 1, 1]);
    return G(cols, rows, cells);
  }
  const L = [];
  function add(id, name, slots, opts = {}) { L.push({ id, name, count: slots.length, slots, ...opts }); }

  // 1 photo
  add('1-bleed', 'Full page, edge to edge', G(1, 1, [[0, 0, 1, 1]]), { fullBleed: true, tags: ['calendar'] });
  add('1-margin', 'Full page with border', G(1, 1, [[0, 0, 1, 1]]));
  add('1-center', 'Centered photo', [{ fx: 0.12, fy: 0.08, fw: 0.76, fh: 0.84 }], { free: true });
  add('1-left', 'Photo left, open right', [{ fx: 0, fy: 0, fw: 0.64, fh: 1 }], { free: true });
  add('1-polaroid', 'Single polaroid', [{ fx: 0.2, fy: 0.08, fw: 0.6, fh: 0.84, rot: -3, frame: 'polaroid' }], { free: true });

  // 2 photos
  add('2-side', 'Side by side', grid(2, 1));
  add('2-stack', 'Stacked', grid(1, 2));
  add('2-bigleft', 'Large left', G(3, 1, [[0, 0, 2, 1], [2, 0, 1, 1]]));
  add('2-bigright', 'Large right', G(3, 1, [[0, 0, 1, 1], [1, 0, 2, 1]]));
  add('2-bigtop', 'Large top', G(1, 3, [[0, 0, 1, 2], [0, 2, 1, 1]]));
  add('2-stagger', 'Staggered pair', [{ fx: 0, fy: 0, fw: 0.62, fh: 0.56 }, { fx: 0.38, fy: 0.44, fw: 0.62, fh: 0.56 }], { free: true, shadow: true });
  add('2-polaroid', 'Two polaroids', [
    { fx: 0.04, fy: 0.08, fw: 0.44, fh: 0.8, rot: -4, frame: 'polaroid' },
    { fx: 0.52, fy: 0.12, fw: 0.44, fh: 0.8, rot: 3, frame: 'polaroid' }], { free: true });

  // 3 photos
  add('3-across', 'Three across', grid(3, 1));
  add('3-rows', 'Three rows', grid(1, 3));
  add('3-bigleft', 'Large left, two stacked', G(2, 2, [[0, 0, 1, 2], [1, 0, 1, 1], [1, 1, 1, 1]]));
  add('3-bigright', 'Two stacked, large right', G(2, 2, [[0, 0, 1, 1], [0, 1, 1, 1], [1, 0, 1, 2]]));
  add('3-wideleft', 'Wide left, two stacked', G(3, 2, [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1]]));
  add('3-bigtop', 'Large top, two below', G(2, 2, [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]]));
  add('3-bigbottom', 'Two top, wide bottom', G(2, 3, [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 2, 2]]));
  add('3-staircase', 'Staircase', [
    { fx: 0, fy: 0, fw: 0.42, fh: 0.3 }, { fx: 0.29, fy: 0.35, fw: 0.42, fh: 0.3 }, { fx: 0.58, fy: 0.7, fw: 0.42, fh: 0.3 }], { free: true, shadow: true });
  add('3-tallmid', 'Tall center', G(4, 1, [[0, 0, 1, 1], [1, 0, 2, 1], [3, 0, 1, 1]]));
  add('3-scatter', 'Scattered polaroids', [
    { fx: 0.02, fy: 0.1, fw: 0.34, fh: 0.62, rot: -6, frame: 'polaroid' },
    { fx: 0.33, fy: 0.3, fw: 0.34, fh: 0.62, rot: 3, frame: 'polaroid' },
    { fx: 0.64, fy: 0.06, fw: 0.34, fh: 0.62, rot: -2, frame: 'polaroid' }], { free: true });

  // 4 photos
  add('4-grid', 'Grid of four', grid(2, 2));
  add('4-across', 'Four across', grid(4, 1));
  add('4-bigleft', 'Large left, three stacked', G(3, 3, [[0, 0, 2, 3], [2, 0, 1, 1], [2, 1, 1, 1], [2, 2, 1, 1]]));
  add('4-bigright', 'Three stacked, large right', G(3, 3, [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1], [1, 0, 2, 3]]));
  add('4-bigtop', 'Large top, three below', G(3, 2, [[0, 0, 3, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]]));
  add('4-bigbottom', 'Three top, large bottom', G(3, 2, [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [0, 1, 3, 1]]));
  add('4-brick', 'Brick', G(5, 2, [[0, 0, 3, 1], [3, 0, 2, 1], [0, 1, 2, 1], [2, 1, 3, 1]]));
  add('5-pinwheel', 'Pinwheel', G(3, 3, [[0, 0, 2, 1], [2, 0, 1, 2], [1, 2, 2, 1], [0, 1, 1, 2], [1, 1, 1, 1]]));
  add('4-collage', 'Offset collage', [
    { fx: 0.12, fy: 0, fw: 0.36, fh: 0.5 }, { fx: 0.52, fy: 0.08, fw: 0.36, fh: 0.48 },
    { fx: 0.04, fy: 0.54, fw: 0.42, fh: 0.46 }, { fx: 0.5, fy: 0.6, fw: 0.4, fh: 0.4 }], { free: true, shadow: true });

  // 5 photos
  add('5-bigleft', 'Large left, grid of four', G(4, 2, [[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1]]));
  add('5-bigright', 'Grid of four, large right', G(4, 2, [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 0, 2, 2]]));
  add('5-tallmid', 'Tall center, four corners', G(4, 2, [[0, 0, 1, 1], [0, 1, 1, 1], [1, 0, 2, 2], [3, 0, 1, 1], [3, 1, 1, 1]]));
  add('5-2over3', 'Two over three', G(6, 2, [[0, 0, 3, 1], [3, 0, 3, 1], [0, 1, 2, 1], [2, 1, 2, 1], [4, 1, 2, 1]]));
  add('5-3over2', 'Three over two', G(6, 2, [[0, 0, 2, 1], [2, 0, 2, 1], [4, 0, 2, 1], [0, 1, 3, 1], [3, 1, 3, 1]]));
  add('5-column', 'Large left, four stacked', G(4, 4, [[0, 0, 3, 4], [3, 0, 1, 1], [3, 1, 1, 1], [3, 2, 1, 1], [3, 3, 1, 1]]));
  add('5-bigtop', 'Large top, four below', G(4, 3, [[0, 0, 4, 2], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1], [3, 2, 1, 1]]));
  add('5-across', 'Five across', grid(5, 1));

  // 6 photos
  add('6-grid', 'Three by two', grid(3, 2));
  add('6-grid-tall', 'Two by three', grid(2, 3));
  add('6-bigcorner', 'Large corner, five around', G(3, 3, [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1]]));
  add('6-feature', 'Feature top, three below', G(3, 4, [[0, 0, 2, 2], [2, 0, 1, 1], [2, 1, 1, 1], [0, 2, 1, 2], [1, 2, 1, 2], [2, 2, 1, 2]]));
  add('6-brick', 'Brick of six', G(12, 2, [[0, 0, 5, 1], [5, 0, 4, 1], [9, 0, 3, 1], [0, 1, 3, 1], [3, 1, 4, 1], [7, 1, 5, 1]]));
  add('6-twobig', 'Two large, four small', G(4, 3, [[0, 0, 2, 2], [2, 0, 2, 2], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1], [3, 2, 1, 1]]));

  // 7 photos
  add('7-feature', 'Feature, small grid', G(4, 3, [[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 2, 1], [2, 2, 2, 1]]));
  add('7-4over3', 'Four over three', G(12, 2, [[0, 0, 3, 1], [3, 0, 3, 1], [6, 0, 3, 1], [9, 0, 3, 1], [0, 1, 4, 1], [4, 1, 4, 1], [8, 1, 4, 1]]));
  add('7-bigleft', 'Large left, six small', G(4, 3, [[0, 0, 2, 3], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [2, 2, 1, 1], [3, 2, 1, 1]]));
  add('7-center', 'Center feature, six around', G(4, 3, [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1], [1, 0, 2, 3], [3, 0, 1, 1], [3, 1, 1, 1], [3, 2, 1, 1]]));

  // 8 to 10 photos
  add('8-grid', 'Four by two', grid(4, 2));
  add('8-feature', 'Feature and seven', G(4, 3, [[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 2, 1]]));
  add('8-3-2-3', 'Rows of 3-2-3', G(6, 3, [[0, 0, 2, 1], [2, 0, 2, 1], [4, 0, 2, 1], [0, 1, 3, 1], [3, 1, 3, 1], [0, 2, 2, 1], [2, 2, 2, 1], [4, 2, 2, 1]]));
  add('9-grid', 'Three by three', grid(3, 3));
  add('9-feature', 'Feature and eight', G(4, 3, [[0, 0, 2, 2], [2, 0, 1, 1], [3, 0, 1, 1], [2, 1, 1, 1], [3, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1], [3, 2, 1, 1]]));
  add('10-grid', 'Five by two', grid(5, 2));
  add('10-center', 'Center feature, nine around', G(5, 3, [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1], [1, 0, 1, 1], [1, 2, 1, 1], [2, 0, 2, 3], [4, 0, 1, 1], [4, 1, 1, 1], [4, 2, 1, 1], [1, 1, 1, 1]]));

  // Many photos (covers)
  add('12-grid', 'Four by three', grid(4, 3));
  add('12-grid-wide', 'Six by two', grid(6, 2));
  add('13-center', 'Center feature, twelve around', G(4, 4, [[1, 1, 2, 2], [0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [3, 0, 1, 1], [0, 1, 1, 1], [3, 1, 1, 1], [0, 2, 1, 1], [3, 2, 1, 1], [0, 3, 1, 1], [1, 3, 1, 1], [2, 3, 1, 1], [3, 3, 1, 1]]));
  add('16-grid', 'Four by four', grid(4, 4));
  add('20-grid', 'Five by four', grid(5, 4));
  add('24-grid', 'Six by four', grid(6, 4));
  add('30-grid', 'Six by five', grid(6, 5));


  // Airy layouts: smaller photos with open space around them (room for captions, or a calmer page)
  const A = { free: true, airy: true };
  add('a1-small', 'Small centered', [{ fx: 0.26, fy: 0.16, fw: 0.48, fh: 0.68 }], A);
  add('a1-top', 'Photo with space below', [{ fx: 0.16, fy: 0.03, fw: 0.68, fh: 0.7 }], A);
  add('a1-left', 'Photo left, space right', [{ fx: 0.05, fy: 0.12, fw: 0.5, fh: 0.76 }], A);
  add('a1-shadow', 'Floating photo', [{ fx: 0.2, fy: 0.12, fw: 0.6, fh: 0.76 }], { ...A, shadow: true });
  add('a2-pair', 'Pair with space', [{ fx: 0.07, fy: 0.18, fw: 0.4, fh: 0.64 }, { fx: 0.53, fy: 0.18, fw: 0.4, fh: 0.64 }], A);
  add('a2-diag', 'Diagonal pair', [{ fx: 0.05, fy: 0.05, fw: 0.45, fh: 0.47 }, { fx: 0.5, fy: 0.48, fw: 0.45, fh: 0.47 }], A);
  add('a2-stackleft', 'Two stacked left, space right', [{ fx: 0.04, fy: 0.05, fw: 0.44, fh: 0.42 }, { fx: 0.04, fy: 0.53, fw: 0.44, fh: 0.42 }], A);
  add('a2-tilted', 'Tilted pair', [{ fx: 0.08, fy: 0.14, fw: 0.4, fh: 0.62, rot: -4 }, { fx: 0.52, fy: 0.22, fw: 0.4, fh: 0.62, rot: 3 }], { ...A, shadow: true });
  add('a3-row', 'Row of three with space', [0, 1, 2].map((i) => ({ fx: 0.05 + i * 0.32, fy: 0.24, fw: 0.26, fh: 0.52 })), A);
  add('a3-band', 'Band of three', [0, 1, 2].map((i) => ({ fx: 0.02 + i * 0.33, fy: 0.3, fw: 0.3, fh: 0.4 })), A);
  add('a3-feature', 'Feature and two, airy', [{ fx: 0.05, fy: 0.1, fw: 0.5, fh: 0.8 }, { fx: 0.62, fy: 0.1, fw: 0.33, fh: 0.37 }, { fx: 0.62, fy: 0.53, fw: 0.33, fh: 0.37 }], A);
  add('a3-steps', 'Gentle steps', [{ fx: 0.04, fy: 0.08, fw: 0.28, fh: 0.42 }, { fx: 0.36, fy: 0.29, fw: 0.28, fh: 0.42 }, { fx: 0.68, fy: 0.5, fw: 0.28, fh: 0.42 }], { ...A, shadow: true });
  add('a4-grid', 'Grid of four, airy', [{ fx: 0.12, fy: 0.07, fw: 0.36, fh: 0.4 }, { fx: 0.52, fy: 0.07, fw: 0.36, fh: 0.4 }, { fx: 0.12, fy: 0.53, fw: 0.36, fh: 0.4 }, { fx: 0.52, fy: 0.53, fw: 0.36, fh: 0.4 }], A);
  add('a4-squares', 'Four squares in a row', [0, 1, 2, 3].map((i) => ({ fx: 0.03 + i * 0.245, fy: 0.34, fw: 0.2, fh: 0.27 })), A);
  add('a4-gallery', 'Gallery wall', [{ fx: 0.05, fy: 0.1, fw: 0.34, fh: 0.5 }, { fx: 0.44, fy: 0.1, fw: 0.24, fh: 0.32 }, { fx: 0.44, fy: 0.48, fw: 0.24, fh: 0.4 }, { fx: 0.73, fy: 0.22, fw: 0.22, fh: 0.56 }], A);
  add('a5-corners', 'Center and four corners', [{ fx: 0.34, fy: 0.24, fw: 0.32, fh: 0.52 }, { fx: 0.05, fy: 0.05, fw: 0.24, fh: 0.34 }, { fx: 0.71, fy: 0.05, fw: 0.24, fh: 0.34 }, { fx: 0.05, fy: 0.61, fw: 0.24, fh: 0.34 }, { fx: 0.71, fy: 0.61, fw: 0.24, fh: 0.34 }], A);
  add('a5-gallery', 'Gallery of five', [{ fx: 0.04, fy: 0.12, fw: 0.26, fh: 0.36 }, { fx: 0.04, fy: 0.54, fw: 0.26, fh: 0.34 }, { fx: 0.35, fy: 0.12, fw: 0.3, fh: 0.76 }, { fx: 0.7, fy: 0.12, fw: 0.26, fh: 0.34 }, { fx: 0.7, fy: 0.52, fw: 0.26, fh: 0.36 }], A);
  add('a6-grid', 'Six with space', [0, 1, 2, 3, 4, 5].map((i) => ({ fx: 0.06 + (i % 3) * 0.32, fy: 0.08 + Math.floor(i / 3) * 0.46, fw: 0.26, fh: 0.38 })), A);
  add('a6-film', 'Film strip', [0, 1, 2, 3, 4, 5].map((i) => ({ fx: 0.02 + i * 0.164, fy: 0.36, fw: 0.15, fh: 0.28 })), A);
  add('a8-border', 'Photo border, open center', [
    { fx: 0, fy: 0, fw: 0.3, fh: 0.3 }, { fx: 0.35, fy: 0, fw: 0.3, fh: 0.3 }, { fx: 0.7, fy: 0, fw: 0.3, fh: 0.3 },
    { fx: 0, fy: 0.35, fw: 0.3, fh: 0.3 }, { fx: 0.7, fy: 0.35, fw: 0.3, fh: 0.3 },
    { fx: 0, fy: 0.7, fw: 0.3, fh: 0.3 }, { fx: 0.35, fy: 0.7, fw: 0.3, fh: 0.3 }, { fx: 0.7, fy: 0.7, fw: 0.3, fh: 0.3 }], A);
  add('a9-grid', 'Nine with space', [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ fx: 0.09 + (i % 3) * 0.3, fy: 0.04 + Math.floor(i / 3) * 0.33, fw: 0.22, fh: 0.27 })), A);

  // ---------------------------------------------------------------- generators
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Random guillotine mosaic with n tiles, for cover collages. */
  function mosaic(n, seed, pageAspect) {
    const rand = rng(seed * 7919 + n * 31);
    const ar = (r) => (r.fw * pageAspect) / r.fh;
    const ok = (r) => ar(r) > 0.5 && ar(r) < 2.1;
    const split = (r, vertical, t) => (vertical
      ? [{ fx: r.fx, fy: r.fy, fw: r.fw * t, fh: r.fh }, { fx: r.fx + r.fw * t, fy: r.fy, fw: r.fw * (1 - t), fh: r.fh }]
      : [{ fx: r.fx, fy: r.fy, fw: r.fw, fh: r.fh * t }, { fx: r.fx, fy: r.fy + r.fh * t, fw: r.fw, fh: r.fh * (1 - t) }]);
    let rects = [{ fx: 0, fy: 0, fw: 1, fh: 1 }];
    let guard = 0;
    while (rects.length < n && guard++ < 2000) {
      rects.sort((a, b) => b.fw * b.fh - a.fw * a.fh);
      const pickIdx = rand() < 0.7 ? 0 : Math.floor(rand() * Math.min(rects.length, 3));
      const r = rects[pickIdx];
      const a0 = ar(r);
      let vertical = a0 > 1.2 ? true : a0 < 0.83 ? false : rand() < 0.5;
      let t = 0.36 + rand() * 0.28;
      let parts = split(r, vertical, t);
      if (!parts.every(ok)) { vertical = !vertical; parts = split(r, vertical, t); }
      if (!parts.every(ok)) { parts = split(r, a0 >= 1, 0.5); }
      rects.splice(pickIdx, 1, ...parts);
    }
    rects.sort((p, q) => (Math.abs(p.fy - q.fy) > 0.02 ? p.fy - q.fy : p.fx - q.fx));
    return { id: `mosaic-${n}-${seed}`, name: `Mosaic of ${n}`, count: n, slots: rects, generated: true };
  }

  /** Rows sized to the photos' own aspect ratios so nothing gets cropped (justified collage). */
  function smartFit(aspects, pageAspect) {
    const n = aspects.length;
    if (!n) return null;
    let best = null;
    for (let rows = 1; rows <= Math.min(n, 8); rows++) {
      // balanced partition of aspect sums into contiguous rows
      const target = aspects.reduce((s, a) => s + a, 0) / rows;
      const groups = [];
      let cur = [], sum = 0;
      aspects.forEach((a, i) => {
        const remainingRows = rows - groups.length - 1;
        const remainingItems = n - i;
        if (cur.length && sum + a / 2 > target && remainingRows > 0 && remainingItems > remainingRows - 0) {
          groups.push(cur); cur = []; sum = 0;
        }
        cur.push(i); sum += a;
      });
      if (cur.length) groups.push(cur);
      if (groups.length !== rows) continue;
      // each row scaled to full width: height = width / sum(aspects)
      const heights = groups.map((g) => 1 / g.reduce((s, i) => s + aspects[i], 0));
      const totalH = heights.reduce((s, h) => s + h, 0) * pageAspect; // in units of inner height
      const score = Math.abs(Math.log(totalH));
      if (!best || score < best.score) best = { score, groups, heights, totalH };
    }
    if (!best) return null;
    const slots = new Array(n);
    let y = 0;
    best.groups.forEach((g, gi) => {
      const rowH = (best.heights[gi] * pageAspect) / best.totalH;
      const sum = g.reduce((s, i) => s + aspects[i], 0);
      let x = 0;
      g.forEach((i) => {
        const w = aspects[i] / sum;
        slots[i] = { fx: x, fy: y, fw: w, fh: rowH };
        x += w;
      });
      y += rowH;
    });
    return { id: 'smart-fit', name: 'Smart fit', count: n, slots, generated: true };
  }

  function byId(id, pageAspect) {
    const fixed = L.find((l) => l.id === id);
    if (fixed) return fixed;
    const m = /^mosaic-(\d+)-(\d+)$/.exec(id || '');
    if (m) return mosaic(+m[1], +m[2], pageAspect || 11 / 8.5);
    return null;
  }

  // Cover collages: fixed mosaics so the calendar cover layout shows up in the picker
  [[20, 7], [24, 3], [16, 5], [12, 11], [25, 2], [30, 4], [18, 9], [22, 6]].forEach(([n, seed]) => {
    const m = mosaic(n, seed, 10.6 / 8.1);
    L.push({ ...m, name: `Cover collage of ${n}`, cover: true });
  });

  window.Layouts = { list: L, mosaic, smartFit, byId };
})();
