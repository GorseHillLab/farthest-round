"""Copy chosen browser screenshots into docs/screenshots as small palette PNGs (the game uses eight colours).

    uv run --with pillow python scripts/pick-shots.py /tmp/shots/full /tmp/shots/phone /tmp/shots/tour /tmp/pitches /tmp/verify/gallery.png docs/screenshots

Arguments: the desktop run (browser-run.py), the phone run, the tour (tour.py), the pitches (pitches.py), the gallery picture, the output folder.
Files are found by a glob on their screen title, because the step numbers in the names change as the game does.
"""
import sys
from pathlib import Path

from PIL import Image

full, phone, tour, pitches, gallery, out = (Path(a) for a in sys.argv[1:7])


def find(folder: Path, pattern: str) -> Path | None:
    hits = sorted(folder.glob(pattern))
    return hits[0] if hits else None


CHOSEN = {
    '01-title-desktop': find(full, 'desktop-*-farthest-round-menu.png'),
    '02-recruitment-desktop': find(full, 'desktop-*-wanted-founders*.png'),
    '03-backgrounds-desktop': find(full, 'desktop-*-what-was-your-background-menu.png'),
    '04-store-counter-desktop': find(full, 'desktop-*-outfitting-the-ship-pause.png'),
    '05-store-price-list-desktop': find(full, 'desktop-*-outfitting-the-ship-menu.png'),
    '06-weekly-menu-desktop': find(full, 'desktop-*-year-1-quarter-*-week-menu.png'),
    '07-ship-stores-desktop': find(full, 'desktop-*-the-ship-s-stores-pause.png'),
    '08-voyage-map-desktop': find(full, 'desktop-*-map-of-the-voyage-pause.png'),
    '09-event-desktop': find(tour / 'desktop', 'event-02-*-menu.png'),
    '10-departure-desktop': find(tour / 'desktop', 'departure-*-an-officer-is-thinking-of-leaving-menu.png'),
    '11-river-arrival-desktop': find(tour / 'desktop', 'river-*-the-pre-seed-ice-pause.png'),
    '12-river-choices-desktop': find(tour / 'desktop', 'river-*-the-pre-seed-ice-menu.png'),
    '13-fork-desktop': find(tour / 'desktop', 'fork-*-the-pivot-strait-pause.png'),
    '14-outpost-menu-desktop': find(tour / 'desktop', 'fort-*-the-patron-dinner-menu.png'),
    '15-ship-crushed-desktop': find(tour / 'desktop', 'crushed-*-the-ship-is-crushed-pause.png'),
    '16-investor-pitch-intro-desktop': pitches / 'desktop-investor-1-intro.png',
    '17-investor-pitch-play-desktop': pitches / 'desktop-investor-2-play2.png',
    '18-enterprise-pitch-play-desktop': pitches / 'desktop-enterprise-2-play3.png',
    '19-money-exit-desktop': find(tour / 'desktop', 'ipo-*-planting-the-flag-pause.png'),
    '20-score-desktop': find(tour / 'desktop', 'ipo-*-your-score-pause.png'),
    '21-everyone-comes-home-desktop': find(tour / 'desktop', 'crew-ending-*-everyone-comes-home-pause.png'),
    '22-crew-score-desktop': find(tour / 'desktop', 'crew-ending-*-your-score-pause.png'),
    '23-lessons-desktop': find(tour / 'desktop', 'crew-ending-*-what-the-voyage-taught-you-pause.png'),
    '24-shutdown-desktop': find(tour / 'desktop', 'shutdown-*-lost-in-the-ice-pause.png'),
    '25-weekly-menu-phone': find(phone, 'phone-*-year-1-quarter-*-week-menu.png'),
    '26-background-list-phone': find(phone, 'phone-*-what-was-your-background-menu.png'),
    '27-river-choices-phone': find(tour / 'phone', 'river-*-the-pre-seed-ice-menu.png'),
    '28-investor-pitch-play-phone': pitches / 'phone-investor-2-play2.png',
    '29-enterprise-pitch-play-phone': pitches / 'phone-enterprise-2-play2.png',
    '30-everyone-comes-home-phone': find(tour / 'phone', 'crew-ending-*-everyone-comes-home-pause.png'),
    '31-picture-gallery': gallery,
}
out.mkdir(parents=True, exist_ok=True)
for old in out.glob('*.png'):
    old.unlink()
for name, src in CHOSEN.items():
    if src is None or not src.exists():
        print('missing', name)
        continue
    img = Image.open(src).convert('RGB')
    img.quantize(colors=24, method=Image.Quantize.MEDIANCUT).save(out / f'{name}.png', optimize=True)
    print(name, (out / f'{name}.png').stat().st_size)
