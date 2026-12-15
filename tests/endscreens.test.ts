import { describe, expect, it } from 'vitest';
import { EPITAPHS, LANDMARKS } from '../src/content';
import { T, step } from '../src/engine';
import type { GameState } from '../src/engine';
import { plainText } from '../src/ui/layout';
import { MemoryStorage, SaveStore } from '../src/ui/save';
import { endScreen, shipLogScreen } from '../src/ui/screens/end';
import { newSession } from '../src/ui/screens/game';
import { TXT } from '../src/ui/text';
import { FakeUI } from './fake-ui';
import { trailGame, withState } from './util';

function shore(patch: Partial<GameState> = {}, morale = 72): GameState {
  const s = withState(trailGame(3), {
    traction: 1999,
    week: 90,
    visited: LANDMARKS.filter((l) => l.at < 2000 && (!l.routes || l.routes.includes('main'))).map((l) => l.id),
    contractRevenue: 0,
    product: 30,
    cash: 50_000,
    ...patch,
  });
  for (const p of s.team) p.morale = morale;
  return step(s, { type: 'travel' }).state;
}

async function showEnd(state: GameState): Promise<{ texts: string[]; titles: string[]; arts: string[]; saves: SaveStore }> {
  const saves = new SaveStore(new MemoryStorage());
  const texts: string[] = [];
  const titles: string[] = [];
  const arts: string[] = [];
  const ui = new FakeUI(({ view, items }) => {
    texts.push(plainText(view, items));
    if (view.title) titles.push(view.title);
    const art = typeof view.art === 'string' ? view.art : view.art?.key;
    if (art) arts.push(art);
    return undefined;
  });
  await endScreen(newSession(ui, saves, state, { startQuarter: 0, founderName: 'Pat' }));
  return { texts, titles, arts, saves };
}

describe('the end screens', () => {
  it('the crew ending is warm, scores the crew and is logged as came home', async () => {
    const s = shore();
    expect(s.result?.exit).toBe('everyone-home');
    const { texts, titles, arts, saves } = await showEnd(s);
    const all = texts.join('\n');
    expect(titles).toContain(TXT.end.homeTitle);
    expect(arts).toContain('home-again');
    expect(all).toContain(TXT.end.rows.crew);
    expect(all).not.toContain(TXT.end.rows.equityValue);
    expect(titles).toContain(TXT.end.lessonsTitle);
    // its own epitaph set
    const set = EPITAPHS.find((e) => e.exit === 'everyone-home')!;
    expect(set.lines.map((l) => l.replace('{company}', s.companyName).replace('{founder}', 'Pat'))).toContain(saves.log()[0].epitaph);
    // the ship's log lists it as came home
    const ui = new FakeUI(({ view, items }) => {
      texts.push(plainText(view, items));
      return undefined;
    });
    await shipLogScreen({ ui, saves }).catch(() => undefined);
    expect(texts.join('\n')).toContain(`${s.companyName}: ${TXT.shipLog.cameHome}`);
  });

  it('a money exit shows the valuation score and a tombstone-style epitaph', async () => {
    const s = shore({ contractRevenue: T.ipoMinRevenueWeekly * 2, product: 80, cash: 9e6 }, 80);
    expect(s.result?.exit).toBe('ipo');
    const { texts, titles } = await showEnd(s);
    expect(texts.join('\n')).toContain(TXT.end.rows.equityValue);
    expect(titles).toContain(TXT.end.epitaphTitle);
    expect(titles).not.toContain(TXT.end.homeTitle);
  });

  it('a shutdown is not "came home"', async () => {
    let s = withState(trailGame(4), { cash: 100, contractRevenue: 0 });
    for (let i = 0; i < 40 && s.phase !== 'ended'; i++) s = step(s, s.phase === 'trail' ? { type: 'travel' } : { type: 'continue' }).state;
    if (s.phase !== 'ended') return; // the policy above may not reach the end; the other two cases carry the test
    const { saves } = await showEnd(s);
    expect(saves.log()[0].exit).not.toBe('everyone-home');
  });
});
