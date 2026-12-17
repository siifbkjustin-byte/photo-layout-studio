# Art Pack Brief: Photo Layout Studio

This brief is for an artist or another session making new stickers and backgrounds for **Photo Layout Studio**, an offline Windows app for building calendar and photo collage pages. Whatever you make gets loaded with the app's **Import art** button. Follow the file and metadata rules below so everything lands in the right category with the right name.

## 1. What to hand back

Deliver **one zip file per pack** with this layout:

```
boreal-birds-pack.zip
├── pack.json
├── stickers/
│   ├── black-capped-chickadee.png
│   └── ...
└── backgrounds/
    ├── birch-and-snow.jpg
    └── ...
```

- `pack.json` holds the name, category and tags for each file (section 4).
- If there's no `pack.json`, the app falls back on folders. Files under `stickers/` or `backgrounds/` are typed by that folder, a subfolder name becomes the category (for example `stickers/Birds/redpoll.png`), and the display name comes from the file name. A `pack.json` is still preferred.
- Use lowercase, hyphenated, unique file names (`snow-bunting-on-twig.png`), with no spaces or special characters.

## 2. Sticker specs

- **Format:** PNG with a transparent background, which is preferred. WebP with transparency and SVG also work.
  - JPG is a last resort, and only for art drawn on plain white paper. The app can strip the white on import, but edges come out cleaner from a real transparent PNG.
- **Size:** 2000 to 3000 px on the long side (1500 px minimum), sRGB color. Stickers print at 300 dpi and are usually placed 1.5 to 5 inches wide.
- **Cutout:**
  - Leave a small transparent margin (2 to 4% of the image) so nothing touches the edge.
  - No background color, no white box, no baked drop shadow, and no frame unless the frame is the subject.
- **No text** of any kind: no labels, captions, signatures, watermarks or handwriting. People add their own text in the app.
- **Self-contained:** one sticker is one subject or one tidy grouping, such as a sprig with berries or a bird on a twig. Avoid wide scenes with loose bits floating around.
- **Stamp friendly:** the app has a "Stamp" option that recolors a sticker in one ink color using its light and dark values. Art with a clear range of tones looks good stamped; flat single-tone art does not.

## 3. Background specs

- **Format:** JPG (quality 90 or better) or PNG, sRGB.
- **Size:** 3300 x 2550 px, which is 11 x 8.5 in landscape at 300 dpi and the app's default page.
  - Other page sizes crop to fill, so keep important art at least 0.5 in (150 px) from every edge, and treat the outer 0.25 in as trim.
- **Purpose:** these sit behind photos and calendar grids, so keep the middle of the page quiet.
  - Put the interest at the edges and corners: borders, corner sprays, a band along the bottom, a soft wash.
  - Keep the overall contrast low, with light values in the center.
- **Upside-down use:** the app can flip a background vertically for the bottom half of a calendar spread, so a design weighted toward one edge is useful.
- **Pairs are welcome**, for example a "top" version and a matching "bottom" version for each month.
- **No text, dates or calendar grids** in the art. The app draws those.

## 4. pack.json format

```json
{
  "format": "photo-layout-studio-pack",
  "version": 1,
  "id": "boreal-birds",
  "name": "Boreal Birds",
  "credit": "Optional artist or source name",
  "items": [
    {
      "id": "black-capped-chickadee",
      "file": "stickers/black-capped-chickadee.png",
      "type": "sticker",
      "name": "Black-capped chickadee",
      "category": "Birds",
      "tags": ["winter", "chickadee", "songbird", "perched"],
      "width": 2.5
    },
    {
      "id": "birch-and-snow",
      "file": "backgrounds/birch-and-snow.jpg",
      "type": "background",
      "name": "Birch and snow",
      "category": "Seasonal",
      "tags": ["winter", "birch", "january"]
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `format`, `version` | yes | Always `"photo-layout-studio-pack"` and `1`. |
| `id` (pack) | yes | Short unique slug for the pack. Re-importing a pack with the same `id` updates its items instead of duplicating them. |
| `name` (pack) | yes | Shown in the import summary. |
| `credit` | no | Artist or source, kept with the items. |
| `items[].id` | yes | Unique within the pack; lowercase and hyphenated. |
| `items[].file` | yes | Path inside the zip. |
| `items[].type` | yes | `"sticker"` or `"background"`. |
| `items[].name` | yes | Display name, in sentence case (`Red-breasted nuthatch`). |
| `items[].category` | yes | Use an existing category when one fits (section 5). A new name creates a new category chip. |
| `items[].tags` | no | Search words: season, month, holiday, species, color, mood. Search matches the name, category and tags. |
| `items[].width` | no | Stickers only: starting width in inches when dropped on a page (default about 2.6). |

## 5. Categories already in the app

**Sticker categories:** Birds, Botanical, Moths & Bugs, Winter, Holidays, Spring, Summer, Fall, Accents.

**Background categories:** Pastel Washes, Soft Gradients, Blends, Corner Washes, Frames, Landscapes, Bands & Splashes, Deep & Holiday, Paper, Botanical, Seasonal, Vintage.

Reuse these where they fit. Good new categories are ones a person would browse by, such as **Birthdays**, **Family Milestones**, **Frames & Corners**, **Alaska Wildlife** or **Kitchen & Garden**.

## 6. Art direction

**Overall look:** a naturalist's sketchbook or a vintage botanical plate.
- Fine pen linework in sepia or brown-black, with varied line weight and light hatching.
- Loose, transparent watercolor washes, with paper-white highlights and soft wet-in-wet color shifts.
- Accurate natural shapes: real species, real leaf margins, real feather tracts.

**Palette (muted, slightly aged):**
- Greens: sage, olive, spruce.
- Blues: slate, dusty blue.
- Warm tones: ochre, mustard, rust, brick, umber, dusty rose, mauve.
- Neutrals: warm gray and cream.
- Reds stay brick or cranberry, never fire-engine red.

**Avoid:**
- Cartoon faces, chibi or kawaii styles.
- Bright saturated or neon color, flat vector clip art, and thick uniform outlines.
- Glossy highlights, plastic-looking gradients, and banding.
- Geometric or faceted shapes.
- Photo cutouts, unless a pack is specifically photographic.

**Originality:** all art must be original. Do not copy or closely imitate a specific artist's work, a published illustration or print, a book cover, or any brand, logo or licensed character.

**Context:** boreal species and far-north seasons are especially welcome.

## 7. What already exists (don't duplicate)

- **Birds:** black-capped and boreal chickadees, common redpoll, red-breasted nuthatch, Bohemian waxwing, pine grosbeak, Canada jay, dark-eyed junco, snow bunting, willow ptarmigan, American robin, black-billed magpie, downy woodpecker, common raven, boreal owl, feather study, nest with eggs.
- **Winter:** spruce branch, black spruce, birch trunks, snow crystals (3), juniper sprig, spruce with cones, pine branch, fir twig, snowdrops, snowy spruce bough, northern lights, tracks in snow, snowshoe hare, sleeping red fox.
- **Holidays:** poinsettia, glass ornament, star, red-white-and-blue stars, evergreen corner, mistletoe, holly, evergreen wreath, candle and holly, orange with cinnamon and anise, spruce garland.
- **Spring:**
  - Flowers: tulips, striped tulip, peony, anemone, lily of the valley, crocus, daffodil, pussy willow, shooting star, pasqueflower, apple blossom, cherry blossom, lilac.
  - Other: hearts (single, group, pressed-leaf), clovers (3), birch twig, snail shell, morels, fiddleheads, wood sorrel, speckled and wild bird eggs.
- **Summer:**
  - Flowers: lavender, oxeye daisies, wild rose, Labrador tea, lupine, fireweed, wild iris, forget-me-nots, chamomile, yarrow, poppy, dandelion clock, thistle, wild geranium, wild chives, chiming bells, twinflower, Jacob's ladder, sweet pea, red clover, monkshood.
  - Berries and plants: cattails, wood fern, blueberry, cloudberry, bunchberry, wild strawberry, raspberry, cotton grass.
  - Animals and shells: scallop shell, wood frog, garden snail, bee on clover, dragonfly on a cattail.
- **Fall:**
  - Leaves and trees: maple leaves (several), oak, aspen, birch leaves, ginkgo, larch, dwarf birch, alder cones.
  - Seeds and berries: acorns, mountain ash berries, highbush cranberry, lingonberry, rose hips, bog cranberry, crowberry, fall blueberry, milkweed pod.
  - Harvest: pumpkin, wheat, sunflower, oats, gourds, flint corn, pear and apple.
  - Mushrooms: red, chanterelles, brown, shaggy manes, puffballs.
  - Animals and antler: red squirrel, moose antler shed.
- **Botanical:** vintage juniper plate, cedar frond, eucalyptus, olive branch, fern frond, spruce cone study, birch bark, horsetail, reindeer lichen, lichens on a twig, seeds and pods.
- **Moths & Bugs:**
  - Moths: emperor, tiger, luna, sphinx, slate blue, cream, silk, banded brown.
  - Butterflies: mourning cloak, swallowtail, monarch, cabbage white, fritillary, Arctic blue.
  - Other insects: honeybee, bumblebee, dragonfly, damselfly, ladybug, green beetle, stag beetle, woolly bear, beetle study.
- **Accents:** mountain study, laurel wreath, vine divider, ribbon banner, paper tape, postage stamp frame, feathers (3), teacup.
- **Backgrounds:** about 85 already. Pastel and gradient washes, corner washes, frames, landscapes, paper textures, botanical borders, seasonal corner sprays, and vintage naturalist pages (moths, botanical plate, butterflies, wildflowers, woodland, berries, chickadees).

## 8. What to make next (wish list, in priority order)

1. **Celebrations and milestones** in the same sketchbook hand.
   - Birthday: a candle-topped cake, a slice of cake, gift boxes with twine, balloons (muted), bunting.
   - Life events: wedding rings with sprigs, a baby rattle and booties, a graduation cap, a "new home" cabin.
   - Holidays: a Valentine pressed-flower heart, Easter speckled eggs in a nest, a Thanksgiving pie, a Halloween lantern and gourds (not spooky-cartoon), a Fourth of July paper flag bunting without text.
2. **Frames, corners and page decor.**
   - Photo corners (paper and brass), deckled-edge paper frames, torn paper strips.
   - Blank tags and labels with string, blank ribbon banners, paper clips, twine bows, pressed-flower corner sprays.
   - Simple botanical borders (horizontal and vertical), and washi tape in muted prints (plaid, ticking stripe, tiny florals).
3. **Alaska wildlife and life.**
   - Animals: moose (cow and calf), black bear, caribou, Dall sheep, lynx, river otter, beaver with lodge, salmon (sockeye in spawning color), sled dog, sandhill cranes, trumpeter swan, bald eagle, puffin.
   - Places and things: a cabin with smoke, a canoe, snowshoes, a wood stove and kettle, a dog sled, a fish wheel, a cache on stilts, a midnight-sun sky wash.
4. **More birds:** pine siskin, white-winged crossbill, hoary redpoll, northern goshawk, great horned owl, northern hawk owl, spruce grouse, rusty blackbird, yellow-rumped warbler, ruby-crowned kinglet, hummingbird (rufous), Arctic tern, loon, mallard pair, sandpiper.
5. **Kitchen and garden.** Herb sprigs (rosemary, thyme, basil, dill), a garden trowel and seed packets (blank), canning jars of berries, a basket of potatoes, rhubarb, a watering can, sourdough bread, a teapot, a bowl of blueberries, a birch syrup bottle (no label text).
6. **Month backgrounds:** one subtle edge-weighted background per month (12), plus a matching bottom-half version of each. Themes, in order from January:
   - Winter and spring: snow crystals, hearts and birch, pussy willow, crocus and melt, apple blossom.
   - Summer: wildflowers, fireweed, berries.
   - Fall and early winter: birch gold, pumpkins and leaves, frosty spruce, evergreens and berries.
7. **Paper and texture backgrounds.** Linen, watercolor paper, laid paper, a soft kraft, an old map in muted tones (invented geography), a botanical-print endpaper pattern, and a ledger page with no text or numbers.

## 9. Quality checklist (check every file before zipping)

- Stickers have a truly transparent background. Check on dark gray: no white halo or fringe and no leftover box.
- Size matches the specs; nothing is upscaled from a small source.
- No text, numbers, signatures or watermarks.
- Nothing is cut off at the image edge unless it's deliberate, like a branch running off.
- Colors stay muted and the line style matches the rest of the pack.
- Every file is listed in `pack.json` with a type, name, category and good tags, and every path in `pack.json` exists in the zip.
- File names are lowercase, hyphenated and unique.
