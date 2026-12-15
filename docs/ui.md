# The screens (src/ui)

The playable game in the browser, on top of the engine. One canvas, a 40 x 24 character grid in VT323, pictures drawn from code, an 8-colour palette, no network.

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
| `renderer.ts` | The canvas: 280 x 192 logical pixels, backing store a whole multiple of that, text drawn cell by cell in VT323, inverse video for the highlighted choice. |
| `input.ts` | Keyboard, canvas taps and button presses become commands; the same stream is the `InputSource` the mini-games read. |
| `controls.ts`, `canvas-ui.ts` | The on-screen buttons (wide buttons for short menus, a number pad for long ones), the text box, the hidden live region that mirrors each screen as text for screen readers, and the `UI` the screens call. |
| `ui.ts` | The `UI` interface (`pause`, `menu`, `ask`, `pitch`). Screens only see this, so tests drive them with `tests/fake-ui.ts`. |
| `screens/*.ts` | One file per area: title, setup, store, trail (weekly menu, map, pace, rations, pitch, talk, hire), stops (landmarks, outposts, rivers, forks), events (events, departures, offers), end (score, epitaph, lessons, ship's log), `game.ts` (the phase loop). |
| `art/` | `gfx.ts` (rectangles, dithers, pixel maps), `scenes.ts` (the pictures), `index.ts` (picks a picture for a landmark). |
| `save.ts` | Autosave after every engine step and the ship's log, in localStorage (`farthest-round.save.v1`, `farthest-round.log.v1`). |
| `pitch.ts` | `export { launchPitch } from './minigames';`: the two pitch mini-games (`src/ui/minigames/`). Taps reach them as logical canvas coordinates (280 x 192, converted from CSS pixels by `tapToLogical` in `input.ts`). |

The game loop (`screens/game.ts`) shows the screen for `state.phase` and calls `step()` with whatever the player chose; there is no game logic in the screens.

## Words
Landmark, event, background, perk, store, advice, epitaph, lesson and history text comes from `src/content/`; every player-visible name for an engine id comes from `src/content/display.ts` (`name` is the expedition word, `plain` the startup meaning; `rationLine()` gives "Half rations: burn $6,400 a week"). Everything else the player reads is menu chrome in `src/ui/text.ts`. The end screen uses `runFacts` and `lessonsFor` for "What the voyage taught you", `HISTORY` for "Learn about the voyage" and `WANTED_AD` for the recruitment page at the start of setup. The `everyone-home` ending has its own picture (`home-again`), score table (crew score), epitaph set and "came home" entry in the ship's log.

## Input
Number keys choose (menus of ten or more items wait 0.7 s for a second digit, or ENTER), arrows move, ENTER and space continue, ESC goes back. Every choice has an on-screen button; the canvas is also tappable. Reduced motion (`prefers-reduced-motion`) turns the scanlines off by default and tells the mini-games to calm down. There is no sound.

## Checking it in a real browser
```
npm run build
uv run --with playwright==1.62.0 python scripts/subpath-check.py                 # dist/ served under /farthest-round/: files and the font load, no other requests
python3 -m http.server 4173 -d /tmp/site                                        # with dist copied to /tmp/site/farthest-round
npx tsx scripts/make-saves.ts > /tmp/saves.json                                 # saved voyages at a river, a fork, an outpost, a pitch, each ending...
uv run --with playwright==1.62.0 python scripts/browser-run.py --url http://localhost:4173/farthest-round/ --viewport desktop --background 1 --cofounders 2 --out /tmp/shots/full
uv run --with playwright==1.62.0 python scripts/browser-run.py --url http://localhost:4173/farthest-round/ --viewport phone --taps --reduced --out /tmp/shots/phone
uv run --with playwright==1.62.0 python scripts/tour.py --saves /tmp/saves.json --url http://localhost:4173/farthest-round/ --out /tmp/shots/tour
uv run --with playwright==1.62.0 python scripts/pitches.py --saves /tmp/saves.json --url http://localhost:4173/farthest-round/ --out /tmp/pitches
uv run --with pillow python scripts/pick-shots.py /tmp/shots/full /tmp/shots/phone /tmp/shots/tour /tmp/pitches /tmp/verify/gallery.png docs/screenshots
```
`browser-run.py` plays a whole voyage from the title screen by reading the live region, as a screen-reader user would (keyboard, or `--taps` for the on-screen buttons, `--reduced` for reduced motion). `pitches.py` plays both mini-games at both sizes, with random taps on the canvas. Screenshots are in `docs/screenshots/`.

## Known gaps and workarounds
- The engine has no start quarter; the quarter chosen at setup only changes the season words in the date (kept in the save's `meta`).
- Pitch parameters: `skill` is the best Finance and Operations plus Sales skill (investors) or Sales alone (enterprise), `product` and `traction` are scaled to 0..1, seconds is 35.
