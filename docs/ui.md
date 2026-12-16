# The screens (src/ui)

The playable game in the browser, on top of the engine. One 280 x 192 screen drawn pixel by pixel into an indexed framebuffer, our own 7 x 8 pixel font (40 columns), pictures drawn from code, an 8-colour palette, no network.

## The look (see `docs/art-direction.md`, critiques in `docs/art-rounds/`)
- **The screen fills the window**: the largest whole-number scale that fits (4x on a 1280 x 800 desktop), a fraction only below 2x on narrow phones; a dark bezel, a faint glow, near-black page. With a mouse the screen gets the whole window (the canvas is clickable); on a touch screen the buttons sit beside it (landscape) or fill the space under it (portrait).
- **Four layouts** (`layout.ts`): *scene*, a 120-row picture with a caption box over its lower part; *strip*, a 48-row slice of the picture over a tall box (the choices after a scene, river and fork menus); *travel*, the weekly screen as the original's three bands (travel strip with the ship or sledge team moving, a dialog box with the two-column menu, a white status panel with labels right-aligned to a colon); *text*, one box over the screen. Boxes have a thick white rounded border; the title sits on a name plate on the border; the chosen line is inverted; "What is your choice?" has a blinking block cursor. Sparse pages space their rows out to 9 or 10 pixels, full pages keep 8. A page breaks at a blank line, so paragraphs and lesson cards are not split.
- **Motion** (`renderer.ts`): a typewriter reveal (about 90 characters a second, any page done within 1.2 s; ENTER, space or a tap completes it), an 8-step diagonal wipe when the picture changes, and gentle loops in the pictures (water, aurora, flags, smoke, lamps, snow, the moving ship and sledge). All of it is off with reduced motion. `#game[data-settled]` is `no` while text is still appearing (the browser scripts wait for it).

## Run it
```
npm install
npm run dev                  # http://localhost:5173/
npm run build && python3 -m http.server 4173 -d dist
```
Open `#gallery` (for example `http://localhost:5173/#gallery`) to see every picture on one page.

## How it is built
| File | What it does |
|---|---|
| `layout.ts`, `format.ts`, `menu.ts` | Pure: wrap text to 40 columns, paginate, a numbered-menu model, money and date words. Unit-tested. |
| `text.ts` | Menu chrome and the sentences the screens say. Game words (pace, rations, sea conditions, health, departures, outposts, crossings, pitches, rounds, roles, exits) come from `src/content/display.ts`. |
| `display.ts` | Helpers over the content's display text: `withPlain` ("Name (what it means in startup terms)"), `exitName`, `departureLine`, `epitaphFor`. |
| `font.ts` | Our own 7 x 8 bitmap font as glyph tables (ASCII 32 to 126 plus arrows, bullet, block). Row 0 of every glyph is empty; capitals, digits and ascenders use rows 1 to 6, lowercase has its x-height on rows 3 to 6 and descenders (g j p q y) reach row 7, so on stacked lines (8-pixel pitch) a descender never touches the next line. Selection bars span the whole line pitch. Also used for the button labels and the mini-games. VT323 is kept only for the hidden screen-reader text. |
| `compose.ts` | Pure: draws a whole screen (picture, box, name plate, rows, prompt, cursor, status panel) into the framebuffer, plus the wipe. Tested without a browser. |
| `renderer.ts` | Blits the framebuffer to the canvas at a whole-number backing scale without smoothing, and runs the clock (typewriter, cursor, wipe, picture loops). |
| `input.ts` | Keyboard, canvas taps and button presses become commands; the same stream is the `InputSource` the mini-games read. |
| `controls.ts`, `canvas-ui.ts` | The on-screen buttons (wide buttons for short menus, a number pad for long ones), the text box, the hidden live region that mirrors each screen as text for screen readers, and the `UI` the screens call. |
| `ui.ts` | The `UI` interface (`pause`, `menu`, `ask`, `pitch`). Screens only see this, so tests drive them with `tests/fake-ui.ts`. |
| `screens/*.ts` | One file per area: title, setup, store, trail (weekly menu, map, pace, rations, pitch, talk, hire), stops (landmarks, outposts, rivers, forks), events (events, departures, offers), end (score, epitaph, lessons, ship's log), `game.ts` (the phase loop). |
| `art/` | `gfx.ts` (the indexed framebuffer: rectangles, polygons, discs, Bayer dithering, pixel maps, text), `kit.ts` (skies, sea, aurora, peaks, floes, the barque, boats, huts, tents, people, dogs, penguins, birds), `scenes-sea.ts`, `scenes-places.ts`, `scenes-travel.ts` (the 25 pictures, 4 travel strips and the chart), `scenes.ts` (the keys), `index.ts` (picks a picture for a landmark). `npx tsx scripts/art-sheet.ts /tmp/art 2 [t] [keys]` renders the font sheet, every picture and a contact sheet to PNG without a browser. |
| `sound-button.ts` | The Sound button (pixel speaker icon, waves or a cross) and the `M` key; both toggle `src/audio/manager.ts` and announce the change. |
| `save.ts` | Autosave after every engine step and the ship's log, in localStorage (`farthest-round.save.v1`, `farthest-round.log.v1`). |
| `pitch.ts` | `export { launchPitch } from './minigames';`: the two pitch mini-games (`src/ui/minigames/`). Taps reach them as logical canvas coordinates (280 x 192, converted from CSS pixels by `tapToLogical` in `input.ts`). |

The game loop (`screens/game.ts`) shows the screen for `state.phase` and calls `step()` with whatever the player chose; there is no game logic in the screens.

## Words
Landmark, event, background, perk, store, advice, epitaph, lesson and history text comes from `src/content/`; every player-visible name for an engine id comes from `src/content/display.ts` (`name` is the expedition word, `plain` the startup meaning; `rationLine()` gives "Half rations: burn $6,400 a week"). Everything else the player reads is menu chrome in `src/ui/text.ts`. The end screen uses `runFacts` and `lessonsFor` for "What the voyage taught you", `HISTORY` for "Learn about the voyage" and `WANTED_AD` for the recruitment page at the start of setup. The `everyone-home` ending has its own picture (`home-again`), score table (crew score), epitaph set and "came home" entry in the ship's log.

## Input
Number keys choose (menus of ten or more items wait 0.7 s for a second digit, or ENTER), arrows move, ENTER and space continue, ESC goes back. Every choice has an on-screen button (labels in the pixel font, two columns for short labels); the canvas is also tappable and clickable, row by row. Reduced motion (`prefers-reduced-motion`) stops the typewriter, the wipe and every picture loop, turns the scanlines off by default and tells the mini-games to calm down. Sound is off by default; `M` or the Sound button (a drawn speaker in the corner, `sound-button.ts`) turns it on and announces "Sound on" or "Sound off" in a second hidden live region (`#sound-live`). See `docs/audio.md`.

Screen readers: `#live` mirrors each screen when it opens, `#choice-live` says "2 of 5: label" when the selection moves, `#sound-live` announces sound changes. The audit and its follow-ups are in `docs/accessibility.md`.

## Checking it in a real browser
```
npm run build
uv run --with playwright==1.62.0 python scripts/subpath-check.py                 # dist/ served under /farthest-round/: files and the font load, no other requests
python3 -m http.server 4173 -d /tmp/site                                        # with dist copied to /tmp/site/farthest-round
npx tsx scripts/make-saves.ts > /tmp/saves.json                                 # saved voyages at a river, a fork, an outpost, a pitch, each ending...
uv run --with playwright==1.62.0 python scripts/browser-run.py --url http://localhost:4173/farthest-round/ --viewport desktop --background 1 --cofounders 2 --out /tmp/shots/full
uv run --with playwright==1.62.0 python scripts/browser-run.py --url http://localhost:4173/farthest-round/ --viewport phone --taps --reduced --out /tmp/shots/phone
uv run --with playwright==1.62.0 python scripts/audio-check.py                  # sound: silent before a gesture, context runs after M, the choice survives a reload, no errors
uv run --with playwright==1.62.0 python scripts/tour.py --saves /tmp/saves.json --url http://localhost:4173/farthest-round/ --out /tmp/shots/tour
uv run --with playwright==1.62.0 python scripts/pitches.py --saves /tmp/saves.json --url http://localhost:4173/farthest-round/ --out /tmp/pitches
uv run --with playwright==1.62.0 python scripts/extra-shots.py --url http://localhost:4173/farthest-round/ --out /tmp/shots/extra   # history, ship's log, gallery
uv run --with pillow python scripts/pick-shots.py /tmp/shots/full /tmp/shots/phone /tmp/shots/tour /tmp/pitches /tmp/shots/extra docs/screenshots
```
`browser-run.py` plays a whole voyage from the title screen by reading the live region, as a screen-reader user would (keyboard, or `--taps` for the on-screen buttons, `--reduced` for reduced motion). `pitches.py` plays both mini-games at both sizes, with random taps on the canvas. Screenshots are in `docs/screenshots/`.

## Known gaps and workarounds
- The engine has no start quarter; the quarter chosen at setup only changes the season words in the date (kept in the save's `meta`).
- Pitch parameters: `skill` is the best Finance and Operations plus Sales skill (investors) or Sales alone (enterprise), `product` and `traction` are scaled to 0..1, seconds is 35.
