"""Play both pitch mini-games in a real browser (keyboard on desktop, taps and the on-screen pad on a phone).

    npx tsx scripts/make-saves.ts > /tmp/saves.json
    uv run --with playwright==1.62.0 python scripts/pitches.py --saves /tmp/saves.json --url http://localhost:4173/farthest-round/ --out /tmp/pitches

Opens the "pitch" saved voyage, makes an investor pitch and an enterprise pitch, plays each for its full time, takes a screenshot
every few seconds, and checks that the game comes back to the weekly menu with no page errors.
"""
import argparse
import json
import random
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

VIEWPORTS = {'desktop': {'width': 1280, 'height': 800}, 'phone': {'width': 360, 'height': 740}}
ITEM = re.compile(r'^\s*(\d+)\. (.*)$')


def items(page):
    out = []
    for line in (page.text_content('#live') or '').split('\n'):
        m = ITEM.match(line)
        if m:
            out.append((int(m.group(1)), m.group(2)))
    return out


def choose(page, pattern: str):
    for n, label in items(page):
        if re.search(pattern, label):
            for ch in str(n):
                page.keyboard.press(ch)
            if len(items(page)) >= 10:
                page.keyboard.press('Enter')
            return
    raise SystemExit(f'no menu item matching {pattern!r} in {page.text_content("#live")!r}')


def settle(page):
    """Wait for the typewriter to finish (ENTER during the reveal only completes the text)."""
    try:
        page.wait_for_function("document.getElementById('game')?.dataset.settled !== 'no'", timeout=3000)
    except Exception:
        pass


def kind(page):
    return page.get_attribute('#controls', 'data-kind')


def play(page, out: Path, label: str, taps: bool, rng: random.Random):
    page.wait_for_function("document.querySelector('#controls').dataset.kind === 'pad'")
    page.wait_for_timeout(300)
    page.screenshot(path=str(out / f'{label}-1-intro.png'))
    box = page.query_selector('#game').bounding_box()
    page.keyboard.press('Space')
    shots = 0
    for i in range(400):
        if kind(page) != 'pad':
            break
        r = rng.random()
        if taps and r < 0.5:
            # a tap somewhere on the canvas (CSS pixels): the game must receive logical coordinates
            page.mouse.click(box['x'] + rng.random() * box['width'], box['y'] + rng.random() * box['height'])
        elif r < 0.55:
            page.keyboard.press(rng.choice(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']))
        elif r < 0.85:
            page.keyboard.press(rng.choice(['1', '2', '3', '4', '5']))
        else:
            page.keyboard.press('Space')
        if i in (20, 60, 110) and shots < 3:
            shots += 1
            page.screenshot(path=str(out / f'{label}-2-play{shots}.png'))
        page.wait_for_timeout(220)
    # the result card
    page.wait_for_timeout(300)
    if kind(page) == 'pad':
        page.screenshot(path=str(out / f'{label}-3-result.png'))
        page.keyboard.press('Space')
    page.wait_for_timeout(1200)
    return kind(page)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--url', default='http://localhost:4173/')
    ap.add_argument('--saves', required=True)
    ap.add_argument('--out', default='/tmp/pitches')
    ap.add_argument('--seed', type=int, default=7)
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    data = json.load(open(args.saves))['pitch']
    bad = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for vp in VIEWPORTS:
            ctx = browser.new_context(viewport=VIEWPORTS[vp], has_touch=vp == 'phone', device_scale_factor=2 if vp == 'phone' else 1)
            ctx.add_init_script(f"if (!sessionStorage.getItem('seeded')) {{ localStorage.setItem('farthest-round.save.v1', {json.dumps(json.dumps(data))}); sessionStorage.setItem('seeded', '1'); }}")
            page = ctx.new_page()
            errors: list[str] = []
            requests: list[str] = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('request', lambda r: requests.append(r.url))
            page.goto(args.url)
            page.wait_for_selector('#controls[data-kind]', state='attached')
            page.keyboard.press('1')  # carry on with the saved voyage
            page.wait_for_timeout(300)
            rng = random.Random(args.seed)
            for which, pattern in (('investor', r'^Meet the patrons'), ('enterprise', r'^Sell the rights')):
                page.wait_for_function("document.querySelector('#live').textContent.includes('Sail on')")
                choose(page, r'^Make a pitch')
                page.wait_for_timeout(150)
                choose(page, pattern)
                page.wait_for_timeout(150)
                if 'Which round' in (page.text_content('#live') or ''):
                    choose(page, r'.')
                    page.wait_for_timeout(150)
                settle(page)
                page.keyboard.press('Enter')  # "The room is waiting"
                after = play(page, out, f'{vp}-{which}', vp == 'phone', rng)
                page.wait_for_timeout(300)
                # result screens, then back at the weekly menu
                for _ in range(8):
                    if kind(page) == 'pause':
                        settle(page)
                        page.screenshot(path=str(out / f'{vp}-{which}-4-outcome.png'))
                        page.keyboard.press('Enter')
                        page.wait_for_timeout(200)
                text = page.text_content('#live') or ''
                for _ in range(3):
                    # a good pitch ends in a term sheet: take it, then click through the screens that follow
                    if 'Sail on' in text or not re.search(r'^\d+\. Accept', text, re.M):
                        break
                    choose(page, r'^Accept')
                    page.wait_for_timeout(300)
                    for _ in range(8):
                        if kind(page) == 'pause':
                            settle(page)
                            page.keyboard.press('Enter')
                            page.wait_for_timeout(200)
                    text = page.text_content('#live') or ''
                ok = 'Sail on' in text
                print(f'{vp} {which}: back at the weekly menu = {ok}')
                bad += 0 if ok else 1
            foreign = [u for u in requests if not u.startswith(args.url.rsplit('/', 1)[0]) and not u.startswith('data:')]
            print(f'{vp}: errors={errors} requests outside the page={foreign}')
            bad += len(errors) + len(foreign)
            ctx.close()
        browser.close()
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
