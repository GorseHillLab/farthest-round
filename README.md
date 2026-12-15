<p align="center">
  <a href="https://gorsehilllab.com/farthest-round/"><img src="docs/media/title.gif" width="840" alt="The Farthest Round title screen: the words FARTHEST ROUND in gold pixel letters over a green and violet aurora, and a three-masted ship under full sail on a dark blue sea"></a>
</p>

<p align="center"><b>Launch a startup the way they chased the Farthest South.</b><br>
A free, open-source game for your browser: no install, no account, no ads.</p>

<p align="center">
  <a href="https://gorsehilllab.com/farthest-round/"><img src="docs/media/play.png" width="474" alt="Play in your browser"></a>
</p>

<p align="center"><sub>Public test version &nbsp;·&nbsp; plays on a computer or a phone &nbsp;·&nbsp; MIT licence</sub></p>

<p align="center"><img src="docs/media/watch.png" width="690" alt="Watch the voyage, with shanties"></p>

https://github.com/user-attachments/assets/16a75dac-addf-42b4-ad43-4b91f4f4d416

<p align="center"><sub>Turn the sound up: the tune is Spanish Ladies, from the title screen, one of the game&#39;s chiptune arrangements of public-domain sea shanties.</sub></p>

## The voyage

You launch a startup as if it were a polar expedition. The voyage south is the company's life, the ship's stores are your cash, the crew is your team, and the ice is the funding market. The name is a pun on "Farthest South" (the old polar record chase) and the funding round.

You pick a founder background and your cofounders, shop for supplies and morale perks, and set out on a voyage of about a hundred weeks. Each week you choose a work pace and a burn rate (rations). You raise money and sell contracts in two pitch mini-games, cross ice that stands for funding gaps and regulation, stop at patron dinners, whaling stations and lecture circuits, and try not to lose people to burnout, bigger ships or rival expeditions. Nobody dies in this game: people leave.

<table>
  <tr>
    <td width="50%"><img src="docs/media/outfitting.png" alt="Outfitting the ship: a shopkeeper behind a counter of shelves full of supplies"><br><sub><b>Outfitting the ship.</b> What you do not spend is your runway: cash in the hold.</sub></td>
    <td width="50%"><img src="docs/media/map.png" alt="Map of the voyage: a dotted course from home port across a blue sea, with the list of stops below"><br><sub><b>The map.</b> About a hundred weeks from home port to the far shore.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/ice.png" alt="The Pre-seed Ice: explorers on a broken ice field under white mountains"><br><sub><b>The Pre-seed Ice.</b> Runway is short before the first real round. How will you cross?</sub></td>
    <td><img src="docs/media/pitch.png" alt="The pitch mini-game: investors' questions drop toward four answer boxes, Numbers, Market, Team and Edge, above a row of patrons"><br><sub><b>Meet the patrons.</b> Answer each question before it drifts away.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/media/flag.png" alt="Planting the Flag: a lone explorer beside a flag on the ice at sunset"><br><sub><b>Planting the flag.</b> The company goes public.</sub></td>
    <td><img src="docs/media/home.png" alt="Everyone comes home: the ship in harbour under a Welcome Home banner at sunset"><br><sub><b>Everyone comes home.</b> No big exit, but the whole crew is still aboard.</sub></td>
  </tr>
</table>

Every screen shows the expedition word and says plainly what it means in startup terms, for example "Half rations: burn $6,400 a week".

| On the voyage | In your company |
|---|---|
| The ship's stores | Cash |
| The crew and your officers | Your team and your cofounders |
| Rations: full, half or quarter | Burn rate: lavish, normal or lean |
| Pace: steady, forced march, death march | How hard the company pushes |
| The ice | The funding market and regulation |
| Meet the patrons | Pitch investors |
| Sell the rights | Sell to enterprise customers |
| Took a berth on a bigger ship | Left for a big company |

## Endings

There are several. Planting the flag (an IPO), being taken in tow (acquired) and wintering at a self-sufficient harbour (profitable) are the money exits. The quiet hero ending is **Everyone comes home**: you miss the big exit, but every officer and crew member who sailed is still aboard and in good heart. At the end the game tells you, in plain startup terms, what the voyage taught you.

## How to play

Open **[gorsehilllab.com/farthest-round](https://gorsehilllab.com/farthest-round/)** in any current browser.

- **Keys:** number keys choose, ENTER continues, arrows move, ESC goes back.
- **On a phone:** tap the buttons under the picture.
- **Sound** is off until you turn it on: press M, or tap the Sound button on a phone.
- **Saves** stay in your browser. The game makes no network requests.

This is a test version: the balance and the words are still being tuned.

## How it's made

Every picture is drawn in code at 280 by 192 pixels, and every letter on the screen is the game's own 7 by 8 bitmap font. The music and sound effects are synthesised in the browser as it plays (see `docs/audio.md`). The game's rules and the order of its screens follow the classic wagon-trail game; every picture and every word is our own.

Design notes are in `docs/design.md`, `docs/engine.md`, `docs/ui.md` and `docs/balance.md`.

```
npm install
npm run dev              # play at http://localhost:5173/
npm test                 # unit tests, including scripted full voyages through the screens
npm run build            # dist/ works from any sub-path
npm run sim -- --check   # the bots play many voyages to check the balance
npm run audio:render     # WAV previews of every track and sound effect in audio-previews/ (not committed)
```

The README pictures come from `scripts/readme-capture.py` and `scripts/readme-art.py`, and the demo video from `scripts/record-demo.py` and `scripts/cut-demo.py`. The site deploys to GitHub Pages from `.github/workflows/pages.yml`.

The hidden screen-reader text and the no-script note use VT323 (SIL Open Font License), bundled in `src/ui/fonts/`. The code is under the MIT licence.

---

<p align="center">
  <a href="https://gorsehilllab.com"><img src="https://github.com/GorseHillLab/.github/raw/main/brand/gorse-hill-lab-logo-512.png" width="48" alt="Gorse Hill Lab logo"></a><br>
  <sub>A <a href="https://gorsehilllab.com">Gorse Hill Lab</a> game</sub>
</p>
