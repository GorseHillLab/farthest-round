"""Copy chosen tour screenshots into docs/screenshots as small palette PNGs (the game uses eight colours).

    uv run --with pillow python scripts/pick-shots.py /tmp/fr-play/full /tmp/fr-play/final docs/screenshots
"""
import sys
from pathlib import Path

from PIL import Image

full, tour, out = (Path(a) for a in sys.argv[1:4])
CHOSEN = {
    '01-title-desktop': full / 'desktop-01-farthest-round-menu.png',
    '02-recruitment-desktop': full / 'desktop-02-officers-wanted-pause.png',
    '03-backgrounds-desktop': full / 'desktop-04-what-was-your-background-menu.png',
    '04-store-counter-desktop': full / 'desktop-09-outfitting-the-ship-pause.png',
    '05-store-price-list-desktop': full / 'desktop-10-outfitting-the-ship-menu.png',
    '06-weekly-menu-desktop': full / 'desktop-21-year-1-quarter-2-spring-week-menu.png',
    '07-ship-stores-desktop': full / 'desktop-22-the-ship-s-stores-pause.png',
    '08-voyage-map-desktop': full / 'desktop-23-map-of-the-voyage-pause.png',
    '09-event-desktop': full / 'desktop-28-a-stranger-finds-a-bug-menu.png',
    '10-departure-desktop': full / 'desktop-44-an-officer-is-thinking-of-leaving-menu.png',
    '11-epitaph-desktop': full / 'desktop-49-epitaph-pause.png',
    '12-river-arrival-desktop': tour / 'desktop/river-02-the-pre-seed-river-pause.png',
    '13-river-choices-desktop': tour / 'desktop/river-03-the-pre-seed-river-menu.png',
    '14-fork-desktop': tour / 'desktop/fork-02-the-pivot-pass-pause.png',
    '15-outpost-menu-desktop': tour / 'desktop/fort-03-demo-day-menu.png',
    '16-pitch-stand-in-desktop': tour / 'desktop/pitch-06-pitch-timing-bar.png',
    '17-term-sheet-desktop': tour / 'desktop/pitch-07-a-term-sheet-menu.png',
    '18-score-desktop': tour / 'desktop/ended-03-your-score-pause.png',
    '19-weekly-menu-phone': full / 'phone-21-year-1-quarter-2-spring-week-menu.png',
    '20-background-list-phone': full / 'phone-04-what-was-your-background-menu.png',
    '21-river-choices-phone': tour / 'phone/river-03-the-pre-seed-river-menu.png',
    '22-score-phone': tour / 'phone/ended-03-your-score-pause.png',
    '23-picture-gallery': full / 'gallery.png',
}
out.mkdir(parents=True, exist_ok=True)
for name, src in CHOSEN.items():
    if not src.exists():
        print('missing', src)
        continue
    img = Image.open(src).convert('RGB')
    img.quantize(colors=24, method=Image.Quantize.MEDIANCUT).save(out / f'{name}.png', optimize=True)
    print(name, (out / f'{name}.png').stat().st_size)
