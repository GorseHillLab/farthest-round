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
| `text.ts` | All menu chrome and the words for engine enums (pace, rations, sea conditions, departures, round kinds...). One file, so a re-theme is one edit. |
| `display.ts` | Reads game words from `src/content/` with guards: `display.name` / `display.text` if an item has them, `LESSONS` and `HISTORY` exports if the content has them (missing is fine). |
| `renderer.ts` | The canvas: 280 x 192 logical pixels, backing store a whole multiple of that, text drawn cell by cell in VT323, inverse video for the highlighted choice. |
| `input.ts` | Keyboard, canvas taps and button presses become commands; the same stream is the `InputSource` the mini-games read. |
| `controls.ts`, `canvas-ui.ts` | The on-screen buttons (wide buttons for short menus, a number pad for long ones), the text box, the hidden live region that mirrors each screen as text for screen readers, and the `UI` the screens call. |
| `ui.ts` | The `UI` interface (`pause`, `menu`, `ask`, `pitch`). Screens only see this, so tests drive them with `tests/fake-ui.ts`. |
| `screens/*.ts` | One file per area: title, setup, store, trail (weekly menu, map, pace, rations, pitch, talk, hire), stops (landmarks, outposts, rivers, forks), events (events, departures, offers), end (score, epitaph, lessons, ship's log), `game.ts` (the phase loop). |
| `art/` | `gfx.ts` (rectangles, dithers, pixel maps), `scenes.ts` (the pictures), `index.ts` (picks a picture for a landmark). |
| `save.ts` | Autosave after every engine step and the ship's log, in localStorage (`farthest-round.save.v1`, `farthest-round.log.v1`). |
| `pitch.ts` | `launchPitch`. Today a stand-in timing bar (15 seconds). The merge replaces its body with `export { launchPitch } from './minigames';`. |

The game loop (`screens/game.ts`) shows the screen for `state.phase` and calls `step()` with whatever the player chose; there is no game logic in the screens.

## Words
Landmark, event, background, perk, store, advice and epitaph text comes from `src/content/`. Everything else the player reads is in `src/ui/text.ts`. Optional content the screens use if present: `LESSONS` (an array, or an object keyed by exit kind) and `HISTORY` (paragraphs) exported from `src/content/index.ts`; `display: { name, text }` on any content item.

## Input
Number keys choose (menus of ten or more items wait 0.7 s for a second digit, or ENTER), arrows move, ENTER and space continue, ESC goes back. Every choice has an on-screen button; the canvas is also tappable. Reduced motion (`prefers-reduced-motion`) turns the scanlines off by default and tells the mini-games to calm down. There is no sound.

## Checking it in a real browser
```
npx tsx scripts/make-saves.ts > /tmp/saves.json        # saved voyages at a river, a fork, an outpost, a pitch, an ending...
uv run --with playwright==1.62.0 python scripts/browser-run.py --viewport desktop --cofounders 1 --out /tmp/shots
uv run --with playwright==1.62.0 python scripts/browser-run.py --viewport phone --taps --out /tmp/shots
uv run --with playwright==1.62.0 python scripts/tour.py --saves /tmp/saves.json --out /tmp/tour
uv run --with pillow python scripts/pick-shots.py /tmp/shots /tmp/tour docs/screenshots
```
`browser-run.py` plays a whole voyage from the title screen to an ending by reading the live region, as a screen-reader user would. Screenshots are in `docs/screenshots/`.

## Known gaps and workarounds
- The engine has no start quarter; the quarter chosen at setup only changes the season words in the date (kept in the save's `meta`).
- The engine has no `display` layer or lessons yet; the screens read them if the content adds them (see Words).
- Pitch parameters: `skill` is the best Finance and Operations plus Sales skill (investors) or Sales alone (enterprise), `product` and `traction` are scaled to 0..1, seconds is 35.
