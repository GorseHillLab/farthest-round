"""Sharp README pictures of Farthest Round: the canvas read back at its own 280 x 192 pixels, never from a video.

Serve a build (npm run build, then any static server with dist/ at /farthest-round/), make the saves with
`npx tsx scripts/make-saves.ts > saves.json`, then:
  uv run --with playwright python scripts/readme-capture.py . http://127.0.0.1:PORT/farthest-round/ CAPTURES_DIR saves.json [name ...]
and build the pictures with scripts/readme-art.py.
"""
import base64, importlib.util, json, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO, URL, OUT, SAVES = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), json.load(open(sys.argv[4]))
OUT.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location('browser_run', REPO / 'scripts/browser-run.py')
br = importlib.util.module_from_spec(spec); spec.loader.exec_module(br)
GRAB = """(h) => { const c = document.getElementById('game'); const o = document.createElement('canvas'); o.width = 280; o.height = h;
  const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width, c.height * h / 192, 0, 0, 280, h);
  return o.toDataURL('image/png').split(',')[1]; }"""

class Quiet(br.Bot):
    def shot(self, name): pass

def save(page, name, h=192):
    (OUT / f'{name}.png').write_bytes(base64.b64decode(page.evaluate(GRAB, h)))

ONLY = sys.argv[5:]
WANT = [('store', r'^Outfitting the ship', 'pause', 'outfitting'), ('trail', r'^Map of the voyage', 'pause', 'map'),
        ('river', r'^The Pre-seed Ice', 'pause', 'ice'), ('pitch', r'.*', 'pad', 'pitch'),
        ('ipo', r'^Planting the Flag', 'pause', 'flag'), ('crew-ending', r'^Everyone comes home', 'pause', 'home'),
        ('event', r'^The Roaring Forties', 'pause', 'forties'), ('fort', r'.*', 'pause', 'fort')]

with sync_playwright() as p:
    b = p.chromium.launch()
    for scen, pat, kind, name in WANT:
        if ONLY and name not in ONLY: continue
        ctx = b.new_context(viewport={'width': 880, 'height': 616})
        ctx.add_init_script(f"if (!sessionStorage.getItem('seeded')) {{ localStorage.setItem('farthest-round.save.v1', {json.dumps(json.dumps(SAVES[scen]))}); sessionStorage.setItem('seeded', '1'); }}")
        page = ctx.new_page(); page.goto(URL); page.wait_for_selector('#controls[data-kind]', state='attached')
        bot = Quiet(page, OUT, False, scen, 2, 3, True); got = False
        for _ in range(40):
            bot.settle()
            title = (bot.text() or '').split('\n')[0]
            if bot.kind() == kind and re.search(pat, title) and bot.steps > 0:
                if kind == 'pad':
                    page.keyboard.press('Space'); page.wait_for_timeout(2600)
                    page.keyboard.press('ArrowRight'); page.wait_for_timeout(500)
                else:
                    page.wait_for_timeout(600)
                save(page, name); got = True; break
            if not bot.step(): break
        print(name, 'saved' if got else 'NOT FOUND', title[:40])
        ctx.close()
    if ONLY: b.close(); sys.exit(0)
    # the title picture, animated: 20 frames a second for five seconds, top 100 rows only
    ctx = b.new_context(viewport={'width': 880, 'height': 616}); page = ctx.new_page(); page.goto(URL)
    page.wait_for_selector('#controls[data-kind]', state='attached'); page.wait_for_timeout(2500)
    save(page, 'title')
    t0 = time.time()
    for i in range(100):
        save(page, f'banner-{i:03d}', 100)
        time.sleep(max(0, t0 + (i + 1) * 0.05 - time.time()))
    print('banner frames in', round(time.time() - t0, 2), 's')
    b.close()
