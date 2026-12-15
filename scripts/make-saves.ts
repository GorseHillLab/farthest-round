/**
 * Builds saved voyages at interesting moments (a river, a fork, an offer, a pitch, an ending) so the browser
 * tour can open them with "Continue a saved voyage". Prints one JSON object: { name: saveData }.
 *
 *   npx tsx scripts/make-saves.ts > /tmp/saves.json
 */
import { LANDMARKS } from '../src/content';
import { T, newGame, step } from '../src/engine';
import type { GameSetup, GameState } from '../src/engine';
import { autoAction, autoPlay, withState } from '../tests/util';

const setup: GameSetup = {
  companyName: 'Longshot',
  founder: { name: 'Alex', background: 'big-tech-engineer' },
  cofounders: [
    { name: 'Noor Hollis', background: 'sales-leader' },
    { name: 'Tomas Dunmore', background: 'product-designer' },
  ],
};

function start(): GameState {
  const s0 = newGame(setup, 11);
  const s1 = step(s0, { type: 'finishShopping' }).state;
  return withState(s1, { cash: 900_000, supplies: { ...s1.supplies, marketing: 40_000, cloud: 20_000, repair: 20_000 } });
}

const meta = { startQuarter: 1, founderName: 'Alex' };
const save = (state: GameState) => ({ state, meta });

/** Boost traction a little each step so the voyage moves along, and keep the company rich. */
function advanceTo(target: (s: GameState) => boolean, from: GameState = start(), max = 3000): GameState {
  let s = from;
  for (let i = 0; i < max && s.phase !== 'ended' && !target(s); i++) {
    if (s.phase === 'trail') s = { ...s, traction: s.traction + 40, cash: Math.max(s.cash, 500_000) };
    s = step(s, autoAction(s)).state;
  }
  return s;
}

const out: Record<string, unknown> = {};
out.store = save(newGame(setup, 11));
out.trail = save(start());
out.river = save(advanceTo((s) => s.phase === 'river'));
out.fork = save(advanceTo((s) => s.phase === 'fork'));
out.fort = save(advanceTo((s) => s.phase === 'landmark' && s.stop?.landmarkId === 'demo-day'));
out.coworking = save(advanceTo((s) => s.phase === 'landmark' && s.stop?.landmarkId === 'coworking-space'));
out.conference = save(advanceTo((s) => s.phase === 'landmark' && s.stop?.landmarkId === 'conference-city'));
const rich = advanceTo((s) => s.traction >= 700 && s.phase === 'trail');
out.pitch = save({ ...rich, supplies: { ...rich.supplies, marketing: 40_000 }, lastPitch: { investor: -99, enterprise: -99 } });
out.event = save(advanceTo((s) => s.phase === 'event'));
out.departure = save(advanceTo((s) => s.phase === 'departure', start(), 6000));
const ended = autoPlay(advanceTo((s) => s.traction >= 1900 && s.phase === 'trail'), () => false, 4000).state;
out.ended = save(ended);


// the quiet hero ending: one step from the far shore, nobody has left, spirits are good
const mains = LANDMARKS.filter((l) => l.at < 2000 && (!l.routes || l.routes.includes('main'))).map((l) => l.id);
const shore = withState(start(), { traction: 1999, week: 90, visited: mains, contractRevenue: 0, product: 30, cash: 50_000 });
for (const p of shore.team) p.morale = 72;
out['crew-ending'] = save(step(shore, { type: 'travel' }).state);
// a money exit: a strong company plants the flag
const strong = withState(shore, { contractRevenue: T.ipoMinRevenueWeekly * 2, product: 80, cash: 9e6 });
out.ipo = save(step(strong, { type: 'travel' }).state);
// a shutdown: the money runs out one week from the far shore
const broke = withState(start(), { traction: 600, week: 40, cash: 200, contractRevenue: 0 });
let lost = broke;
for (let i = 0; i < 40 && lost.phase !== 'ended'; i++) lost = step(lost, autoAction(lost)).state;
out.shutdown = save(lost);
// a voyage just before the Ship Is Crushed, and one in the ice camp
out.crushed = save(advanceTo((s) => s.phase === 'landmark' && s.stop?.landmarkId === 'ship-crushed', start(), 6000));

console.log(JSON.stringify(out));
