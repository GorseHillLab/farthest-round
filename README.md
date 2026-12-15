# Farthest Round

A free, open-source web game from Gorse Hill Lab. You launch a startup as if it were a polar expedition: the voyage south is the company's life, the ship's stores are your cash, the crew is your team, and the ice is the funding market. The name is a pun on "Farthest South" (the polar record chase) and the funding round.

You pick a founder background and your cofounders, shop for supplies and morale perks, and set out on a voyage of about a hundred weeks. Each week you choose a work pace and a burn rate (rations); you raise money and sell contracts in two pitch mini-games, cross ice that stands for funding gaps and regulation, stop at patron dinners, whaling stations and lecture circuits, and try not to lose people to burnout, bigger ships or rival expeditions. Nobody dies in this game: people leave.

There are several endings. Planting the flag (IPO), being taken in tow (acquired) and wintering at a self-sufficient harbour (profitable) are money exits. The quiet hero ending is **Everyone comes home**: you miss the big exit, but every officer and crew member who sailed is still aboard and in good heart. At the end the game tells you, in plain startup terms, what the voyage taught you.

Every screen shows the expedition word and says plainly what it means in startup terms (for example "Half rations: burn $6,400 a week"). The game's rules and the order of its screens follow the classic wagon-trail game; every picture and every word is our own.

Status: complete and playable in the browser. See `docs/design.md`, `docs/engine.md`, `docs/ui.md` and `docs/balance.md`. MIT licence.

```
npm install
npm run dev      # play at http://localhost:5173/
npm test         # unit tests, including scripted full voyages through the screens
npm run build    # dist/ works from any sub-path
npm run sim -- --check   # the bots play many voyages to check the balance
npm run audio:render     # WAV previews of every track and sound effect in audio-previews/ (not committed)
```

Keys: number keys choose, ENTER continues, arrows move, ESC goes back. On a phone, tap the buttons under the picture. Sound is off until you press M or the Sound button (the music is synthesised in the browser: chiptune arrangements of public-domain sea shanties; see `docs/audio.md`). On an iPhone the silent switch on the side can mute browser audio: flip it off if you hear nothing. Saves stay in your browser; the game makes no network requests.

The font is VT323 (SIL Open Font License), bundled in `src/ui/fonts/`.

It deploys to GitHub Pages from `.github/workflows/pages.yml` and is meant to live at gorsehilllab.com/farthest-round/.
