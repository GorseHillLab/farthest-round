/** Drives the real screens with a scripted UI (no browser): a full voyage from the title screen to an ending. */
import { describe, expect, it } from 'vitest';
import { FakeUI, EndOfScript } from './fake-ui';
import { trailGame, withState } from './util';
import type { Policy } from './fake-ui';
import { MemoryStorage, SaveStore } from '../src/ui/save';
import { runApp } from '../src/ui/screens/title';
import { TXT } from '../src/ui/text';
import { GAME_TITLE } from '../src/content';

const TITLE = GAME_TITLE.toUpperCase();

const idx = (items: { label: string }[], re: RegExp): number => items.findIndex((it) => re.test(it.label));

/** A simple player: buys a little, sails on, takes the first sensible choice everywhere, visits each side menu once. */
function player(opts: { cofounders: number; stopAfterTitle?: number }): Policy {
  const seen = new Set<string>();
  let titleVisits = 0;
  return ({ kind, view, items }) => {
    if (kind !== 'menu') return undefined;
    const title = view.title ?? '';
    if (title === TITLE) {
      titleVisits++;
      if (titleVisits > 1) throw new EndOfScript('back at the title');
      return 0; // begin
    }
    if (title === TXT.setup.teamTitle) return opts.cofounders;
    if (title === TXT.save.resumeTitle) return 0;
    if (title === TXT.store.title) {
      const sail = idx(items, /Set sail|Done shopping/);
      for (const [i, it] of items.entries()) {
        if (/^(Sledge|Coal|Cameras)/.test(it.label) && !seen.has(it.label)) {
          seen.add(it.label);
          return i;
        }
      }
      return sail;
    }
    const buy = idx(items, /^Buy$/);
    if (buy === 0 && items.length === 3) return 0;
    const sail = idx(items, new RegExp('^' + TXT.trail.travel + '$'));
    if (sail >= 0) {
      for (const [key, label] of [
        ['stores', TXT.trail.stores],
        ['map', TXT.trail.map],
        ['pace', TXT.trail.pace],
        ['rations', TXT.trail.rations],
        ['perks', TXT.trail.perks],
        ['talk', TXT.trail.talk],
        ['pitch', TXT.trail.pitch],
      ] as const) {
        if (!seen.has(key)) {
          seen.add(key);
          const i = idx(items, new RegExp('^' + label.replace(/[()]/g, '.')));
          if (i >= 0) return i;
        }
      }
      return sail;
    }
    const back = idx(items, new RegExp('^' + TXT.back + '$'));
    if (title === TXT.store.perksTitle) return idx(items, /^Done/);
    if (back >= 0 && ([TXT.paceTitle, TXT.rationsTitle, TXT.talk.title, TXT.pitch.title] as string[]).includes(title)) return back;
    const cont = idx(items, new RegExp('^' + TXT.stop.continue));
    if (cont >= 0) return cont;
    const hire = idx(items, /^Offer a bonus|Wish them well/);
    if (hire >= 0) return idx(items, /Wish them well/);
    const accept = idx(items, /^Accept$/);
    if (accept >= 0) return accept;
    if (items.some((i) => /Jump the floes/.test(i.label))) return idx(items, /Hire a pilot/) >= 0 ? idx(items, /Hire a pilot/) : 0;
    const fork = idx(items, /Take the offer/);
    if (fork >= 0) return fork;
    return items.findIndex((i) => !i.disabled);
  };
}

describe('the screens, driven without a browser', () => {
  it('plays from the title screen to an ending, every screen fitting the grid', async () => {
    const saves = new SaveStore(new MemoryStorage());
    const ui = new FakeUI(player({ cofounders: 2 }));
    await expect(runApp({ ui, saves, seed: () => 5 })).rejects.toBeInstanceOf(EndOfScript);
    expect(saves.log().length).toBe(1); // the voyage ended and went into the ship's log
    expect(saves.hasSave()).toBe(false);
    const rec = saves.log()[0];
    expect(rec.company).toBe(TXT.setup.defaultShip);
    expect(rec.epitaph.length).toBeGreaterThan(5);
    // the main screens were all shown
    for (const t of [TXT.store.title, TXT.map.title, TXT.trail.statusTitle, TXT.end.scoreTitle, TXT.end.lessonsTitle, TXT.end.epitaphTitle]) {
      expect(ui.titles.has(t), t).toBe(true);
    }
  });

  it('plays a solo founder too, and saves after every step so the voyage can be resumed', async () => {
    const storage = new MemoryStorage();
    const saves = new SaveStore(storage);
    const stop = new FakeUI((shown, n) => {
      if (n > 120) throw new EndOfScript('pause the voyage');
      return player({ cofounders: 0 })(shown, n);
    });
    await expect(runApp({ ui: stop, saves, seed: () => 9 })).rejects.toBeInstanceOf(EndOfScript);
    const saved = saves.load();
    expect(saved).not.toBeNull();
    expect(saved!.state.phase).not.toBe('ended');

    // a fresh session offers the saved voyage and carries on to the end
    const resumed = player({ cofounders: 0, stopAfterTitle: 1 });
    const ui2 = new FakeUI((shown, n) => {
      if (shown.view.title === TITLE) throw new EndOfScript('back at the title');
      return resumed(shown, n);
    });
    await expect(runApp({ ui: ui2, saves: new SaveStore(storage), seed: () => 9 })).rejects.toBeInstanceOf(EndOfScript);
    expect(ui2.titles.has(TXT.save.resumeTitle)).toBe(true);
    expect(saves.log().length).toBe(1);
  });

  it('makes a pitch through the mini-game door with sane parameters', async () => {
    const storage = new MemoryStorage();
    const saves = new SaveStore(storage);
    const s0 = trailGame(3);
    const state = withState(s0, { traction: 725, week: 20, supplies: { ...s0.supplies, marketing: 40_000 }, cash: 300_000 });
    saves.write({ state, meta: { startQuarter: 0, founderName: 'Pat' } });
    const base = player({ cofounders: 1 });
    const ui: FakeUI = new FakeUI((shown, n) => {
      if (shown.kind === 'menu' && idx(shown.items, new RegExp('^' + TXT.trail.travel + '$')) >= 0) {
        if (ui.pitches.length > 0) throw new EndOfScript('pitched');
        return idx(shown.items, new RegExp('^' + TXT.trail.pitch));
      }
      if (shown.kind === 'menu' && shown.view.title === TXT.pitch.title) return 0;
      return base(shown, n);
    });
    await expect(runApp({ ui, saves, seed: () => 21 })).rejects.toBeInstanceOf(EndOfScript);
    expect(ui.pitches.length).toBe(1);
    const p = ui.pitches[0];
    expect(p.kind).toBe('investor');
    expect(p.skill).toBeGreaterThanOrEqual(0);
    expect(p.skill).toBeLessThanOrEqual(1);
    expect(p.seconds).toBeGreaterThanOrEqual(30);
    expect(p.seconds).toBeLessThanOrEqual(45);
    expect(['open', 'steady', 'heavy', 'winter']).toContain(p.conditions);
    // the result went into the saved state (an offer or a pass), never back to an unchanged week
    expect(saves.load()!.state.week).toBeGreaterThan(20);
  });
});
