/** Plays many voyages through the real screens with a random-ish player, to catch a screen that throws on an unusual state. */
import { describe, expect, it } from 'vitest';
import { EndOfScript, FakeUI } from './fake-ui';
import { MemoryStorage, SaveStore } from '../src/ui/save';
import { runApp } from '../src/ui/screens/title';
import { GAME_TITLE } from '../src/content';
import { mulberry32 } from '../sim/util';

const TITLE = GAME_TITLE.toUpperCase();

describe('the screens never throw, whatever the voyage does', () => {
  it('plays 60 random voyages (all team sizes) from the title screen to an ending', async () => {
    const counts: number[] = [];
    for (let seed = 1; seed <= 60; seed++) {
      const rng = mulberry32(seed * 977);
      const saves = new SaveStore(new MemoryStorage());
      let titles = 0;
      const ui = new FakeUI(({ kind, view, items }, n) => {
        if (kind !== 'menu') return undefined;
        if (view.title === TITLE) {
          titles++;
          if (titles > 1) throw new EndOfScript('back at the title');
          return 0;
        }
        const ok = items.map((it, i) => [it, i] as const).filter(([it]) => !it.disabled && !/Save and leave|Quit/i.test(it.label));
        // mostly keep sailing: the first enabled item on the weekly menu, a random one elsewhere
        if (view.title?.startsWith('Year ') && rng() < 0.85) return ok[0][1];
        void n;
        return ok[Math.floor(rng() * ok.length)][1];
      }, 60000);
      try {
        await runApp({ ui, saves, seed: () => seed });
      } catch (e) {
        if (!(e instanceof EndOfScript)) throw new Error(`seed ${seed}: ${(e as Error).stack}`);
      }
      counts.push(ui.calls);
      expect(ui.calls, `seed ${seed}`).toBeGreaterThan(10);
    }
    expect(Math.max(...counts)).toBeGreaterThan(300);
  });
});
