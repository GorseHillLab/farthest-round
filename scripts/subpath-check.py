"""Serve dist/ under a sub-folder (like GitHub Pages does) and load it in a real browser.

    npm run build
    uv run --with playwright==1.62.0 python scripts/subpath-check.py

Checks that the page, its script, its stylesheet and the bundled VT323 font all load from /farthest-round/, that VT323 really is the
font in use, that nothing else is requested (no network calls other than the page's own files) and that the title screen appears.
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

requests: list[str] = []
failed: list[str] = []
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.on('request', lambda r: requests.append(r.url))
    page.on('requestfailed', lambda r: failed.append(r.url))
    errors: list[str] = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'{origin}/farthest-round/')
    page.wait_for_selector('#controls[data-kind]', state='attached')
    page.wait_for_timeout(500)
    text = page.text_content('#live') or ''
    font_ok = page.evaluate("document.fonts.check('16px VT323') && [...document.fonts].some(f => f.family.includes('VT323') && f.status === 'loaded')")
    browser.close()
server.shutdown()

outside = [u for u in requests if not u.startswith(f'{origin}/farthest-round/')]
fonts = [u for u in requests if u.endswith('.woff2')]
print('requests:', *requests, sep='\n  ')
ok = not outside and not failed and not errors and font_ok and bool(fonts) and 'FARTHEST ROUND' in text
print(f'outside the sub-path: {outside}; failed: {failed}; page errors: {errors}; VT323 loaded: {font_ok}; title screen: {"FARTHEST ROUND" in text}')
sys.exit(0 if ok else 1)
