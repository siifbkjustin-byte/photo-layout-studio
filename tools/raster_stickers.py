# Runs with a Playwright `page` attached to the app window (it is exec'd by a small test harness, not run on its own).
# Set PLS_ROOT to the repo folder if the working folder isn't the repo root.
# Set ONLY=id1,id2 to repaint a subset.
# Paints build/stickers-svg/*.svg to WebP (1400 px long side) plus 220 px thumbs in src/assets/stickers.
import json, os, sys
ROOT = os.environ.get('PLS_ROOT', os.getcwd())
SRC = os.path.join(ROOT, 'build', 'stickers-svg')
DST = os.path.join(ROOT, 'src', 'assets', 'stickers')
os.makedirs(DST + '/thumbs', exist_ok=True)
only = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None
man = json.load(open(SRC + '/manifest.json'))
page.wait_for_timeout(800)
page.evaluate("""() => { window.__paint = async (svgText, w, h, out, thumb) => {
  const L = 1400, k = L / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k);
  const txt = svgText.replace(/width="[0-9.]+" height="[0-9.]+"/, `width="${W}" height="${H}"`);
  const url = URL.createObjectURL(new Blob([txt], { type: 'image/svg+xml' }));
  const im = new Image(); im.src = url; await im.decode();
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H);
  URL.revokeObjectURL(url);
  const b = await new Promise(r => c.toBlob(r, 'image/webp', 0.9));
  await window.api.writePath(out, new Uint8Array(await b.arrayBuffer()));
  // thumb: step down for smooth edges
  let cur = c;
  while (Math.max(cur.width, cur.height) > 440) { const n = document.createElement('canvas'); n.width = Math.round(cur.width / 2); n.height = Math.round(cur.height / 2); const nx = n.getContext('2d'); nx.imageSmoothingQuality = 'high'; nx.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
  const t = document.createElement('canvas'); const tk = 220 / Math.max(W, H); t.width = Math.round(W * tk); t.height = Math.round(H * tk);
  const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(cur, 0, 0, t.width, t.height);
  const tb = await new Promise(r => t.toBlob(r, 'image/webp', 0.9));
  await window.api.writePath(thumb, new Uint8Array(await tb.arrayBuffer()));
  return [W, H];
}; }""")
n = 0
for m in man:
    if only and m['id'] not in only: continue
    svg = open(f"{SRC}/{m['id']}.svg").read()
    page.evaluate("async ([s, w, h, o, t]) => await window.__paint(s, w, h, o, t)", [svg, m['w'], m['h'], f"{DST}/{m['file']}", f"{DST}/{m['thumb']}"])
    n += 1
print('painted', n)
