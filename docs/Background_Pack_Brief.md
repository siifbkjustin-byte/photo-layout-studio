# Background Pack Brief: Photo Layout Studio

This summary is for whoever makes new backgrounds for **Photo Layout Studio**, an offline calendar and collage layout app. Backgrounds come in through **Backgrounds › Import backgrounds…** and appear in the background picker under their category.

## 1. How the app uses a background

- **Fit:** a background fills the whole page. If its shape doesn't match the page, it's scaled to cover and the overflow is cropped evenly from the sides or the top and bottom.
- **Pages:** the default project is a wall calendar of 11 x 8.5 in landscape pages. Each month has a **photo page** (the top of the hanging calendar) and a **date page** (the bottom).
- **Flip:** users can flip any background upside down or mirror it. A common setup is the same background on both halves, flipped on the date page, so the two halves mirror where they meet.
- **What shows through:**
  - Photo pages: mostly the borders, the gutters between photos, and open space in airy layouts.
  - Date pages: a margin of about 0.38 in around the grid, a header band across the top behind the month and year, and a light tint through the day cells, which are semi-transparent.
  - Covers: usually only a thin border.
- **Other page sizes** exist (8.5 x 11 portrait, 12 x 12, 8 x 8, 10 x 8, 8 x 10). A landscape background placed on them is cropped, so edge art near the ends of the long side may be lost.
- **One-off images:** a single image of the user's own can also go on one page with "Use my own image…" without importing. Import is for building the picker.

## 2. File specs

| Item | Spec |
|---|---|
| Format | JPG (quality 90+) is preferred; PNG, WebP or SVG are also accepted. Transparency is filled with white. |
| Size | **3300 x 2550 px** (11 x 8.5 in at 300 dpi). Larger is fine at the same shape; the app stores up to 3600 px on the long side. |
| Color | sRGB. |
| Trim | Print services may cut about 0.125 in (38 px) off every edge. Keep anything important at least **0.25 in (75 px)** in. |
| Content | No text, dates, numbers, calendar grids, logos, watermarks or signatures. |
| Square or portrait versions | Optional. Deliver them as separate items, sized 3600 x 3600 or 2550 x 3300, with a tag like `square` or `portrait`. |

## 3. Where art can go (11 x 8.5 page)

- **Edges and corners** show the most. A band roughly 0.25 to 0.75 in from each edge (75 to 225 px) is where borders, corner sprays and painted edges read best.
- **Center:** keep it light, quiet and low contrast, since photos and calendar cells sit there.
- **Date-page header:** the top 13% (about 1.1 in or 330 px) sits behind the month title, which prints in dark text by default. Keep the middle of that band light and plain.
- **Bottom-heavy designs** (a misty horizon, a meadow band, berries along the bottom) work best: on a flipped date page they become a top band, and the halves mirror at the fold.
- **Dark backgrounds** (night, deep green, plum) are welcome. Tag them `dark` so users know to switch the calendar text to a light color (Page panel › calendar colors).

## 4. Background styles

Each style has a few rules for doing it well:

1. **Washes:** soft watercolor color fields, mottled with blooms and gentle granulation, very light overall. No hard edges.
2. **Soft gradients:** two or three related colors blending top to bottom or corner to corner. Add a faint paper grain so print doesn't show banding.
3. **Corner washes:** color pooled in two or four corners and fading to cream or white in the middle.
4. **Frames and borders:** a painted band, deckled edge, ruled double line, or botanical border around the page, with an open center.
5. **Landscapes:** layered, misty silhouettes (mountains, spruce ridges, tundra, river bluffs) along the bottom third, with a pale sky above.
6. **Paper and texture:** watercolor paper, linen, laid paper, a soft kraft, aged ledger stock with no printing, and handmade paper with flecks.
7. **Botanical and seasonal:** motifs (spruce, birch, berries, wildflowers, leaves, snow crystals) at about 40 to 60% strength around the edges and corners, never in the center.
8. **Vintage naturalist:** a field-journal page with specimens (feathers, moths, pressed leaves, seeds) arranged around the edges.
9. **Patterns:** quiet repeats such as tiny florals, ticking stripes, faint dots, small leaves or snow-crystal scatter, all low contrast so photos still stand out.
10. **Deep tones:** night sky, evergreen, cranberry, plum, charcoal, with subtle texture, tagged `dark`.

**Overall look:** hand-painted and muted, matching the app's sketchbook stickers.
- Colors: sage, slate blue, ochre, rust, dusty rose, umber, warm gray and cream.
- Avoid: bright or neon color, glossy digital gradients, photographic scenes (unless a pack is meant to be photographic), busy centers, and anything that copies a specific artist, published print or brand.

## 5. Packaging and metadata

Deliver a zip:

```
winter-months-backgrounds.zip
├── pack.json
└── backgrounds/
    ├── january-snow-crystals.jpg
    └── ...
```

```json
{
  "format": "photo-layout-studio-pack",
  "version": 1,
  "id": "winter-months",
  "name": "Winter Months",
  "credit": "Optional artist name",
  "items": [
    {
      "id": "january-snow-crystals",
      "file": "backgrounds/january-snow-crystals.jpg",
      "type": "background",
      "name": "January snow crystals",
      "category": "Seasonal",
      "tags": ["january", "winter", "snow", "bottom-heavy", "light"]
    }
  ]
}
```

- `type` must be `"background"`. Each `id` is unique within the pack and lowercase-hyphenated. Re-importing a pack with the same pack `id` updates its items instead of duplicating them.
- **Categories already in the picker:** Pastel Washes, Soft Gradients, Blends, Corner Washes, Frames, Landscapes, Bands & Splashes, Deep & Holiday, Paper, Botanical, Seasonal, Vintage.
  - Reuse one where it fits; a new name (for example **Patterns**, **Months**, **Textures**) makes a new section.
- **Useful tags:**
  - month names and seasons, and holidays
  - main colors
  - `light` or `dark`
  - `bottom-heavy`, `top-heavy`, `corners` or `border`
  - for matched sets: `pair-top` and `pair-bottom` plus a shared set tag like `set-january`
- **No `pack.json`?** Files in `backgrounds/<Category>/` import with the folder name as the category and the file name as the display name.

## 6. Already in the app (don't duplicate)

About 86 backgrounds:
- **Washes and gradients:** pastel washes (10), soft gradients (9), two-color blends (5).
- **Edges and frames:** corner washes (5), painted frames (4), ribbon bands and splashes (5).
- **Landscapes (5):** teal mountains, purple hills, Alaska Range, spruce ridge, desert dusk.
- **Deep solids (5):** navy, evergreen, cranberry, charcoal, plum.
- **Paper (3):** cream, white, kraft.
- **Botanical borders (10):** spruce mist, birch grove, juniper, fern, wildflowers, forget-me-not, fireweed, cattails, bee garden, vine and laurel.
- **Seasonal edge designs (16):** snowfall, spruce corners, poinsettia, holly, evergreen night, birch and snow, autumn leaves, aspen, harvest wheat, sunflower, clover, hearts, tulips, soft stars, winter birds, nest and blossom.
- **Vintage naturalist pages (9):** moths, botanical plate, butterflies, wildflower plate, woodland floor, berries, chickadees and birch, field sketchbook, woodland friends.

## 7. What to make next (priority order)

1. **A month set:** one background per month, each with a matching top and bottom (24 files).
   - Winter and spring: snow crystals, hearts and birch, pussy willow, crocus and snowmelt, apple blossom.
   - Summer: wildflowers, fireweed, berries.
   - Fall and early winter: birch gold, harvest, frosty spruce, evergreens and berries.
2. **Paper and textures:** watercolor paper, linen, laid paper, handmade fleck paper, aged ledger with no print, soft kraft, gray board.
3. **Patterns:** tiny florals, ticking stripe, small leaves, snow-crystal scatter, faint dots, gingham, each in two or three muted colorways.
4. **Alaska landscapes:** Denali at dawn, tundra in fall color, a river with spruce bluffs, northern-lights night (dark), a midnight-sun sky, a frosty birch forest. All bottom-weighted, with an open sky.
5. **Celebrations:** birthday confetti corners, wedding greenery border, baby pastels with tiny stars, graduation laurels, holiday garland, with no text.
6. **Frames:** deckled-paper frame, double-rule frame, botanical wreath frame, washi-tape corners, vintage photo-corner frame.

## 8. Checklist before zipping

- 3300 x 2550 px (or larger at the same shape), sRGB, JPG quality 90+.
- Nothing important within 75 px of an edge, and the center is light and quiet.
- Check that the design still looks right flipped upside down.
- No text, numbers, logos or watermarks.
- Every file is listed in `pack.json` with a name, category and tags, every listed path exists, and file names are lowercase and hyphenated.
