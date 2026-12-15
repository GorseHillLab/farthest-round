# Farthest Round: art direction (the visual bar, 2026-12-15)

The first build works but looks rough next to the 1985 wagon-trail game it follows: small pictures, a plain fallback font, text crowding the art, and a small canvas
in a big empty window. This document is the bar for the visual overhaul. A stranger looking at one screenshot should say "that is a hand-drawn 1980s Apple II adventure".
Everything is original: we aim at the same level of craft and the same screen structure, never at copying a picture, a glyph set or a sound.

## 1. The screen
- Logical screen **280 x 192** (as the classic Apple II high-resolution screen). It is drawn to one canvas and scaled by WHOLE numbers (the largest that fits the window, 4x on a
  1280 x 800 desktop, 2x or 3x on phones), `image-rendering: pixelated`, centred, with a dark bezel and a very faint phosphor glow; the page around it is near-black. The canvas
  must fill most of the window: no tiny screen in a big empty page.
- **Two regions on picture screens:** the picture panel fills the TOP 120 rows, full width, drawn right to the edges inside a 2-pixel frame; the text region below it has 72 rows (9 lines of
  8 pixels; or 8 lines with a banner line). Text screens (menus, store, score) use the whole 24 lines.
- A one-line coloured **banner** (a title bar, inverted or in a colour band) names the screen or place: the landmark name, "Outfitting the ship", "The Ship's Log".
- Boxes: menu choices and the store price list sit in double-line boxes drawn from pixel borders; the selected line is shown inverted (white block, black text). Numbers are
  in the left column; "What is your choice?" has a blinking block cursor.
- Text appears with a short **typewriter reveal** (about 60 characters a second; ENTER or a tap shows it all at once; no reveal when reduced motion is set).
- Transitions between pictures: a vertical or diagonal wipe in 8 steps (skipped when reduced motion is set).

## 2. The font
- Draw our own **7 x 8 bitmap font** from glyph tables in code (ASCII 32 to 126, plus a few symbols: arrows, bullets, a full block, the box-drawing set we use), designed
  original, in an Apple II spirit: square, slightly condensed, clear at 1x. Forty columns x 7 pixels = 280 pixels exactly. No TTF, no web font: text is drawn pixel by pixel on the grid so it is crisp
  at every integer scale and identical everywhere. (The VT323 font can remain only as the fallback for the hidden screen-reader text, which is not drawn.)
- Colours for text: white by default; amber for headings and cash; ice-blue for informational numbers; green for good news; orange for warnings; violet for names. Only the 8 palette colours.
- Large title lettering for the title screen: a 2x or 3x scaled custom display face with a stepped drop shadow.

## 3. The pictures (22 scenes, all drawn in code)
Each picture is **280 x 120**, composed like an illustration, not a diagram: a foreground, a middle ground and a background, a light source, and a horizon placed on the third.
Use the palette with **ordered dithering** (2x2 and 4x4 Bayer patterns) to get gradients, mist, snow, water shimmer and the soft edge of an aurora: that dither is the soul of the
look. Outline silhouettes in black, fill in two tones (lit and shaded), add small details (rigging, flags, windows with warm light, footprints, birds, breath clouds, stars).
Allow tasteful motion where it adds life, one or two loops per picture at most (water shimmer, aurora ripple, lamp flicker, smoke, a flag in wind, falling snow); reduced motion freezes them.
List and notes:
1. **Title:** the ship under sail on a deep-blue sea at dusk, an aurora over a jagged ice horizon, the title in big lettering above.
2. **Home port at dawn:** a quay, crates, a crowd, the ship at the dock, warm lit windows, gulls.
3. **Signing the articles:** a table, a ledger, a quill, officers leaning in by lamplight.
4. **Ship under sail** (open water): a three-masted barque in a following sea, spray, a few birds.
5. **Heavy pack ice:** floes closing around the hull, a lookout in the rigging, grey sky.
6. **Beset at night:** the ship locked in ice under a green and violet aurora, lantern light on the deck, stars.
7. **Sledge party:** a line of dogs and a loaded sledge crossing a white plain, long shadows, a hut far away.
8. **Hut:** a small timber hut half-buried in snow, smoke rising, a lit window, stacked stores.
9. **Whaling station:** a settlement of sheds, tanks and a jetty at the foot of a mountain, small boats, steam.
10. **Patron dinner hall:** long table, white cloth, candles, portraits, a banner of the Geographical Society.
11. **Lecture hall:** a stage, a projector beam with a map, rows of silhouetted heads.
12. **The Ship Is Crushed:** the hull splintering in the ice, masts at an angle, crew leaping to the floe.
13. **Ice camp:** tents and upturned boats on a floe, a cooking fire, crew huddled, a flag.
14. **Boat journey:** a small open boat on a huge grey swell, a figure at the tiller, a single albatross.
15. **Rescue:** a rescue ship on the horizon, a flag raised, figures waving on a shore.
16. **Penguins on an ice shelf:** a colony, a few chicks, mild humour.
17. **Planting the flag:** a lone flag on the ice at sunrise.
18. **Ice crossing:** floes with gaps of black water, a plank, a figure mid-leap.
19. **Fork:** a signpost on the ice with two arrows, two paths.
20. **Outpost store counter:** shelves of tins, crates, a scale, a lantern, a shopkeeper silhouette (the supply counter).
21. **Ship's log page:** a page of old paper with tombstone-like entries and an inkwell.
22. **Everyone comes home:** the ship in a warm harbour at sunrise, the whole crew on the quay, a banner of welcome.
Weather banners (open, steady, heavy pack, polar winter) are 280 x 16 strips under the picture on the travel screen.

## 4. Review loop (how the work is judged)
Every picture and every screen type is checked by screenshot, at 4x desktop and phone size, and compared against this list: composition, dithering, contrast, readability of text over and
under it, no overlapping text and art, no clipped words, correct banner, and "does it look like a lovingly made 1985 illustration?". A picture that reads as a few flat rectangles fails and is redrawn.
Work in rounds: draw, screenshot, critique in writing against this document, redraw. Keep the rendered gallery (`#gallery`) and update `docs/screenshots/`.

## 5. Still out of scope
Sound and music (a later pass; short 8-bit effects, off by default), a shared leaderboard, other languages.
