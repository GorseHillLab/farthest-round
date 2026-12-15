"""Copy chosen browser screenshots into docs/screenshots as small palette PNGs (the game uses eight colours).

    uv run --with pillow python scripts/pick-shots.py /tmp/shots/full /tmp/shots/phone /tmp/shots/tour /tmp/pitches /tmp/shots/extra docs/screenshots

Arguments: the desktop run (browser-run.py), the phone run, the tour (tour.py), the pitches (pitches.py), the extra shots (extra-shots.py), the output folder.
Files are found by a glob on their screen title, because the step numbers in the names change as the game does.
"""
import sys
from pathlib import Path

from PIL import Image

full, phone, tour, pitches, extra, out = (Path(a) for a in sys.argv[1:7])


def find(folder: Path, pattern: str) -> Path | None:
    hits = sorted(folder.glob(pattern))
    return hits[0] if hits else None


D = tour / 'desktop'
P = tour / 'phone'
CHOSEN = {
    '01-title-desktop': extra / 'desktop-title.png',
    '02-recruitment-desktop': find(full, 'desktop-*-wanted-founders*.png'),
    '03-background-list-desktop': find(full, 'desktop-*-what-was-your-background-menu.png'),
    '04-background-detail-desktop': find(full, 'desktop-*-venture-capitalist-s-kid-menu.png'),
    '05-cofounders-desktop': find(full, 'desktop-*-your-officers-menu.png'),
    '06-store-counter-desktop': find(full, 'desktop-*-outfitting-the-ship-pause.png'),
    '07-store-price-list-desktop': find(full, 'desktop-*-outfitting-the-ship-menu.png'),
    '08-perks-desktop': find(full, 'desktop-*-morale-supplies-menu.png'),
    '09-weekly-travel-desktop': find(full, 'desktop-*-year-1-quarter-*-week-menu.png'),
    '10-voyage-map-desktop': find(full, 'desktop-*-map-of-the-voyage-pause.png'),
    '11-event-desktop': find(full, 'desktop-*-the-demo-sinks-in-front-of-a-buyer-menu.png') or find(D, 'event-02-*-menu.png'),
    '12-departure-desktop': find(D, 'departure-*-an-officer-is-thinking-of-leaving-menu.png'),
    '13-epitaph-of-a-departure-desktop': find(D, 'departure-*-parting-words-pause.png'),
    '14-river-arrival-desktop': find(D, 'river-*-the-pre-seed-ice-pause.png'),
    '15-river-choices-desktop': find(D, 'river-*-the-pre-seed-ice-menu.png'),
    '16-fork-desktop': find(D, 'fork-*-the-pivot-strait-menu.png'),
    '17-outpost-patron-dinner-desktop': find(D, 'fort-*-the-patron-dinner-pause.png'),
    '18-outpost-whaling-station-desktop': find(D, 'coworking-*-the-whaling-station-pause.png'),
    '19-outpost-lecture-circuit-desktop': find(D, 'conference-*-the-lecture-circuit-menu.png'),
    '20-ship-crushed-desktop': find(D, 'crushed-*-the-ship-is-crushed-pause.png'),
    '21-investor-pitch-intro-desktop': pitches / 'desktop-investor-1-intro.png',
    '22-investor-pitch-play-desktop': pitches / 'desktop-investor-2-play2.png',
    '23-enterprise-pitch-play-desktop': pitches / 'desktop-enterprise-2-play3.png',
    '24-offer-desktop': find(full, 'desktop-*-a-well-meaning-old-hand-wants-shares-men*.png'),
    '25-money-exit-desktop': find(D, 'ipo-*-planting-the-flag-pause.png'),
    '26-score-desktop': find(D, 'ipo-*-your-score-pause.png'),
    '27-everyone-comes-home-desktop': find(D, 'crew-ending-*-everyone-comes-home-pause.png'),
    '28-lessons-desktop': find(D, 'crew-ending-*-what-the-voyage-taught-you-pause.png'),
    '29-history-desktop': extra / 'desktop-history-2.png',
    '30-ships-log-desktop': extra / 'desktop-ships-log.png',
    '31-title-phone': extra / 'phone-title.png',
    '32-weekly-travel-phone': find(phone, 'phone-*-year-1-quarter-*-week-menu.png'),
    '33-river-choices-phone': find(P, 'river-*-the-pre-seed-ice-menu.png'),
    '34-event-phone': find(P, 'event-02-*-menu.png'),
    '35-investor-pitch-play-phone': pitches / 'phone-investor-2-play2.png',
    '36-everyone-comes-home-phone': find(P, 'crew-ending-*-everyone-comes-home-pause.png'),
    '37-picture-gallery': extra / 'gallery.png',
}
out.mkdir(parents=True, exist_ok=True)
for old in out.glob('*.png'):
    old.unlink()
for name, src in CHOSEN.items():
    if src is None or not src.exists():
        print('missing', name)
        continue
    img = Image.open(src).convert('RGB')
    if name.endswith('gallery') and img.height > 2400:
        img = img.crop((0, 0, img.width, 2400))
    img.quantize(colors=24, method=Image.Quantize.MEDIANCUT).save(out / f'{name}.png', optimize=True)
    print(name, (out / f'{name}.png').stat().st_size)
