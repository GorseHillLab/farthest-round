import { describe, expect, it } from 'vitest';
import { PERKS } from '../src/content';
import { plainText } from '../src/ui/layout';
import type { MenuItem, View } from '../src/ui/layout';
import type { MenuOptions } from '../src/ui/ui';
import { MemoryStorage, SaveStore } from '../src/ui/save';
import { newSession } from '../src/ui/screens/game';
import { perksScreen } from '../src/ui/screens/store';
import { FakeUI } from './fake-ui';
import { trailGame } from './util';

/** Records each menu's options and text, and answers from a fixed list of choices. */
class Recorder extends FakeUI {
  readonly shown: { opts: MenuOptions; text: string }[] = [];
  constructor(private readonly picks: number[]) {
    super(() => undefined);
  }
  override async menu(view: View, items: MenuItem[], opts: MenuOptions = {}): Promise<number> {
    this.shown.push({ opts, text: plainText(view, items) });
    await super.menu(view, items, opts);
    return this.picks[this.shown.length - 1];
  }
}

describe('the morale supplies screen', () => {
  it('after a toggle comes back at once, on the item just changed, and says what changed', async () => {
    const ui = new Recorder([5, 1, PERKS.length]);
    const g = newSession(ui, new SaveStore(new MemoryStorage()), trailGame(3), { startQuarter: 0, founderName: 'Pat' });
    g.state.perks = [];
    await perksScreen(g);
    expect(ui.shown.map((m) => m.opts.initial)).toEqual([0, 5, 1]);
    expect(ui.shown.map((m) => !!m.opts.instant)).toEqual([false, true, true]);
    expect(ui.shown[1].text).toContain('is now ON');
    expect([...g.state.perks].sort()).toEqual([PERKS[1].id, PERKS[5].id].sort());
  });
});
