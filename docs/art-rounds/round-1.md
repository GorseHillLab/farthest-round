# Art round 1 (2026-12-15): first pass on the new renderer

Screens checked at 4x desktop (1280 x 800) and phone (360 x 740, taps, reduced motion), against `docs/art-direction.md` sections 0 to 4.

## What now meets the bar
- **The screen fills the window.** 4x on a 1280 x 800 desktop inside a dark bezel with a faint glow; on a portrait phone the screen takes the full width and the buttons fill the rest.
- **Our own font.** Bold 7 x 8 glyphs, 40 columns, crisp at every scale; no TTF on the canvas. Reads like a home computer of the period, not like a terminal font.
- **The original's bands.** The weekly screen is a travel strip with the ship moving, a dialog box with a thick white rounded border, and a solid white status panel with labels right-aligned to a colon. Landmark, event and ending screens are a full picture with a caption box and a name plate.
- **Event screens** (picture, plate, narration, choices, blinking cursor in one box) are the closest to the 1985 feel.

## What fell short, and the fixes
| Problem | Fix |
|---|---|
| Mountains drawn from noise looked like bar charts | `peaks()`: faceted triangles, snow-lit left face, shaded right face, rock below a ragged snow line |
| Pack ice was a regular grid of identical slabs | `floeField()`: perspective rows, varied widths, white tops, ice faces, dark waterlines |
| Stray outline lines on icebergs | `berg()` redrawn as a lit face and a shaded face with a crack, no outline |
| People 5 x 9 too small to read in the foreground | `figure()`: 9 x 16 hooded figures with scarf, mittens and a shaded side |
| Sail shading dithered and noisy | flat ice for the shaded side (bold flat colour, dithering only as accent) |
| Lifeboat: black boat on a black beach | lighter shingle, the upturned boat's lit flank in orange and amber, the stove's glow |
| Boat journey: the boat a speck on the swell | a boat drawn at twice the size with a lug sail, five crew, spray |
| Sledge scene: the team had driven off the picture | the crossing uses the same `across()` clock as the strips; still pictures place it mid-frame |
| Lecture hall: the projector beam covered the screen | beam drawn first as two dithered cones, then the lit screen |
| Penguins in one regimented row | clumps at three depths, chicks in down, one sliding, one that has noticed us |
| The log page's stones carried crosses (the game shows no deaths) | a carved pennant on each stone instead |
| Title menu split from its tagline (one row too many) | no blank row after a lead-in line ending in a colon ("You may:") |
| Prompt jammed against the caption text | a blank row before the prompt when the box has room |
| Text rows cramped while sparse boxes left the lower half empty | rows spread to 9 or 10 pixels when a page has room; full pages stay 8 |
| River and fork choice lists lost their picture | those menus keep a 48-row slice of the picture (`mode: 'strip'`) |
| Lesson cards split across pages | the real cause: an authored empty line was never seen as a paragraph break; fixed in `layout.ts`, with a test |
| Desktop key legend sat on the bezel | hidden in the compact (mouse) layout; the screen says "Press ENTER" and "What is your choice?" itself |
| Phone two-column buttons wrapped early | label width computed from the real pixel size; tighter padding |

## Still to look at in round 2
Composition of the halls (dinner, lecture, articles) and the store; whether the title lettering and ship crowd each other; the map's ship marker; the ice camp's flat white middle.
