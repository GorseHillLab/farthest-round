/** Compare tuning variants quickly: `npx tsx sim/sweep.ts <runsPerCell> "a=1,b=2" "a=3" ...` (each variant is a TUNE string; "" is the current tuning). */
import { BACKGROUNDS } from '../src/content/backgrounds';
import { isCrewEnding, isSuccess } from '../src/engine';
import type { ExitKind } from '../src/engine';
import { T } from '../src/engine/tuning';
import { playRun, STRATEGIES } from './bots';
import { applyTuning } from './util';

const per = Number(process.argv[2]);
const variants = process.argv.slice(3);
const original = JSON.parse(JSON.stringify(T));
const quantile = (xs: number[], p: number): number => {
  const a = [...xs].sort((m, n) => m - n);
  return a.length === 0 ? 0 : a[Math.min(a.length - 1, Math.floor(a.length * p))];
};

for (const v of variants) {
  Object.assign(T, JSON.parse(JSON.stringify(original)));
  process.env.TUNE = v;
  applyTuning(T);
  console.log(`== ${v || '(current)'}`);
  console.log('size  exit%  home%  furthest med/p90  1st stop  <wk20  weeks   no-team%  cash%  zombie%');
  let seed = 100000;
  const pooledWeeks: number[] = [];
  for (let size = 1; size <= 5; size++) {
    const rs = [];
    for (const strat of STRATEGIES.filter((s) => s.sensible)) for (const bg of BACKGROUNDS) for (let i = 0; i < per; i++) rs.push(playRun(bg.id, size, seed++, strat));
    const sell = rs.filter((r) => r.strategy !== 'crew-first');
    const crew = rs.filter((r) => r.strategy === 'crew-first');
    const p = (n: number, d: number) => ((100 * n) / d).toFixed(1).padStart(5);
    pooledWeeks.push(...rs.map((r) => r.weeks));
    console.log(
      `${size}   ${p(sell.filter((r) => isSuccess(r.exit as ExitKind)).length, sell.length)} ${p(crew.filter((r) => isCrewEnding(r.exit as ExitKind)).length, crew.length)}   ${String(Math.round(quantile(rs.map((r) => r.furthest), 0.5))).padStart(5)} /${String(Math.round(quantile(rs.map((r) => r.furthest), 0.9))).padStart(5)}  ${String(quantile(rs.filter((r) => r.firstStopWeek > 0).map((r) => r.firstStopWeek), 0.5)).padStart(6)}  ${p(rs.filter((r) => r.weeks < 20).length, rs.length)} ${String(quantile(rs.map((r) => r.weeks), 0.5)).padStart(6)}   ${p(rs.filter((r) => r.cause === 'no-team').length, rs.length)}  ${p(rs.filter((r) => r.cause === 'out-of-cash').length, rs.length)}  ${p(rs.filter((r) => r.exit === 'zombie').length, rs.length)}`,
    );
  }
  console.log(`pooled median weeks ${quantile(pooledWeeks, 0.5)}`);
}
