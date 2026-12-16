# Farthest Round: rules for Claude Code sessions in this repo

Farthest Round is a free, open-source (MIT) web game from Gorse Hill Lab: an Oregon Trail-style game about launching a startup, themed as a polar expedition (Shackleton and discovery). Design: `docs/design.md`.
This file is public. It holds no personal details.

## Never copy, never let real data in
- **Our own art and words only.** The game's rules and the order of its screens follow the classic wagon-trail game, but never copy any picture, sprite,
  music, sound, text, name or code from the Oregon Trail or any other game or product. Draw pixel art in code, write every line of text fresh.
- **Invented people and companies only.** No real living person, employer, investor, company, product or place of work in any text, example or test. The one exception is short, factual
  history of the polar expeditions the theme draws on (the Endurance expedition, the ship Discovery): real events and places only as plain facts, and never an invented quote attributed to a real person. Satire aims at
  situations, never at a group of people. Every background is described kindly.
- **No personal names, not even in decisions.** Never write the maintainer's name or quote what they said in any file, doc, test or commit message of this repo. Record decisions as "Decided 12-15: ...".
- No secrets, no personal details, no machine paths, no emails, no tracking, no analytics, no network calls from the game. Saves stay in the browser.

## How we build
- TypeScript, Vite, no UI framework. Game logic is pure (state in, state out) and separate from the screens; all randomness comes from one seeded generator.
- Game content (backgrounds, events, landmarks, advice, epitaphs, prices, lessons) lives in data files under `src/content/`, never inside logic code.
- Tests with Vitest. `npm test`, `npm run typecheck` and `npm run build` must pass before any commit. A bot simulator (`npm run sim`) plays many runs to check balance.
- Fonts: VT323 (OFL) only, bundled; no other web fonts, no CDN, no remote scripts. The font's licence file (`src/ui/fonts/VT323-OFL.txt`) keeps the font author's published copyright line verbatim, because the licence requires it; it is the one allowed exception to the no-email rule.
- Keyboard first (numbers, ENTER, arrows, space) with on-screen buttons for phones; respect reduced motion; sound off by default.

## Leak scan
- Every push to `main` deploys the live site, so `tools/leakscan.py` guards it: home-directory paths, emails (except noreply), secret shapes, committed `.pyc`/`__pycache__`, session links in commit messages, and any term from an optional names file (path in the `LEAKSCAN_NAMES_FILE` environment variable, never in the repo, never printed). It prints rule, file and line only.
- Turn on the pre-push hook once per clone: `git config core.hooksPath .githooks`. Never push with `--no-verify`.
- CI runs the same scan, `npm test` and `npm run typecheck` in the `check` job of `pages.yml`; build and deploy need it, so a hit blocks the deploy.
- Exceptions go in `.leakscan-allow` (`path-glob rule  # reason`). Today it holds only the font licence.

## Commits
- Use the repo's local git identity as set; never change it, and never use another email.
- End each commit message with a `Co-Authored-By:` line. Never add a `Claude-Session:` line or any session link to commits, code or docs.
- Small commits, one change each, tests passing.
