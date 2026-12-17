"""Generate procedural watercolor background images for Photo Layout Studio.

Writes JPGs plus a manifest.json into src/assets/backgrounds.
Run: python3 tools/gen_backgrounds.py
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

SIZE = int(os.environ.get("BG_SIZE", "2400"))
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "backgrounds")
os.makedirs(OUT, exist_ok=True)


def hexrgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], dtype=np.float32)


def fbm(rng, size, base=6, octaves=6, persistence=0.55):
    """Fractal value noise in 0..1."""
    total = np.zeros((size, size), np.float32)
    amp, norm = 1.0, 0.0
    cells = base
    for _ in range(octaves):
        small = rng.random((cells + 1, cells + 1)).astype(np.float32)
        layer = ndimage.zoom(small, size / cells, order=3)[:size, :size]
        total += amp * layer
        norm += amp
        amp *= persistence
        cells *= 2
        if cells > size // 2:
            break
    total /= norm
    total -= total.min()
    total /= max(total.max(), 1e-6)
    return total


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)


def paper(rng, tint="#fbf8f2"):
    base = hexrgb(tint)
    grain = ndimage.gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), 1.1)
    grain /= np.abs(grain).max()
    mottle = fbm(rng, SIZE, base=10, octaves=5) - 0.5
    fibers = ndimage.gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), (0.6, 7))
    fibers /= np.abs(fibers).max()
    shade = 1.0 + 0.018 * grain + 0.025 * mottle + 0.01 * fibers
    img = base[None, None, :] * shade[..., None]
    return img, grain


def apply_wash(img, rng, grain, mask, color, strength=0.75, edge=0.55, granulate=0.35, mottle_amt=0.35):
    """Multiply a watercolor wash into img. mask is 0..1 coverage."""
    c = hexrgb(color)
    mot = fbm(rng, SIZE, base=int(rng.integers(4, 9)), octaves=6)
    dens = mask * (1 - mottle_amt + mottle_amt * mot)
    # pooled pigment along edges of the wash
    blurred = ndimage.gaussian_filter(mask, SIZE / 300)
    rim = np.clip(mask - blurred, 0, 1) * 2.2
    dens = dens + edge * rim
    # pigment granulation settles in paper texture
    gran = ndimage.gaussian_filter(rng.standard_normal((SIZE, SIZE)).astype(np.float32), 1.6)
    gran /= np.abs(gran).max()
    dens = dens * (1 + granulate * 0.35 * gran + granulate * 0.25 * grain)
    dens = np.clip(dens * strength, 0, 1)
    layer = 1 - dens[..., None] * (1 - c[None, None, :])
    return img * layer


def noisy_mask(rng, field, threshold, softness=0.03, warp=0.12, base=4):
    n = fbm(rng, SIZE, base=base, octaves=7)
    return smoothstep(threshold - softness, threshold + softness, field + warp * (n - 0.5))


def coords():
    y, x = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32) / SIZE
    return x, y


def bloom(rng, img, grain, color, count=6, rmin=0.05, rmax=0.16, strength=0.55):
    x, y = coords()
    total = np.zeros((SIZE, SIZE), np.float32)
    for _ in range(count):
        cx, cy = rng.random(), rng.random()
        r = rng.uniform(rmin, rmax)
        d = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r
        total = np.maximum(total, 1 - d)
    m = noisy_mask(rng, total, 0.0, softness=0.06, warp=0.5, base=6)
    return apply_wash(img, rng, grain, m, color, strength=strength, edge=0.8)


def splatter(rng, img, color, count=160, strength=0.6):
    x, y = coords()
    acc = np.zeros((SIZE, SIZE), np.float32)
    for _ in range(count):
        cx, cy = rng.random(), rng.random()
        r = rng.uniform(0.0015, 0.009) * (3 if rng.random() < 0.06 else 1)
        x0, x1 = int(max(0, (cx - r * 1.5) * SIZE)), int(min(SIZE, (cx + r * 1.5) * SIZE) + 1)
        y0, y1 = int(max(0, (cy - r * 1.5) * SIZE)), int(min(SIZE, (cy + r * 1.5) * SIZE) + 1)
        if x1 <= x0 or y1 <= y0:
            continue
        d = np.sqrt((x[y0:y1, x0:x1] - cx) ** 2 + (y[y0:y1, x0:x1] - cy) ** 2)
        acc[y0:y1, x0:x1] = np.maximum(acc[y0:y1, x0:x1], smoothstep(r, r * 0.75, d))
    c = hexrgb(color)
    return img * (1 - (acc * strength)[..., None] * (1 - c[None, None, :]))


# ---------------------------------------------------------------- styles

def style_full(rng, colors, opts):
    img, grain = paper(rng)
    mask = np.ones((SIZE, SIZE), np.float32)
    img = apply_wash(img, rng, grain, mask, colors[0], strength=opts.get("strength", 0.9), edge=0, mottle_amt=0.3)
    if len(colors) > 1:
        img = bloom(rng, img, grain, colors[1], count=opts.get("blooms", 3), strength=0.2)
    return img


def style_gradient(rng, colors, opts):
    img, grain = paper(rng)
    x, y = coords()
    direction = opts.get("dir", "top")
    field = {"top": 1 - y, "bottom": y, "left": 1 - x, "right": x}[direction]
    m = noisy_mask(rng, field, opts.get("t", 0.45), softness=0.25, warp=0.25)
    img = apply_wash(img, rng, grain, m, colors[0], strength=0.85, edge=0.25)
    if len(colors) > 1:
        m2 = noisy_mask(rng, field, opts.get("t", 0.45) + 0.3, softness=0.12, warp=0.3)
        img = apply_wash(img, rng, grain, m2, colors[1], strength=0.55, edge=0.5)
    return img


def style_blend(rng, colors, opts):
    img, grain = paper(rng)
    x, y = coords()
    diag = (x + y) / 2
    m1 = noisy_mask(rng, 1 - diag, 0.38, softness=0.18, warp=0.35)
    m2 = noisy_mask(rng, diag, 0.38, softness=0.18, warp=0.35)
    img = apply_wash(img, rng, grain, m1, colors[0], strength=0.85, edge=0.45)
    img = apply_wash(img, rng, grain, m2, colors[1], strength=0.85, edge=0.45)
    return img


def style_corners(rng, colors, opts):
    img, grain = paper(rng)
    x, y = coords()
    corners = opts.get("corners", [(0, 0), (1, 1)])
    for i, (cx, cy) in enumerate(corners):
        d = 1 - np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / 0.75
        m = noisy_mask(rng, d, 0.25, softness=0.12, warp=0.45, base=5)
        img = apply_wash(img, rng, grain, m, colors[i % len(colors)], strength=0.9, edge=0.6)
    return img


def style_frame(rng, colors, opts):
    img, grain = paper(rng)
    x, y = coords()
    edge_d = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
    m = noisy_mask(rng, 1 - edge_d * 4.2, 0.45, softness=0.16, warp=0.95, base=5)
    img = apply_wash(img, rng, grain, m, colors[0], strength=0.85, edge=0.65)
    if len(colors) > 1:
        m2 = noisy_mask(rng, 1 - edge_d * 7, 0.55, softness=0.08, warp=0.7, base=7)
        img = apply_wash(img, rng, grain, m2, colors[1], strength=0.6, edge=0.7)
    return img


def style_landscape(rng, colors, opts):
    img, grain = paper(rng, opts.get("paper", "#fbf8f2"))
    x, y = coords()
    layers = len(colors)
    for i, col in enumerate(colors):
        base = 0.42 + i * (0.42 / layers)
        ridge_noise = fbm(rng, SIZE, base=3 + i, octaves=6)[SIZE // 2]  # 1-D profile
        ridge = base + 0.16 * (ridge_noise - 0.5) * (1.4 - i * 0.2)
        field = y - ridge[None, :]
        m = noisy_mask(rng, field, 0.0, softness=0.008, warp=0.03, base=8)
        # fade towards bottom of each layer like a wet wash
        fade = 1 - 0.55 * smoothstep(0, 0.35, field)
        img = apply_wash(img, rng, grain, m * fade, col, strength=0.9, edge=0.9, mottle_amt=0.45)
    if opts.get("sky"):
        m = noisy_mask(rng, 1 - y, 0.75, softness=0.2, warp=0.3)
        img = apply_wash(img, rng, grain, m, opts["sky"], strength=0.45, edge=0.2)
    return img


def style_band(rng, colors, opts):
    img, grain = paper(rng)
    x, y = coords()
    center = opts.get("center", 0.5)
    field = 1 - np.abs(y - center) * 4
    m = noisy_mask(rng, field, 0.2, softness=0.15, warp=0.5)
    img = apply_wash(img, rng, grain, m, colors[0], strength=0.85, edge=0.55)
    if len(colors) > 1:
        img = bloom(rng, img, grain, colors[1], count=4, strength=0.45)
    return img


def style_splash(rng, colors, opts):
    img, grain = paper(rng)
    for i, col in enumerate(colors):
        img = bloom(rng, img, grain, col, count=opts.get("count", 3), rmin=0.07, rmax=0.18, strength=0.6)
    img = splatter(rng, img, colors[0], count=opts.get("dots", 90))
    if len(colors) > 1:
        img = splatter(rng, img, colors[1], count=opts.get("dots", 140) // 2)
    return img


def style_paper(rng, colors, opts):
    img, grain = paper(rng, colors[0])
    return img


STYLES = {
    "full": style_full, "gradient": style_gradient, "blend": style_blend, "corners": style_corners,
    "frame": style_frame, "landscape": style_landscape, "band": style_band, "splash": style_splash,
    "paper": style_paper,
}

CATALOG = [
    # Pastel washes (like the textured solids on the 2025 calendar)
    ("Pastel Washes", "Sky Blue Wash", "full", ["#cfe4f4", "#b9d6ee"], {}),
    ("Pastel Washes", "Lavender Wash", "full", ["#ddd2ef", "#cbbde6"], {}),
    ("Pastel Washes", "Mint Wash", "full", ["#bfe5d8", "#a6d8c7"], {}),
    ("Pastel Washes", "Peach Wash", "full", ["#f7c3ab", "#f2ae92"], {}),
    ("Pastel Washes", "Blush Wash", "full", ["#f5cad0", "#eeb3bd"], {}),
    ("Pastel Washes", "Butter Wash", "full", ["#fde2a2", "#f8d27f"], {}),
    ("Pastel Washes", "Periwinkle Wash", "full", ["#8f99da", "#7d87cf"], {"strength": 0.95}),
    ("Pastel Washes", "Sage Wash", "full", ["#c9dcb8", "#b5cfa0"], {}),
    ("Pastel Washes", "Sand Wash", "full", ["#ead8ba", "#dfc6a0"], {}),
    ("Pastel Washes", "Dove Gray Wash", "full", ["#cfd2d6", "#bbbfc5"], {}),
    # Soft gradients (like the 2024 bottom washes)
    ("Soft Gradients", "Morning Blue", "gradient", ["#b8d4ec", "#9cc2e4"], {"dir": "bottom"}),
    ("Soft Gradients", "Rose Rising", "gradient", ["#f2b8c2", "#e99aa9"], {"dir": "bottom"}),
    ("Soft Gradients", "Meadow", "gradient", ["#bcd8a6", "#9cc584"], {"dir": "bottom"}),
    ("Soft Gradients", "Sunrise Gold", "gradient", ["#fbd98e", "#f6c160"], {"dir": "bottom"}),
    ("Soft Gradients", "Pumpkin Glow", "gradient", ["#f8c08c", "#f09c58"], {"dir": "bottom"}),
    ("Soft Gradients", "Storm Gray", "gradient", ["#c4c7cc", "#a3a8b0"], {"dir": "bottom"}),
    ("Soft Gradients", "Autumn Tan", "gradient", ["#dcc0a0", "#c49c74"], {"dir": "bottom"}),
    ("Soft Gradients", "Spring Top", "gradient", ["#cfe8c0", "#f6d9e4"], {"dir": "top"}),
    ("Soft Gradients", "Ocean Side", "gradient", ["#a9d4dc", "#83bfcb"], {"dir": "left"}),
    # Two-tone blends
    ("Blends", "Cotton Candy", "blend", ["#f4c3d2", "#bcd7f1"], {}),
    ("Blends", "Lilac & Mint", "blend", ["#d6c6ee", "#bfe6d6"], {}),
    ("Blends", "Peach & Butter", "blend", ["#f7bfa6", "#fde3a4"], {}),
    ("Blends", "Sea & Sky", "blend", ["#9fd0c8", "#c4daf3"], {}),
    ("Blends", "Sunset", "blend", ["#f6b38f", "#c9b3e6"], {}),
    # Corner washes, paper shows through
    ("Corner Washes", "Blue Corners", "corners", ["#a9cbe8", "#c9def0"], {}),
    ("Corner Washes", "Blush Corners", "corners", ["#efb0bd", "#f6d0bd"], {}),
    ("Corner Washes", "Green Corners", "corners", ["#a7cf9c", "#d3e6b5"], {"corners": [(0, 1), (1, 0)]}),
    ("Corner Washes", "Gold & Teal", "corners", ["#f3cc77", "#8fc6c3"], {"corners": [(0, 0), (1, 1)]}),
    ("Corner Washes", "Four Pastels", "corners", ["#f3bdc8", "#bcd6ef", "#c9e4bd", "#fbe0a4"],
     {"corners": [(0, 0), (1, 0), (1, 1), (0, 1)]}),
    # Frames / borders
    ("Frames", "Lavender Frame", "frame", ["#cdbbe8", "#b49cdd"], {}),
    ("Frames", "Seafoam Frame", "frame", ["#a6d8cb", "#7fc2b2"], {}),
    ("Frames", "Coral Frame", "frame", ["#f4ad9a", "#ec8f78"], {}),
    ("Frames", "Evergreen Frame", "frame", ["#6f9c7f", "#3d6e52"], {}),
    # Landscapes (like the teal mountain favorites)
    ("Landscapes", "Teal Mountains", "landscape", ["#b5d7d6", "#6fa9ad", "#2f6f78"], {"sky": "#dbeaf0"}),
    ("Landscapes", "Purple Hills", "landscape", ["#d9cde9", "#b19ad1", "#7d62a9"], {}),
    ("Landscapes", "Alaska Range", "landscape", ["#d6e2ec", "#9fb6cb", "#5e7c97", "#36506b"], {"sky": "#e9f1f6"}),
    ("Landscapes", "Spruce Ridge", "landscape", ["#cfe0c9", "#8db48d", "#4c7a5a"], {}),
    ("Landscapes", "Desert Dusk", "landscape", ["#f6d5b5", "#e8a98a", "#b3685e"], {"sky": "#f8e7d4"}),
    # Bands and splashes
    ("Bands & Splashes", "Blue Ribbon", "band", ["#b4d1ec", "#9bbfe3"], {"center": 0.5}),
    ("Bands & Splashes", "Pink Ribbon", "band", ["#f1bac6", "#e89cae"], {"center": 0.55}),
    ("Bands & Splashes", "Rainbow Splash", "splash", ["#f3b3c0", "#b6d3ef", "#fbe09c", "#bfe3c5"], {"count": 3}),
    ("Bands & Splashes", "Indigo Splash", "splash", ["#8c9bd6", "#c8b8e8"], {"count": 4}),
    ("Bands & Splashes", "Citrus Splash", "splash", ["#f9c77f", "#f39f7f"], {"count": 4}),
    # Deep / holiday tones (like the navy November and green December pages)
    ("Deep & Holiday", "Midnight Navy", "full", ["#1f2f5c", "#2c3f73"], {"strength": 1.0}),
    ("Deep & Holiday", "Evergreen", "full", ["#1d4a32", "#285c40"], {"strength": 1.0}),
    ("Deep & Holiday", "Cranberry", "full", ["#6e1f2f", "#82283a"], {"strength": 1.0}),
    ("Deep & Holiday", "Charcoal", "full", ["#33363b", "#43474e"], {"strength": 1.0}),
    ("Deep & Holiday", "Plum", "full", ["#4a2a55", "#5c3668"], {"strength": 1.0}),
    # Plain papers
    ("Paper", "Cream Paper", "paper", ["#f8f2e6"], {}),
    ("Paper", "White Paper", "paper", ["#fdfdfb"], {}),
    ("Paper", "Kraft Paper", "paper", ["#d9c3a0"], {}),
]


def main():
    only = sys.argv[1:] if len(sys.argv) > 1 else None
    manifest = []
    for i, (cat, name, style, colors, opts) in enumerate(CATALOG):
        slug = name.lower().replace(" & ", "-").replace(" ", "-")
        fname = f"{i:02d}-{slug}.jpg"
        manifest.append({"id": slug, "name": name, "category": cat, "file": fname,
                         "thumb": f"thumbs/{fname}", "swatch": colors[0]})
        if only and slug not in only:
            continue
        rng = np.random.default_rng(1000 + i * 17)
        img = STYLES[style](rng, colors, opts)
        arr = (np.clip(img, 0, 1) * 255).astype(np.uint8)
        im = Image.fromarray(arr, "RGB")
        im.save(os.path.join(OUT, fname), quality=88, optimize=True)
        os.makedirs(os.path.join(OUT, "thumbs"), exist_ok=True)
        im.resize((300, 300), Image.LANCZOS).save(os.path.join(OUT, "thumbs", fname), quality=85)
        print("wrote", fname, flush=True)
    with open(os.path.join(OUT, "manifest.json"), "w") as fh:
        json.dump(manifest, fh, indent=1)


if __name__ == "__main__":
    main()
