"""Build the README pictures from sharp canvas captures (scripts/readme-capture.py): every picture is the game's own
pixels scaled up three times, the title loop ends in a pixel dissolve so it repeats without a jump, and the play
button is drawn in the game's own font (src/ui/font.ts) and colours.

  uv run --with pillow python scripts/readme-art.py CAPTURES_DIR docs/media
"""
import random, re, sys
from pathlib import Path
from PIL import Image

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parent.parent
X = 3  # the game draws 280 x 192 and the page shows it three times bigger
STILLS = ['outfitting', 'map', 'ice', 'pitch', 'flag', 'home']
COLOURS = {'black': (0, 0, 0), 'white': (255, 255, 255), 'ice': (159, 227, 255), 'deepBlue': (29, 63, 191), 'amber': (255, 201, 60)}


def up(im: Image.Image) -> Image.Image:
    return im.resize((im.width * X, im.height * X), Image.NEAREST)


for name in STILLS:
    up(Image.open(SRC / f'{name}.png').convert('RGB')).save(OUT / f'{name}.png', optimize=True)

# the title picture: 4 seconds at 20 frames a second; the last 15 frames dissolve, pixel by pixel, into the first
frames = [Image.open(f).convert('RGB') for f in sorted(SRC.glob('banner-*.png'))]
LOOP, FADE = 80, 15
rng = random.Random(7)
order = [rng.random() for _ in range(frames[0].width * frames[0].height)]
out = []
for k in range(LOOP):
    if k < FADE:
        late, early = list(frames[k + LOOP].get_flattened_data()), list(frames[k].get_flattened_data())
        cut = (k + 1) / (FADE + 1)
        im = Image.new('RGB', frames[0].size)
        im.putdata([e if r < cut else l for e, l, r in zip(early, late, order)])
    else:
        im = frames[k]
    out.append(up(im).quantize(colors=16, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
out[0].save(OUT / 'title.gif', save_all=True, append_images=out[1:], duration=50, loop=0, optimize=True, disposal=1)

# the play button, in the game's font
table = {}
for m in re.finditer(r"^\s*(?:'(.)'|\"(.)\"|([A-Za-z0-9$_]+)):\s*'([.# ]+)'", (ROOT / 'src/ui/font.ts').read_text(), re.M):
    key = m.group(1) or m.group(2) or m.group(3)
    if len(key) == 1:
        table[key] = m.group(4).split(' ')


def label(text: str, ink: str, paper: str, border: str, pad: int = 4) -> Image.Image:
    w, h = len(text) * 7 - 1 + pad * 2 + 2, 8 + pad * 2
    im = Image.new('RGB', (w, h), COLOURS[paper])
    px = im.load()
    for x in range(w):
        px[x, 0] = px[x, h - 1] = COLOURS[border]
    for y in range(h):
        px[0, y] = px[w - 1, y] = COLOURS[border]
    for i, ch in enumerate(text):
        rows = table.get(ch) or table.get(ch.upper()) or table[' ']
        for y, row in enumerate(rows):
            for x, c in enumerate(row):
                if c == '#':
                    px[1 + pad + i * 7 + x, pad + y] = COLOURS[ink]
    return up(im)


label('> PLAY IN YOUR BROWSER', 'amber', 'deepBlue', 'white').save(OUT / 'play.png', optimize=True)
label('> WATCH THE VOYAGE, WITH SHANTIES', 'ice', 'black', 'ice').save(OUT / 'watch.png', optimize=True)
for f in sorted(OUT.iterdir()):
    print(f.name, f.stat().st_size)
