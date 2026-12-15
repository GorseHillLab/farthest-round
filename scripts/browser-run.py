"""Play a full scripted voyage in a real browser and take screenshots of the main screens.

Usage (after `npm run build`, with `dist/` served, for example `python3 -m http.server 4173 -d dist`):

    uv run --with playwright==1.62.0 python scripts/browser-run.py --url http://localhost:4173/ \
        --viewport desktop --out /tmp/shots

The bot reads the hidden live region (the screen as text) and the on-screen buttons, so it plays the game the
way a keyboard user or a screen reader user would. `--taps` uses the on-screen buttons instead of the keyboard.
"""
import argparse
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

VIEWPORTS = {'desktop': {'width': 1280, 'height': 800}, 'phone': {'width': 360, 'height': 740}}
ITEM = re.compile(r'^\s*(\d+)\. (.*)$')
BUY = {'Sledge set': 2, 'Tents and bunks': 2, 'Coal': 6, 'Cameras and flags': 4, "Carpenter's spares": 3}


class Bot:
    def __init__(self, page, out: Path, taps: bool, label: str, cofounders: int = 0, background: int = 3, lean: bool = True):
        self.page, self.out, self.taps, self.label = page, out, taps, label
        self.background, self.lean = background, lean
        self.cofounders = cofounders
        self.trace = False
        self.seen: set[str] = set()
        self.last_title = ''
        self.steps = 0
        self.trail_visits = 0
        self.last_item = ''
        self.done_once: set[str] = set()
        self.errors: list[str] = []

    # --- reading the screen
    def kind(self) -> str:
        return self.page.get_attribute('#controls', 'data-kind') or 'none'

    def text(self) -> str:
        return self.page.text_content('#live') or ''

    def items(self, text: str):
        out = []
        for line in text.split('\n'):
            m = ITEM.match(line)
            if m:
                out.append((int(m.group(1)), m.group(2)))
        return out

    # --- acting
    def enter(self):
        if self.taps:
            btn = self.page.query_selector('#controls button')
            if btn:
                btn.click()
                return
        self.page.keyboard.press('Enter')

    def choose(self, n: int, count: int = 0):
        if self.taps:
            btn = self.page.query_selector(f'#controls button[data-choice="{n}"]')
            if btn and btn.is_enabled():
                btn.click()
                return
        for ch in str(n):
            self.page.keyboard.press(ch)
        if count >= 10:
            self.page.keyboard.press('Enter')  # long menus wait for a possible second digit

    def shot(self, name: str):
        safe = re.sub(r'[^a-z0-9]+', '-', re.sub(r'week \d+', 'week', name.lower())).strip('-')[:40]
        if safe and safe not in self.seen:
            self.seen.add(safe)
            self.settle()
            self.page.screenshot(path=str(self.out / f'{self.label}-{len(self.seen):02d}-{safe}.png'))

    def settle(self):
        """Wait for the typewriter and the picture wipe to finish, so the screenshot shows the whole screen."""
        try:
            self.page.wait_for_function("document.getElementById('game')?.dataset.settled !== 'no'", timeout=3000)
        except Exception:
            pass
        self.page.wait_for_timeout(60)

    def find(self, items, pattern: str):
        for n, label in items:
            if re.search(pattern, label) and '(not available)' not in label:
                return n
        return None

    def once(self, key: str) -> bool:
        if key in self.done_once:
            return False
        self.done_once.add(key)
        return True

    # --- policy
    def menu(self, text: str):
        items = self.items(text)
        title = text.split('\n')[0]
        first = lambda: next((n for n, label in items if '(not available)' not in label), 1)
        if 'Begin the voyage' in text:
            return self.find(items, 'Begin the voyage')
        if 'What was your background' in text:
            return self.background
        if self.find(items, r'^Choose: '):
            return self.find(items, r'^Choose: ')
        if 'How many cofounders' in text:
            return self.cofounders + 1
        if 'How will the ship be owned' in text:
            return 1
        if 'In which quarter' in text:
            return 2
        if title == 'Outfitting the ship':
            for n, label in items:
                for name in BUY:
                    if label.startswith(name) and self.once('buy-' + name):
                        self.last_item = name
                        return n
            return self.find(items, 'Set sail|Done shopping')
        if items and re.match(r'^Buy$', items[0][1]):
            return 1
        if self.find(items, r'^Sail on$'):
            return self.trail(items)
        if title == 'Morale supplies':
            return self.find(items, '^Done')
        if title == 'Change rations' and self.lean and self.once('lean'):
            return self.find(items, '^Quarter rations')
        if title in ('Change pace', 'Change rations'):
            return self.find(items, '^Go back')
        if self.find(items, r'^Sail on from here'):
            return self.stop(items)
        if title == 'Make a pitch':
            return self.pitch(items)
        if title in ('The company',) or title.startswith('Take on crew'):
            return self.find(items, '^Go back')
        if self.find(items, r'Jump the floes'):
            return self.find(items, r'Hire a pilot') or self.find(items, r'Rig sledges') or 1
        if 'Which way will you go' in text:
            return self.find(items, r'Take the tow') or self.find(items, r'Push on|Stay|Keep|Winter') or first()
        if 'What will you do?' in text:
            return first()
        if self.find(items, 'Wish them well'):
            return self.find(items, 'Wish them well')
        if self.find(items, r'^Accept$'):
            return self.find(items, r'^Accept$')
        if 'Which round' in text:
            return 1
        if self.find(items, r'^Go back'):
            return self.find(items, r'^Go back')
        return first()

    def trail(self, items):
        self.trail_visits += 1
        if self.label == 'pitch' and self.once('forced-pitch') and self.find(items, 'Make a pitch'):
            return self.find(items, 'Make a pitch')
        for key, pat in [('stores', "ship's stores"), ('map', r'map$'), ('pace', 'Change pace'), ('rations', 'Change rations'), ('perks', 'Morale perks'), ('talk', 'Talk to crew')]:
            if self.once('trail-' + key):
                n = self.find(items, pat)
                if n:
                    return n
        week_hint = self.trail_visits
        if week_hint > 10 and week_hint % 7 == 0 and self.find(items, 'Make a pitch'):
            return self.find(items, 'Make a pitch')
        if week_hint == 20 and self.find(items, 'Hire crew'):
            return self.find(items, 'Hire crew')
        return self.find(items, r'^Sail on$')

    def stop(self, items):
        n = self.find(items, r"^Sign the patrons|^Dine with|^Rehearse|^Rent a hut|^Read the notice|^Share a pipe|^Hire a stall|^Seek intro")
        if n and self.once('fort-' + str(self.steps // 40)):
            return n
        n = self.find(items, r"^Hear a mentor")
        if n:
            return n
        return self.find(items, r'^Sail on from here')

    def pitch(self, items):
        if 'Which round' in self.text():
            return 1
        if 'Meet the patrons: ' not in self.text():
            n = self.find(items, r'^Meet the patrons')
            if n:
                return n
        return self.find(items, '^Go back')

    def step(self) -> bool:
        self.steps += 1
        kind = self.kind()
        text = self.text()
        title = text.split('\n')[0] if text else ''
        self.last_title = title
        self.shot(f'{title} {kind}')
        if self.trace:
            print(self.steps, kind, repr(text[:90]))
        if kind == 'pause':
            self.enter()
        elif kind == 'ask':
            if self.taps:
                self.page.click('#controls button[type=submit]')
            else:
                self.page.keyboard.press('Enter')
        elif kind == 'menu':
            n = self.menu(text)
            self.choose(n or 1, len(self.items(text)))
        elif kind == 'pad':
            self.page.wait_for_timeout(500)
            self.shot('pitch-timing-bar')
            for _ in range(12):
                if self.kind() != 'pad':
                    break
                self.page.keyboard.press('Space')
                self.page.wait_for_timeout(450)
        else:
            self.page.wait_for_timeout(50)
        self.page.wait_for_timeout(25)
        return 'Your voyage is now' not in text


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://localhost:4173/')
    ap.add_argument('--viewport', choices=list(VIEWPORTS), default='desktop')
    ap.add_argument('--out', default='shots')
    ap.add_argument('--taps', action='store_true')
    ap.add_argument('--cofounders', type=int, default=0)
    ap.add_argument('--background', type=int, default=3, help='menu number of the founder background')
    ap.add_argument('--no-lean', action='store_true')
    ap.add_argument('--reduced', action='store_true', help='emulate prefers-reduced-motion')
    ap.add_argument('--trace', action='store_true', help='print each screen the bot sees')
    ap.add_argument('--saves', help='JSON from scripts/make-saves.ts')
    ap.add_argument('--scenario', help='name inside --saves to open with Continue')
    ap.add_argument('--max-steps', type=int, default=4000)
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport=VIEWPORTS[args.viewport], has_touch=args.viewport == 'phone', device_scale_factor=2 if args.viewport == 'phone' else 1, reduced_motion='reduce' if args.reduced else 'no-preference')
        if args.saves and args.scenario:
            import json
            data = json.load(open(args.saves))[args.scenario]
            ctx.add_init_script(f"if (!sessionStorage.getItem('seeded')) {{ localStorage.setItem('farthest-round.save.v1', {json.dumps(json.dumps(data))}); sessionStorage.setItem('seeded', '1'); }}")
        page = ctx.new_page()
        errors: list[str] = []
        where = {'step': 0, 'title': ''}
        page.on('pageerror', lambda e: errors.append(f"{e} (after step {where['step']}, screen {where['title']!r}) {getattr(e, 'stack', '')}"))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(args.url)
        page.wait_for_selector('#controls[data-kind]', state='attached')
        bot = Bot(page, out, args.taps, args.scenario or args.viewport, args.cofounders, args.background, not args.no_lean)
        bot.trace = args.trace
        ended = False
        while bot.steps < args.max_steps:
            where['step'], where['title'] = bot.steps, bot.last_title
            if not bot.step():
                ended = True
                break
        bot.shot('final')
        # after the end: the ship's log should have our voyage
        page.wait_for_timeout(100)
        print(f'steps={bot.steps} ended={ended} screens={len(bot.seen)} errors={errors}')
        browser.close()
        if args.scenario:
            return 0 if not errors else 1
        return 0 if ended and not errors else 1


if __name__ == '__main__':
    sys.exit(main())
