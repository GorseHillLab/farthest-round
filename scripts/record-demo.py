"""Record demo takes of Farthest Round straight from its canvas plus its own Web Audio output, in one MediaRecorder,
so picture and sound share one clock (measured: within one frame). Sound is turned on for the take; the bot from
scripts/browser-run.py plays, pausing on each screen so it can be read.

  uv run --with playwright python scripts/record-demo.py . http://127.0.0.1:PORT/farthest-round/ TAKES_DIR saves.json \
      title:play:32 store:play:18:store ...      # NAME:play:SECONDS[:SAVE]; each take lands in TAKES_DIR/NAME/take.webm
      music:idle:90                              # the title screen left alone: its tune looping, for one soundtrack
Then scripts/cut-demo.py joins the takes into one video.
"""
import base64, importlib.util, json, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO, URL, OUT, SAVES = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), json.load(open(sys.argv[4]))
spec = importlib.util.spec_from_file_location('browser_run', REPO / 'scripts/browser-run.py')
br = importlib.util.module_from_spec(spec); spec.loader.exec_module(br)
VP = {'width': 880, 'height': 616}

TAP = """
localStorage.setItem('farthest-round.sound', 'on');
(() => {
  const connect = AudioNode.prototype.connect;
  window.__chunks = []; window.__t0 = null;
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = connect.call(this, dest, ...rest);
    try {
      const c = this.context;
      if (dest === c.destination) {
        if (!c.__tap) {
          c.__tap = c.createMediaStreamDestination();
          const canvas = document.getElementById('game');
          const v = canvas.captureStream(30).getVideoTracks()[0];
          const ms = new MediaStream([v, c.__tap.stream.getAudioTracks()[0]]);
          const mr = new MediaRecorder(ms, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 12000000, audioBitsPerSecond: 192000 });
          mr.ondataavailable = (e) => e.data.size && window.__chunks.push(e.data);
          mr.start(500); window.__mr = mr; window.__t0 = performance.now();
        }
        connect.call(this, c.__tap);
      }
    } catch (e) { console.error('tap', e); }
    return r;
  };
  window.__now = () => window.__t0 === null ? null : (performance.now() - window.__t0) / 1000;
  window.__stopRec = () => new Promise((res) => {
    if (!window.__mr) return res(null);
    window.__mr.onstop = async () => {
      const u = new Uint8Array(await new Blob(window.__chunks).arrayBuffer());
      let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
      res(btoa(s));
    };
    window.__mr.stop();
  });
})();
"""

class Demo(br.Bot):
    DWELL = {'pause': 1600, 'menu': 1100, 'ask': 800}
    marks = None
    def shot(self, name):
        pass
    def step(self):
        self.settle()
        self.page.wait_for_timeout(self.DWELL.get(self.kind(), 250))
        self.marks.append((self.page.evaluate('window.__now()'), self.kind(), (self.text() or '').split('\n')[0][:60]))
        return super().step()

def run(browser, name, mode, seconds, scenario=None, cofounders=2, background=3):
    d = OUT / name; d.mkdir(parents=True, exist_ok=True)
    ctx = browser.new_context(viewport=VP)
    init = TAP
    if scenario:
        init += f"if (!sessionStorage.getItem('seeded')) {{ localStorage.setItem('farthest-round.save.v1', {json.dumps(json.dumps(SAVES[scenario]))}); sessionStorage.setItem('seeded', '1'); }}"
    ctx.add_init_script(init)
    page = ctx.new_page()
    errors = []; page.on('pageerror', lambda e: errors.append(str(e))); page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(URL); page.wait_for_selector('#controls[data-kind]', state='attached')
    size = page.evaluate("[document.getElementById('game').width, document.getElementById('game').height]")
    page.keyboard.press('Shift')
    marks = []
    if mode == 'idle':
        page.wait_for_timeout(int(seconds * 1000))
    elif mode == 'sync':
        page.wait_for_timeout(1500)
        page.keyboard.press('Enter'); page.wait_for_timeout(2500)   # past the poster to a menu
        for _ in range(6):
            marks.append((page.evaluate('window.__now()'), 'press', 'ArrowDown'))
            page.keyboard.press('ArrowDown'); page.wait_for_timeout(1200)
    else:
        page.wait_for_timeout(4000 if not scenario else 800)
        bot = Demo(page, d, False, name, cofounders, background, True); bot.marks = marks
        end = time.time() + seconds
        while time.time() < end:
            if not bot.step():
                page.wait_for_timeout(4000); break
    data = page.evaluate('window.__stopRec()'); ctx.close()
    if data:
        (d / 'take.webm').write_bytes(base64.b64decode(data))
    (d / 'meta.json').write_text(json.dumps({'size': size, 'errors': errors, 'marks': marks}, indent=1))
    print(name, 'canvas', size, 'bytes', len(data or ''), 'errors', errors[:3], 'marks', len(marks))

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
    for spec_ in sys.argv[5:]:
        name, mode, secs, *rest = spec_.split(':')
        run(browser, name, mode, float(secs), scenario=(rest[0] if rest else None))
    browser.close()
