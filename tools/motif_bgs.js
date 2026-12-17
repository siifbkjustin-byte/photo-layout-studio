/* Botanical and seasonal backgrounds, composed from the sticker art over existing washes and papers.
   Evaluated inside the running app page (it needs the app's assets and window.api.writePath).
   Call: await window.__makeMotifBackgrounds(outDir, startIndex) -> manifest entries */
window.__makeMotifBackgrounds = async (outDir, startIndex) => {
  const SZ = 2000;
  let seedState = 7;
  const rnd = () => { seedState |= 0; seedState = (seedState + 0x6d2b79f5) | 0; let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r = (a, b) => a + rnd() * (b - a);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const man = await (await fetch('assets/stickers/manifest.json')).json();
  const imgs = {};
  for (const m of man) { const im = new Image(); im.src = 'assets/stickers/' + m.file; await im.decode(); imgs[m.id] = { im, asp: m.h / m.w }; }
  const bgs = await (await fetch('assets/backgrounds/manifest.json')).json();
  async function baseImg(id) { const b = bgs.find((x) => x.id === id); const im = new Image(); im.src = 'assets/backgrounds/' + b.file; await im.decode(); return im; }

  const tc = document.createElement('canvas');
  function tinted(im, w, h, color) {
    tc.width = w; tc.height = h;
    const x = tc.getContext('2d');
    x.clearRect(0, 0, w, h);
    x.filter = 'grayscale(1) brightness(1.35)'; x.drawImage(im, 0, 0, w, h); x.filter = 'none';
    x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0, w, h);
    x.globalCompositeOperation = 'source-over';
    return tc;
  }
  /** place one motif: x,y = center in px, w = width px */
  function put(ctx, sid, x, y, w, o = {}) {
    const s = imgs[sid];
    if (!s) throw new Error('no sticker ' + sid);
    const h = w * s.asp;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(((o.rot || 0) * Math.PI) / 180);
    ctx.scale(o.flip ? -1 : 1, o.flipV ? -1 : 1);
    ctx.globalAlpha = o.a == null ? 0.5 : o.a;
    if (o.blur) ctx.filter = `blur(${o.blur}px) saturate(${o.sat == null ? 0.8 : o.sat})`;
    else ctx.filter = `saturate(${o.sat == null ? 0.8 : o.sat})`;
    const src = o.tint ? tinted(s.im, Math.round(w), Math.round(h), o.tint) : s.im;
    ctx.drawImage(src, -w / 2, -h / 2, w, h);
    ctx.restore();
  }
  /** spread motifs with a minimum spacing, avoiding an optional center box */
  function scatter(ctx, sids, n, wMin, wMax, o = {}) {
    const pts = [];
    let tries = 0;
    while (pts.length < n && tries++ < 4000) {
      const x = r(o.x0 == null ? 60 : o.x0, o.x1 == null ? SZ - 60 : o.x1), y = r(o.y0 == null ? 60 : o.y0, o.y1 == null ? SZ - 60 : o.y1);
      if (o.avoid && x > o.avoid[0] && x < o.avoid[2] && y > o.avoid[1] && y < o.avoid[3]) continue;
      const w = r(wMin, wMax);
      if (pts.some((p) => Math.hypot(p.x - x, p.y - y) < (p.w + w) * (o.space || 0.6))) continue;
      pts.push({ x, y, w });
    }
    pts.forEach((p) => put(ctx, pick(sids), p.x, p.y, p.w, { ...o, rot: o.rot == null ? r(-35, 35) : o.rot + r(-8, 8), a: o.a == null ? r(0.3, 0.5) : o.a * r(0.85, 1.1), flip: rnd() < 0.5 }));
  }
  /** soft paper veil to mute everything a little */
  function veil(ctx, color, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = color; ctx.fillRect(0, 0, SZ, SZ); ctx.restore(); }

  // the page is 11x8.5, so roughly the top and bottom 11% of this square get cropped; keep the key art inside 230..1770 vertically
  const T = 250, B = 1750;
  const defs = [
    // ---------------- Botanical
    { id: 'spruce-forest', name: 'Spruce Forest Mist', cat: 'Botanical', base: 'white-paper', paint(c) {
      put(c, 'mountains', 1000, B - 330, 2300, { a: 0.18, sat: 0.6 });
      for (let row = 0; row < 3; row++) {
        const n = 9 - row * 2;
        for (let i = 0; i < n; i++) {
          const w = r(200, 260) * (1 + row * 0.35);
          const x = (i + r(0.1, 0.9)) * (SZ / n);
          put(c, 'spruce-tree', x, B + 40 - w * 0.55 + row * 70, w, { a: 0.2 + row * 0.16, sat: 0.7, blur: row === 0 ? 2.5 : 0 });
        }
      }
    } },
    { id: 'birch-grove', name: 'Birch Grove', cat: 'Botanical', base: 'white-paper', paint(c) {
      put(c, 'birch-trunks', 170, 1000, 700, { a: 0.5 });
      put(c, 'birch-trunks', 1880, 1000, 560, { a: 0.4, flip: true });
      put(c, 'birch-twig', 760, T + 110, 700, { a: 0.5, rot: 6 });
    } },
    { id: 'juniper-border', name: 'Juniper Corners', cat: 'Botanical', base: 'cream-paper', paint(c) {
      put(c, 'juniper-sprig-v', 380, T + 230, 1100, { a: 0.55, rot: 172, flip: true });
      put(c, 'juniper-sprig-v', 1620, B - 230, 1100, { a: 0.55, rot: -8 });
    } },
    { id: 'fern-shade', name: 'Fern Shade', cat: 'Botanical', base: 'sage-wash', paint(c) {
      put(c, 'fern', 230, T + 120, 820, { a: 0.42, rot: 140 });
      put(c, 'fern', 1780, B - 120, 820, { a: 0.42, rot: -40 });
      put(c, 'fern', 1700, T + 30, 520, { a: 0.28, rot: 200, flip: true });
      put(c, 'fern', 280, B - 40, 520, { a: 0.28, rot: 20, flip: true });
    } },
    { id: 'wildflower-border', name: 'Wildflower Border', cat: 'Botanical', base: 'cream-paper', paint(c) {
      const kinds = ['daisies', 'forget-me-not-v', 'fireweed-v', 'lavender', 'fern', 'daisies', 'forget-me-not-v'];
      for (let i = 0; i < 11; i++) {
        const x = (i + r(0.15, 0.85)) * (SZ / 11);
        const k = kinds[i % kinds.length];
        const w = k === 'fern' ? r(420, 480) : r(380, 470);
        put(c, k, x, B - w * (imgs[k].asp) * 0.45 + 60, w, { a: r(0.45, 0.6), rot: r(-8, 8), flip: rnd() < 0.5 });
      }
    } },
    { id: 'forget-me-not', name: 'Forget-me-not', cat: 'Botanical', base: 'sky-blue-wash', paint(c) {
      put(c, 'forget-me-not-v', 300, T + 250, 560, { a: 0.55, rot: 150 });
      put(c, 'forget-me-not-v', 1700, B - 250, 560, { a: 0.55, rot: -20 });
      scatter(c, ['forget-me-not-v'], 6, 130, 180, { a: 0.3, avoid: [350, 450, 1650, 1550], y0: T, y1: B, space: 1.4 });
    } },
    { id: 'fireweed-meadow', name: 'Fireweed Meadow', cat: 'Botanical', base: 'morning-blue', paint(c) {
      put(c, 'mountains', 1000, B - 420, 2200, { a: 0.22, sat: 0.6 });
      for (let i = 0; i < 9; i++) { const w = r(240, 330); put(c, 'fireweed-v', (i + r(0.1, 0.9)) * (SZ / 9), B - w * 0.5 + 40, w, { a: r(0.45, 0.6), flip: rnd() < 0.5 }); }
    } },
    { id: 'cattail-marsh', name: 'Cattail Marsh', cat: 'Botanical', base: 'sand-wash', paint(c) {
      put(c, 'cattails', 260, B - 480, 680, { a: 0.55 });
      put(c, 'cattails', 1740, B - 420, 600, { a: 0.5, flip: true });
      put(c, 'cattails', 600, B - 280, 360, { a: 0.32, flip: true });
      put(c, 'feather', 1650, T + 130, 380, { a: 0.3, rot: 30 });
    } },
    { id: 'bee-garden', name: 'Bee Garden', cat: 'Botanical', base: 'butter-wash', paint(c) {
      put(c, 'lavender', 230, B - 400, 640, { a: 0.5 });
      put(c, 'lavender', 1770, B - 400, 640, { a: 0.5, flip: true });
      put(c, 'forget-me-not-v', 560, B - 170, 480, { a: 0.42 });
      put(c, 'daisies', 1450, B - 220, 480, { a: 0.42, flip: true });
      put(c, 'honeybee-v', 1500, T + 150, 300, { a: 0.5, rot: 18 }); put(c, 'bfly-cabbage-white', 1150, T + 90, 240, { a: 0.42, rot: -14 });
      put(c, 'honeybee-v', 420, T + 170, 230, { a: 0.45, rot: -24 });
    } },
    { id: 'vine-and-laurel', name: 'Vine & Laurel', cat: 'Botanical', base: 'white-paper', paint(c) {
      put(c, 'vine-divider', 1000, T + 30, 1700, { a: 0.45 });
      put(c, 'vine-divider', 1000, B - 30, 1700, { a: 0.45, flipV: true });
    } },
    // ---------------- Seasonal
    { id: 'snowfall', name: 'Snowfall', cat: 'Seasonal', base: 'dove-gray-wash', paint(c) {
      scatter(c, ['snowflake-1', 'snowflake-2'], 34, 70, 210, { a: 0.32, space: 0.9 });
    } },
    { id: 'winter-spruce', name: 'Winter Spruce Corners', cat: 'Seasonal', base: 'white-paper', paint(c) {
      put(c, 'spruce-branch', 430, T + 230, 1150, { a: 0.55, rot: 165, flip: true });
      put(c, 'spruce-branch', 1570, B - 230, 1150, { a: 0.55, rot: -15 });
      put(c, 'spruce-cones', 900, T + 300, 500, { a: 0.45, rot: 8 });
      
      scatter(c, ['snowflake-1', 'snowflake-2'], 10, 60, 110, { a: 0.22, avoid: [300, 450, 1700, 1550], y0: T, y1: B, space: 1.2 });
    } },
    { id: 'poinsettia-corners', name: 'Poinsettia Corners', cat: 'Seasonal', base: 'cream-paper', paint(c) {
      put(c, 'spruce-branch', 420, T + 40, 700, { a: 0.4, rot: 170, flip: true });
      put(c, 'poinsettia', 240, T + 140, 560, { a: 0.6, rot: 12 });
      put(c, 'holly-v', 600, T + 130, 320, { a: 0.5, rot: -20 });
      put(c, 'spruce-branch', 1580, B - 40, 700, { a: 0.4, rot: -10 });
      put(c, 'poinsettia', 1760, B - 140, 560, { a: 0.6, rot: -20 });
      put(c, 'holly-v', 1400, B - 130, 320, { a: 0.5, rot: 160 });
    } },
    { id: 'holly-garland', name: 'Holly Garland', cat: 'Seasonal', base: 'white-paper', paint(c) {
      put(c, 'evergreen-corner', 470, T + 400, 900, { a: 0.55 });
      put(c, 'evergreen-corner', 1530, T + 400, 900, { a: 0.55, flip: true });
      put(c, 'evergreen-corner', 470, B - 400, 900, { a: 0.55, flipV: true });
      put(c, 'evergreen-corner', 1530, B - 400, 900, { a: 0.55, flip: true, flipV: true });
      put(c, 'holly-v', 1000, T + 100, 400, { a: 0.45 });
    } },
    { id: 'evergreen-night', name: 'Evergreen Night', cat: 'Seasonal', base: 'midnight-navy', paint(c) {
      for (let row = 0; row < 2; row++) {
        const n = 8 - row * 2;
        for (let i = 0; i < n; i++) { const w = r(220, 300) * (1 + row * 0.4); put(c, 'spruce-tree', (i + r(0.1, 0.9)) * (SZ / n), B + 40 - w * 0.55 + row * 60, w, { a: 0.35 + row * 0.2, a: 0.45 + row * 0.2, tint: row ? '#36564f' : '#4a6a66' }); }
      }
      scatter(c, ['snowflake-1', 'snowflake-2'], 26, 40, 120, { a: 0.28, tint: '#e8eef4', y0: T - 100, y1: B - 400, space: 1 });
    } },
    { id: 'birch-snow', name: 'Birch & Snow', cat: 'Seasonal', base: 'sky-blue-wash', paint(c) {
      put(c, 'birch-trunks', 200, 1000, 680, { a: 0.55 });
      scatter(c, ['snowflake-1', 'snowflake-2'], 16, 60, 150, { a: 0.3, x0: 420, space: 1.1 });
    } },
    { id: 'autumn-leaves', name: 'Autumn Leaves', cat: 'Seasonal', base: 'cream-paper', paint(c) {
      scatter(c, ['maple-leaf', 'oak-leaf', 'aspen-leaves', 'maple-leaf'], 16, 170, 300, { a: 0.42, avoid: [380, 480, 1620, 1520], space: 0.75 });
    } },
    { id: 'falling-aspen', name: 'Falling Aspen', cat: 'Seasonal', base: 'sand-wash', paint(c) {
      for (let i = 0; i < 12; i++) { const t = i / 11; put(c, 'aspen-leaves', 1880 - t * 1700 + r(-80, 80), T - 60 + t * 600 + r(-90, 90) + (i % 3) * 30, r(240, 340), { a: r(0.32, 0.48), rot: r(-40, 40), flip: rnd() < 0.5 }); }
      put(c, 'aspen-leaves', 1750, B - 80, 360, { a: 0.35, rot: 160 });
    } },
    { id: 'harvest-wheat', name: 'Harvest Wheat', cat: 'Seasonal', base: 'cream-paper', paint(c) {
      put(c, 'wheat', 300, B - 450, 620, { a: 0.5, rot: -10 });
      put(c, 'pumpkin', 660, B - 190, 480, { a: 0.5 });
      put(c, 'acorns', 1660, T + 190, 470, { a: 0.45, rot: 170 });
      put(c, 'maple-leaves', 1580, B - 200, 600, { a: 0.42, rot: -10 });
    } },
    { id: 'sunflower-corner', name: 'Sunflower Corner', cat: 'Seasonal', base: 'butter-wash', paint(c) {
      put(c, 'sunflower', 1660, B - 470, 760, { a: 0.5, rot: -8 });
      put(c, 'wheat', 1300, B - 380, 460, { a: 0.42, rot: 12 });
      put(c, 'honeybee-v', 420, T + 200, 260, { a: 0.45, rot: 14 });
    } },
    { id: 'clover-meadow', name: 'Clover Meadow', cat: 'Seasonal', base: 'mint-wash', paint(c) {
      scatter(c, ['clover', 'clover', 'clover', 'four-leaf-clover'], 18, 110, 200, { a: 0.35, avoid: [380, 460, 1620, 1540], space: 0.85 });
    } },
    { id: 'soft-hearts', name: 'Soft Hearts', cat: 'Seasonal', base: 'blush-wash', paint(c) {
      scatter(c, ['heart', 'hearts', 'heart'], 20, 80, 220, { a: 0.3, avoid: [420, 480, 1580, 1520], space: 0.9 });
    } },
    { id: 'spring-tulips', name: 'Spring Tulips', cat: 'Seasonal', base: 'peach-wash', paint(c) {
      for (let i = 0; i < 6; i++) { const w = r(420, 500); put(c, 'tulips', (i + r(0.15, 0.85)) * (SZ / 6), B - w * 0.5 + 50, w, { a: r(0.42, 0.55), flip: rnd() < 0.5 }); }
      put(c, 'bfly-arctic-blue', 1680, T + 150, 300, { a: 0.45, rot: 12 });
    } },
    { id: 'starry-summer', name: 'Stars & Stripes Soft', cat: 'Seasonal', base: 'white-paper', paint(c) {
      scatter(c, ['stars', 'gold-star'], 12, 120, 300, { a: 0.3, avoid: [420, 480, 1580, 1520], space: 0.9 });
    } },
    // ---------------- Vintage naturalist
    { id: 'moth-study', name: 'Moth Study', cat: 'Vintage', base: 'cream-paper', paint(c) {
      const ms = ['moth-emperor', 'moth-slate', 'moth-cream', 'moth-banded', 'moth-silk', 'moth-tiger'];
      [[300, T + 160], [1700, T + 170], [260, B - 170], [1740, B - 160], [1000, T + 60], [1000, B - 40]].forEach(([x, y], i) => put(c, ms[i], x, y, i > 3 ? 300 : 380, { a: 0.42, rot: r(-14, 14) }));
    } },
    { id: 'botanical-plate', name: 'Botanical Plate', cat: 'Vintage', base: 'cream-paper', paint(c) {
      put(c, 'juniper-plate', 230, 1000, 520, { a: 0.5 });
      put(c, 'cedar-frond', 1780, 1000, 480, { a: 0.45, flip: true });
    } },
    { id: 'butterfly-garden', name: 'Butterfly Garden', cat: 'Vintage', base: 'white-paper', paint(c) {
      ['bfly-swallowtail', 'bfly-cabbage-white', 'bfly-arctic-blue', 'bfly-fritillary', 'bfly-mourning-cloak'].forEach((id, i) => put(c, id, [320, 1680, 1500, 380, 1000][i], [T + 150, T + 200, B - 160, B - 200, T + 40][i], 260, { a: 0.4, rot: r(-20, 20) }));
      put(c, 'wild-rose', 1780, B - 300, 420, { a: 0.4 });
      put(c, 'chamomile', 200, B - 330, 400, { a: 0.4 });
    } },
    { id: 'wildflower-plate', name: 'Wildflower Plate', cat: 'Vintage', base: 'cream-paper', paint(c) {
      ['lupine', 'fireweed-v', 'wild-iris' in imgs ? 'wild-iris' : 'iris', 'chamomile', 'yarrow', 'poppy', 'forget-me-not-v', 'lupine', 'fireweed-v'].forEach((id, i) => { const w = r(330, 400); put(c, id, (i + r(0.2, 0.8)) * (SZ / 9), B - w * imgs[id].asp * 0.5 - 20, w, { a: r(0.42, 0.55), flip: rnd() < 0.5 }); });
    } },
    { id: 'woodland-floor', name: 'Woodland Floor', cat: 'Vintage', base: 'sand-wash', paint(c) {
      put(c, 'fly-agaric', 260, B - 260, 520, { a: 0.5 });
      put(c, 'boletes', 1740, B - 260, 520, { a: 0.5, flip: true });
      put(c, 'fern-v', 1760, T + 260, 500, { a: 0.35, rot: 150 });
      put(c, 'oak-acorns', 300, T + 140, 560, { a: 0.4, rot: 170 });
    } },
    { id: 'berry-wreath', name: 'Berry Corners', cat: 'Vintage', base: 'white-paper', paint(c) {
      put(c, 'lingonberry', 330, T + 200, 620, { a: 0.5, rot: 170, flip: true });
      put(c, 'blueberry', 1670, B - 220, 620, { a: 0.5, rot: -10 });
      put(c, 'rowan', 1700, T + 200, 420, { a: 0.42, rot: 30 });
      put(c, 'highbush-cranberry', 300, B - 220, 420, { a: 0.42, rot: -20 });
    } },
    // ---------------- Birds and field sketches (added with the sketchbook redraw; keep the page center clear)
    { id: 'chickadee-birch', name: 'Chickadees & Birch', cat: 'Vintage', base: 'white-paper', paint(c) {
      put(c, 'birch-twig', 1480, T + 110, 760, { a: 0.42, rot: 6 });
      put(c, 'bird-chickadee', 340, T + 220, 620, { a: 0.6 });
      put(c, 'birch-leaves', 430, B - 100, 720, { a: 0.4, rot: -4, flip: true });
      put(c, 'bird-boreal-chickadee', 1650, B - 230, 600, { a: 0.58 });
    } },
    { id: 'winter-birds', name: 'Winter Birds', cat: 'Seasonal', base: 'white-paper', paint(c) {
      put(c, 'snowy-bough', 1560, B - 150, 800, { a: 0.5, rot: -6 });
      put(c, 'bird-pine-grosbeak', 330, T + 210, 600, { a: 0.58 });
      put(c, 'bird-redpoll', 1680, T + 210, 540, { a: 0.55, flip: true });
      put(c, 'bird-waxwing', 320, B - 240, 560, { a: 0.55 });
      scatter(c, ['snowflake-1', 'snowflake-2'], 8, 50, 90, { a: 0.2, avoid: [300, 430, 1700, 1570], y0: T, y1: B, space: 1.3 });
    } },
    { id: 'field-sketchbook', name: 'Field Sketchbook', cat: 'Vintage', base: 'cream-paper', paint(c) {
      put(c, 'feather-study', 250, T + 230, 430, { a: 0.5, rot: -8 });
      put(c, 'seed-study', 1750, T + 230, 430, { a: 0.5, rot: 6 });
      put(c, 'egg-study', 400, B - 110, 620, { a: 0.5, rot: -3 });
      put(c, 'spruce-cone', 1780, B - 270, 380, { a: 0.5, rot: 5 });
      put(c, 'lichen-twig', 1000, T + 70, 560, { a: 0.4 });
    } },
    { id: 'nest-and-blossom', name: 'Nest & Blossom', cat: 'Seasonal', base: 'cream-paper', paint(c) {
      put(c, 'apple-blossom', 400, T + 190, 760, { a: 0.52, rot: 172, flip: true });
      put(c, 'cherry-blossom', 1600, T + 150, 720, { a: 0.45 });
      put(c, 'nest-eggs', 1650, B - 190, 600, { a: 0.58 });
      put(c, 'bird-robin', 300, B - 250, 480, { a: 0.52 });
    } },
    { id: 'woodland-friends', name: 'Woodland Friends', cat: 'Vintage', base: 'white-paper', paint(c) {
      put(c, 'spruce-branch', 420, T + 200, 900, { a: 0.42, rot: 168, flip: true });
      put(c, 'red-squirrel', 270, B - 270, 470, { a: 0.55 });
      put(c, 'snowshoe-hare', 1700, B - 210, 520, { a: 0.55, flip: true });
      put(c, 'bird-boreal-owl', 1740, T + 250, 400, { a: 0.5 });
      put(c, 'fiddleheads', 720, B - 190, 300, { a: 0.36 });
    } },
  ];

  const out = [];
  const cv = document.createElement('canvas');
  cv.width = cv.height = SZ;
  const ctx = cv.getContext('2d');
  const th = document.createElement('canvas');
  th.width = th.height = 300;
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i];
    seedState = 1000 + i * 77;
    ctx.globalAlpha = 1; ctx.filter = 'none';
    ctx.drawImage(await baseImg(d.base), 0, 0, SZ, SZ);
    if (d.base !== 'midnight-navy') veil(ctx, '#fbf8f2', 0.25);
    d.paint(ctx);
    const fname = `${String(startIndex + i).padStart(2, '0')}-${d.id}.jpg`;
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.88));
    await window.api.writePath(`${outDir}/${fname}`, new Uint8Array(await blob.arrayBuffer()));
    const tx = th.getContext('2d');
    tx.imageSmoothingQuality = 'high';
    tx.drawImage(cv, 0, 0, 300, 300);
    const tb = await new Promise((res) => th.toBlob(res, 'image/jpeg', 0.85));
    await window.api.writePath(`${outDir}/thumbs/${fname}`, new Uint8Array(await tb.arrayBuffer()));
    const sw = ctx.getImageData(1000, 1000, 1, 1).data;
    out.push({ id: d.id, name: d.name, category: d.cat, file: fname, thumb: `thumbs/${fname}`, swatch: '#' + [sw[0], sw[1], sw[2]].map((v) => v.toString(16).padStart(2, '0')).join('') });
  }
  return out;
};
