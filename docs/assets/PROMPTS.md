# Art prompt packs

Image-generation prompts for the illustrated layers of each design variant.
The code ships with CSS/SVG placeholders for every layer below; generated art
drops into `public/variants/<variant>/` and replaces the placeholder.

General rules for every prompt:
- Flat, layered illustration, soft shapes, no text, no logos, no people's faces.
- Keep a consistent palette family per variant; colour comes from the scene
  (season, weather, time) via CSS, so generate **neutral daylight versions** and
  let CSS tint them.
- Transparent backgrounds are unreliable from generators: ask for a **flat
  magenta (#ff00ff) background** on cut-out layers and key it out, or for the
  object on a plain white background.
- Export WebP, long edge 1600 px max (props 800 px), under about 150 KB each.

## Cafe (design/cafe-2d, design/cafe-3d)

Mood: warm, small neighbourhood cafe, a window seat, rainy-day coziness that
also works in summer.

| File | Slot | Prompt |
|---|---|---|
| `cafe/interior.webp` | Wall and counter behind the content bar (1600x700) | "Flat illustrated interior of a small cosy cafe seen from a window seat: wooden counter with an espresso machine and pastry case on the left, hanging pendant lamps, shelves with plants and mugs, warm wood and cream walls, soft shapes, no people, no text, neutral daylight, wide 16:7 composition, with a large empty rectangular window opening filled with flat magenta #ff00ff in the centre-right." |
| `cafe/window-frame.webp` | Wooden window frame over the sky (1600x700) | "Wooden cafe window frame with a cross mullion, thick painted wood in warm cream, a small sill with a potted plant and a coffee cup, flat illustration, the glass area filled with flat magenta #ff00ff, no text." |
| `cafe/table.webp` | Table surface for the served project (1600x400) | "Top-down flat illustration of a wooden cafe table edge with a folded napkin, cutlery and a small flower vase, warm wood grain, soft shadows, plain white background, no text." |
| `cafe/dish-icons/*.webp` | Course icons for the menu (6 icons, 256x256) | "Set of six flat illustrated food icons on plain white backgrounds, one per image: a covered silver dish, a bowl of soup, a small plate with a pastry, a coffee cup, a slice of cake, a croissant; consistent line weight, warm palette, no text." |
| `cafe/order-slip.webp` | Order slip texture (800x500) | "Flat illustration of a blank kitchen order ticket on a metal spike, cream paper with a perforated top edge, no text, plain white background." |
| `cafe/arcade.webp` | Corner arcade cabinet (600x900) | "Flat illustration of a small retro arcade cabinet in the corner of a cafe, dark body, glowing yellow screen showing a simple maze, joystick and two buttons, plain white background, no text, no brand names." |
| `cafe/sign-open.webp` | Door sign for the gate (600x400) | "Flat illustration of a hanging cafe door sign, wooden board on a string, blank face (text added in code), plain white background." |

## Video store (design/videostore-2d, design/videostore-3d): retro VHS rental shop

Mood: 80s/90s neighbourhood video rental shop. Each project is a **VHS tape**.
Neon, CRT glow, carpet, "Be kind, rewind". The scene window is the storefront glass.

| File | Slot | Prompt |
|---|---|---|
| `videostore/interior.webp` | Shop floor behind the shelves (1600x700) | "Flat illustrated interior of a retro 1980s video rental store: carpeted floor in a loud geometric pattern, wall shelves packed with VHS tapes seen from the front, a checkout counter with a cash register and a bowl of candy, a CRT TV on a trolley, posters with abstract shapes only (no text, no faces), neon strip lights, wide 16:7, with the front storefront window as an empty rectangle filled with flat magenta #ff00ff on the right." |
| `videostore/storefront-frame.webp` | Storefront glass frame (1600x700) | "Retro video store storefront window frame, metal frame with a neon tube outline in cyan and pink (no letters), a window sticker area left blank, flat illustration, glass area filled with flat magenta #ff00ff." |
| `videostore/tape.webp` | One VHS tape spine/cover template (400x700) | "Flat illustration of a black VHS tape in a cardboard sleeve, front view, blank label area left empty for text, subtle wear on the corners, plain white background, no text." |
| `videostore/tape-clamshell.webp` | Rental clamshell case (400x700) | "Flat illustration of a big-box clamshell video rental case, white plastic with a blank cover insert, plain white background, no text." |
| `videostore/vcr.webp` | VCR the tape slides into (900x300) | "Flat illustration of a 1980s front-loading VCR with a tape slot, small red LED clock showing a blinking 12:00, buttons, plain white background, no brand names." |
| `videostore/crt-tv.webp` | TV wall showing the project (1200x900) | "Flat illustration of a chunky CRT television with a wooden side panel, dark curved screen area (left blank), knobs on the right, plain white background, no text." |
| `videostore/neon-sign.webp` | Entrance sign for the gate (800x300) | "Flat illustration of a glowing neon OPEN-style sign tube in pink and cyan, letters left blank, dark brick wall behind, no text." |
| `videostore/rewind-sticker.webp` | "Be kind, rewind" sticker (400x400) | "Round retro sticker with a rewind-arrows icon in yellow and red, flat illustration, plain white background, no letters." |
| `videostore/arcade.webp` | Arcade cabinet by the door (600x900) | "Flat illustration of a 1980s arcade cabinet with a coloured side-art stripe, glowing yellow maze screen, plain white background, no text, no brand names." |

## Hybrid (design/hybrid-2d, design/hybrid-3d)

Reuse the cafe pack for the main room and the video-store pack for the rental
corner. One extra:

| File | Slot | Prompt |
|---|---|---|
| `hybrid/divider.webp` | Doorway between cafe and rental corner (1200x700) | "Flat illustrated archway between a cosy cafe and a retro video rental corner, warm wood on the left, neon and carpet on the right, plain white background on the outside, no text, no people." |

## 3D variants (reference only)

The three.js scenes are mostly procedural low-poly geometry. If hero props are
generated, ask for a single object, three-quarter view, flat colours, plain white
background, then rebuild it as geometry; images are for reference, not textures.

### Cafe 3D people (painted cut-outs)

The 3D cafe has two placeholder figures: a barista behind the counter and a regular
reading at a table. To replace them, generate each as a single figure on a **plain
flat #00FF00 background** (cut out to a transparent PNG afterwards), soft painterly
style matching warm cafe lighting, full body, no text, about 1024 px tall.

1. **Barista:** "A friendly barista in a cream shirt and brown canvas apron, standing
   three-quarter view, both hands working an espresso machine just out of frame,
   warm lamplight from above, soft painterly illustration, muted warm palette, plain
   flat green background, full body."
2. **Reader:** "A person seated side-on at a small cafe table, reading a paperback,
   a cup of coffee beside them, relaxed posture, sage-green sweater, warm lamplight,
   soft painterly illustration, muted warm palette, plain flat green background,
   full body including the chair."

3. **Server** (brings orders to your table; optional): "A cafe server walking,
   seen from the side, carrying a round dark wooden tray at chest height with both
   hands, cream shirt and brown canvas apron, warm lamplight, soft painterly
   illustration, muted warm palette, plain flat green background, full body."
   The server walks and turns, so a flat cut-out is always turned to face you; if
   that reads wrong, the 3D figure stays.

Save as `public/variants/cafe3d/barista.png`, `public/variants/cafe3d/reader.png`
and (optional) `public/variants/cafe3d/server.png`.
