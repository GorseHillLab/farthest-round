import { LANDMARK_BY_ID } from '../src/content/landmarks';
import { newGame, step } from '../src/engine';
import type { Action, BackgroundId, GameSetup, GameState, LogEntry } from '../src/engine';

export function setupOf(founder: BackgroundId = 'mba', cofounders: BackgroundId[] = ['big-tech-engineer', 'sales-leader']): GameSetup {
  return {
    companyName: 'Sample Works',
    founder: { name: 'Pat Founder', background: founder, focus: 'engineering' },
    cofounders: cofounders.map((b, i) => ({ name: `Partner ${i + 1}`, background: b, focus: 'product' as const })),
  };
}

/** A game that has finished shopping and is on the trail. */
export function trailGame(seed = 1, founder: BackgroundId = 'mba', cofounders?: BackgroundId[]): GameState {
  const s = newGame(setupOf(founder, cofounders), seed);
  return step(s, { type: 'finishShopping' }).state;
}

/** Make the next decision for whatever screen is open (a simple, fixed policy). */
export function autoAction(s: GameState): Action {
  switch (s.phase) {
    case 'store':
      return { type: 'finishShopping' };
    case 'trail':
      return { type: 'travel' };
    case 'landmark':
      return { type: 'continue' };
    case 'river':
      return { type: 'cross', method: s.cash > 100000 ? 'vendor' : 'diy' };
    case 'fork': {
      const l = LANDMARK_BY_ID[s.stop!.landmarkId];
      return { type: 'chooseFork', option: l.fork!.find((o) => o.id === 'push-on')?.id ?? l.fork![0].id };
    }
    case 'event':
      return { type: 'chooseEvent', choice: 0 };
    case 'departure':
      return { type: 'counterOffer', offer: 'none' };
    case 'offer':
      return { type: 'acceptOffer' };
    default:
      throw new Error('ended');
  }
}

/** Play with the fixed policy until `until` returns true, the run ends, or `max` steps pass. */
export function autoPlay(start: GameState, until: (s: GameState) => boolean = () => false, max = 2000): { state: GameState; log: LogEntry[] } {
  let s = start;
  const log: LogEntry[] = [];
  for (let i = 0; i < max && s.phase !== 'ended' && !until(s); i++) {
    const r = step(s, autoAction(s));
    s = r.state;
    log.push(...r.log);
  }
  return { state: s, log };
}

/** A copy with fields replaced (the state is plain data). */
export function withState(s: GameState, patch: Partial<GameState>): GameState {
  return { ...structuredClone(s), ...patch };
}
