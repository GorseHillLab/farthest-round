"""Check the sound in a real browser (no speaker needed): the built game in dist/ is served like GitHub Pages does.

    npm run build
    uv run --with playwright==1.62.0 python scripts/audio-check.py

Checks: no AudioContext and no oscillator before a first gesture; the sound is off by default (a key press makes the context but it
stays suspended and silent); M turns sound on, the context runs, notes are booked and the live region says "Sound on"; the choice
survives a reload (on stays on, off stays off) and still creates nothing before a gesture; a desktop shows no buttons and M mutes; on a phone the sound button is shown and a tap turns sound on and off;
no console errors and no requests outside the page's own files.
"""
import functools
import http.server
import shutil
import sys
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent.parent
site = Path(tempfile.mkdtemp())
shutil.copytree(root / 'dist', site / 'farthest-round')
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(site))
handler.log_message = lambda *a, **k: None
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
origin = f'http://127.0.0.1:{server.server_port}'
url = f'{origin}/farthest-round/'

# count every context and oscillator the page makes
SPY = """
window.__ctx = []; window.__osc = 0; window.__src = 0;
const AC = window.AudioContext;
window.AudioContext = class extends AC { constructor(...a) { super(...a); window.__ctx.push(this); } };
const co = AC.prototype.createOscillator;
AC.prototype.createOscillator = function (...a) { window.__osc++; return co.apply(this, a); };
const cb = AC.prototype.createBufferSource;
AC.prototype.createBufferSource = function (...a) { window.__src++; return cb.apply(this, a); };
"""

problems: list[str] = []


def check(ok: bool, what: str) -> None:
    print(('ok   ' if ok else 'FAIL ') + what)
    if not ok:
        problems.append(what)


with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors: list[str] = []
    requests: list[str] = []
    page.on('pageerror', lambda e: errors.append(str(e) + ' ' + str(getattr(e, 'stack', ''))[:400]))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('request', lambda r: requests.append(r.url))
    page.add_init_script(SPY)

    def state() -> dict:
        return page.evaluate("({ctx: window.__ctx.length, state: window.__ctx[0] ? window.__ctx[0].state : null, osc: window.__osc, src: window.__src, store: localStorage.getItem('farthest-round.sound'), pressed: document.getElementById('sound').getAttribute('aria-pressed'), live: document.getElementById('sound-live').textContent})")

    page.goto(url)
    page.wait_for_selector('#controls[data-kind]', state='attached')
    page.wait_for_timeout(1500)
    s = state()
    check(s['ctx'] == 0 and s['osc'] == 0, f'before any gesture: no audio context and no oscillator ({s})')
    check(s['store'] is None and s['pressed'] == 'false', 'sound is off by default')

    # a first gesture that is not M: the context may be made, but the game is silent and the context is not running
    page.keyboard.press('ArrowDown')
    page.wait_for_timeout(700)
    s = state()
    check(s['osc'] == 0 and s['src'] == 0, f'after a first key, still muted: no notes booked ({s})')
    check(s['state'] in (None, 'suspended'), f'the context is not running while muted ({s["state"]})')

    # M turns sound on
    page.keyboard.press('m')
    page.wait_for_timeout(1500)
    s = state()
    check(s['ctx'] == 1 and s['state'] == 'running', f'after M the audio context is running ({s["state"]})')
    check(s['osc'] > 0, f'the title music is playing: {s["osc"]} oscillators booked')
    check(s['live'] == 'Sound on' and s['pressed'] == 'true' and s['store'] == 'on', f'announced and remembered: {s["live"]!r}, {s["store"]}')

    # menu sounds: a key press books a short effect
    before = s['osc']
    page.keyboard.press('ArrowDown')
    page.wait_for_timeout(200)
    check(state()['osc'] > before, 'a menu move makes a sound effect')

    # reload: stays on, nothing before a gesture
    page.reload()
    page.wait_for_selector('#controls[data-kind]', state='attached')
    page.wait_for_timeout(800)
    s = state()
    check(s['pressed'] == 'true' and s['store'] == 'on', 'sound-on survives a reload')
    check(s['ctx'] == 0 and s['osc'] == 0, f'and still nothing before a gesture ({s})')
    page.keyboard.press('ArrowDown')
    page.wait_for_timeout(1500)
    s = state()
    check(s['state'] == 'running' and s['osc'] > 0, 'the first gesture after a reload starts the music')

    # a desktop shows no buttons (they broke the spell): M is the way to mute
    check(not page.is_visible('#sound') and not page.is_visible('#scan'), 'a desktop shows no sound or scanlines button')
    page.keyboard.press('m')
    page.wait_for_timeout(800)
    s = state()
    check(s['live'] == 'Sound off' and s['pressed'] == 'false' and s['store'] == 'off', f'M mutes: {s["live"]!r}')
    check(s['state'] == 'suspended', f'and the context is suspended ({s["state"]})')
    page.reload()
    page.wait_for_selector('#controls[data-kind]', state='attached')
    page.wait_for_timeout(500)
    s = state()
    check(s['pressed'] == 'false' and s['store'] == 'off', 'mute survives a reload')
    page.keyboard.press('ArrowDown')
    page.wait_for_timeout(800)
    check(state()['osc'] == 0, 'and the game stays silent after a gesture')

    # a phone: the sound button is shown, and a tap turns sound on and off
    phone = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    tp = phone.new_page()
    tp.on('pageerror', lambda e: errors.append(str(e)))
    tp.add_init_script(SPY)
    tp.goto(url)
    tp.wait_for_selector('#controls[data-kind]', state='attached')
    tp.wait_for_timeout(800)
    check(tp.is_visible('#sound'), 'a phone shows the sound button')
    phone_state = "({state: window.__ctx[0] ? window.__ctx[0].state : null, live: document.getElementById('sound-live').textContent})"
    tp.tap('#sound')
    tp.wait_for_timeout(1200)
    st = tp.evaluate(phone_state)
    check(st['state'] == 'running' and st['live'] == 'Sound on', f'a tap on it turns sound on ({st})')
    tp.tap('#sound')
    tp.wait_for_timeout(800)
    st = tp.evaluate(phone_state)
    check(st['state'] == 'suspended' and st['live'] == 'Sound off', f'a second tap turns it off ({st})')
    phone.close()

    browser.close()
server.shutdown()

outside = [u for u in requests if not u.startswith(origin + '/farthest-round/')]
check(not outside, f'no requests outside the page itself: {outside}')
check(not errors, f'no console or page errors: {errors}')
print('FAILED' if problems else 'all audio checks passed')
sys.exit(1 if problems else 0)
