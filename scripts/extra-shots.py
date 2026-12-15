"""Screenshots of the screens a voyage does not pass through: "Learn about the voyage", the ship's log and the picture gallery.

    uv run --with playwright==1.62.0 python scripts/extra-shots.py --url http://localhost:4173/farthest-round/ --out /tmp/shots/extra
"""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright

SETTLED = "document.getElementById('game')?.dataset.settled !== 'no'"

ap = argparse.ArgumentParser()
ap.add_argument('--url', default='http://localhost:4173/')
ap.add_argument('--out', required=True)
args = ap.parse_args()
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch()
    for vp, size in (('desktop', {'width': 1280, 'height': 800}), ('phone', {'width': 360, 'height': 740})):
        page = browser.new_page(viewport=size, device_scale_factor=2 if vp == 'phone' else 1, has_touch=vp == 'phone')
        page.goto(args.url)
        page.wait_for_selector('#controls[data-kind="menu"]', state='attached')
        page.wait_for_function(SETTLED)
        page.screenshot(path=str(out / f'{vp}-title.png'))
        page.keyboard.press('2')  # learn about the voyage
        for n in range(3):
            page.wait_for_timeout(200)
            page.wait_for_function(SETTLED)
            page.screenshot(path=str(out / f'{vp}-history-{n + 1}.png'))
            page.keyboard.press('Enter')
        for _ in range(60):
            if 'Begin the voyage' in (page.text_content('#live') or ''):
                break
            page.wait_for_function(SETTLED)
            page.keyboard.press('Enter')
            page.wait_for_timeout(150)
        page.wait_for_function(SETTLED)
        page.keyboard.press('3')  # the ship's log
        page.wait_for_timeout(200)
        page.wait_for_function(SETTLED)
        page.screenshot(path=str(out / f'{vp}-ships-log.png'))
        page.close()
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.goto(args.url + '#gallery')
    page.wait_for_timeout(800)
    page.screenshot(path=str(out / 'gallery.png'), full_page=True)
    browser.close()
print('done')
