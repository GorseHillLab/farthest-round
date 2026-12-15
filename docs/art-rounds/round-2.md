# Art round 2 (2026-12-15): faces, interiors, the phone, the pitches

Checked: every picture on a contact sheet (`npx tsx scripts/art-sheet.ts /tmp/art 2 0.7`), the saved-voyage tour at desktop and phone, and both pitch mini-games.

## Critique and fixes
| Problem | Fix |
|---|---|
| Faces in the dinner hall, the portraits, the articles and the store were dithered white and amber: at 4x they read as static, not skin | flat white faces with two black eyes and a shaded side in ice; hair or caps in a solid colour |
| The lamp glows in the articles room and the store were big dotted ellipses that swamped the scene | the glow is now a flat deep-blue pool on black (the articles) or a sparse two-level dither (the store) |
| The hut was a black box on the snow | warm timber walls (orange with dark plank lines), a lit edge and a shaded end, dark eave lines so the snowy roof stands off the snow behind |
| The signpost's ship sat on the snow | a wider band of sea, the small pixel ship sprite on it; the two tracks drawn as dark dotted lines |
| The home port's quay was a murky dithered block | stone courses in black on deep blue, a hard edge to the water |
| Phone: a five-line choice was clipped by the button's height cap | long labels win over the cap (`min-height: fit-content`) |
| Pitch: "Who runs the compan..." and "waits fo..." cut off in the pixel font | question banners sized for the 6-pixel condensed advance; "after" instead of "waits for" |
| The screenshot and pitch scripts pressed ENTER during the typewriter (which, by design, only completes the text) | they wait for the screen to settle (`#game[data-settled]`) |

## Judged good enough
The event screens, the weekly travel screen, the whaling station, the beset ship under the aurora, the crushed ship, the welcome home, the score and lesson boxes.

## Still short (for round 3)
- The dinner hall's table is a plain white wedge; the diners are small.
- The ice camp's middle is a flat white field.
- The title: the ship and the lettering are both good but the sea under the ship is busy.
