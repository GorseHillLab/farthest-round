# Accessibility: keyboard and screen-reader pass

Audited 12-16 by reading the code and driving the built game in Chromium with Playwright (desktop 1280 x 800 and a touch phone, 390 x 780 at 2x). The game draws everything to one canvas; screen readers get a hidden text mirror (`#live`, see `docs/ui.md`). Severity: **high** blocks a group of players, **medium** makes play hard or confusing, **low** is rough edges.

Totals: 10 areas pass, 5 findings failed and are fixed (4 medium, 1 low), 5 gaps remain (1 high, 2 medium, 2 low).

## Passes
| Area | Result |
|---|---|
| Whole game by keyboard | Every menu, pause, text entry and ending is reached with number keys, arrows, ENTER, space and ESC. Keys are read on `window`, so no focus is needed to play. |
| Text boxes (company name, numbers) | The field is focused when it appears, a label is attached, ENTER submits, ESC goes back. |
| Heading and body | `#live` is set when each screen opens: the title, the text, the status panel and the numbered choices, one per line. Pages of a long screen are announced once, whole. |
| Live region noise | One polite region, written once per screen, not on every typewriter step or highlight move. |
| Sound | The Sound button has a text name, `aria-pressed`, and the M key does the same. Both announce "Sound on" or "Sound off" in a separate polite region. Off by default. |
| Reduced motion | `prefers-reduced-motion` turns off the typewriter, the wipe, the picture loops and the blinking cursor, turns scanlines off by default, and tells the pitch mini-games to calm down. No CSS animation exists. |
| Colour is not the only signal | Warning colours (orange runway, debt and morale) always sit beside words or numbers ("8 weeks", a health word, a percentage). Unavailable choices say so in words ("not available", "needs ..."). The selected line is inverted, not just coloured. Event outcomes and river results are written out. |
| Focus outlines | Amber 3 px outline on buttons and the canvas (`:focus-visible`). |
| Language and page | `lang="en"`, a `main` landmark, a noscript note. |
| Touch buttons | Menu, number-pad, arrow and ENTER buttons are 44 px or more tall (measured 44 to 64 px on a 390 px phone). |

## Failed and fixed in this pass
| # | Severity | Finding | Fix |
|---|---|---|---|
| 1 | medium | Moving the selection with the arrows was silent: the mirror was only written when the menu opened. | A second polite region `#choice-live` says "2 of 5: Learn about the voyage" when the selection changes (and "(not available)" for disabled choices). It is cleared when a new screen opens. `choiceAnnouncement` in `layout.ts`, tested. |
| 2 | medium | The on-screen buttons were rebuilt on every key press or screen change, so a keyboard user who had tabbed to a button lost focus to the page. | `Controls.set` remembers the focused button's place and puts focus back (or on the first usable button). Text boxes are unchanged. |
| 3 | medium | With a mouse (the "compact" layout) the Sound button was `display: none`, so keyboard and screen-reader users could not tab to it; only the M key (hinted on the title screen) worked. | The button is visually hidden but stays a tab stop and appears when focused. |
| 4 | medium | The Sound and Scanlines buttons were 30 px tall on a touch screen. | `@media (pointer: coarse)` makes them 44 px. |
| 5 | low | The highlighted choice button was shown only by its inverted look. | `aria-current="true"` on it. |

## Remaining (follow-ups)
| # | Severity | Gap | Idea |
|---|---|---|---|
| A | high | The two pitch mini-games are visual and timed; the mirror only says "A pitch is in progress". A blind player cannot play them. | Design an alternative: a no-timer text version of each pitch (choices that map to the same result), offered from a setting or automatically when a screen reader is detected. Needs a design decision, so it is not done here. |
| B | medium | Tapping rows on the canvas on a phone hits rows 12 to 15 px tall (8 to 10 logical pixels at about 1.5x). The buttons are the touch path and are large, so this only matters for players who tap the picture. | Either ignore canvas taps on touch screens for menus, or snap a tap to the nearest row within 22 px. Changes feel, so left for a decision. |
| C | medium | The reduced-motion setting is read once at start; changing it while the game is open has no effect until reload. | Listen to the media query's `change` event in `app.ts`. |
| D | low | The canvas is a tab stop with a fixed label ("Farthest Round game screen"); the text mirror is not linked to it, so a screen reader on the canvas hears only the label. | Point `aria-describedby` at `#live`, or add the key help to the label. |
| E | low | The pixel font text on screen is small on a phone portrait layout (the screen scales down to about 1.4x); there is no larger-text option. | A "big text" mode would need layout changes. |

## Checking it again
Build, serve `dist/`, and run a Playwright script that presses ArrowDown on the title screen and reads `#choice-live`, tabs to `#sound`, and measures button heights on a coarse-pointer phone context (see "Checking it in a real browser" in `docs/ui.md`). The unit test for the announcement text is in `tests/ui-units.test.ts`.
