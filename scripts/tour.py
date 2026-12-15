"""Screenshot tour: opens saved voyages at interesting moments (see make-saves.ts) on desktop and phone.

    npx tsx scripts/make-saves.ts > /tmp/saves.json
    uv run --with playwright==1.62.0 python scripts/tour.py --saves /tmp/saves.json --out /tmp/shots
"""
import argparse
import importlib.util
import sys
from pathlib import Path

HERE = Path(__file__).parent
spec = importlib.util.spec_from_file_location('browser_run', HERE / 'browser-run.py')
browser_run = importlib.util.module_from_spec(spec)
spec.loader.exec_module(browser_run)

SCENARIOS = ['store', 'pitch', 'fort', 'coworking', 'conference', 'river', 'fork', 'event', 'departure', 'crushed', 'ipo', 'crew-ending', 'shutdown']

ap = argparse.ArgumentParser()
ap.add_argument('--saves', required=True)
ap.add_argument('--out', required=True)
ap.add_argument('--url', default='http://localhost:4173/')
args = ap.parse_args()

failed = 0
for viewport in ('desktop', 'phone'):
    for scenario in SCENARIOS:
        argv = ['browser-run.py', '--url', args.url, '--viewport', viewport, '--out', f'{args.out}/{viewport}', '--saves', args.saves, '--scenario', scenario, '--max-steps', '16']
        if viewport == 'phone':
            argv.append('--taps')
        sys.argv = argv
        failed += browser_run.main()
sys.exit(1 if failed else 0)
