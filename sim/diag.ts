/** Diagnostics: why runs end, by team size. `npx tsx sim/diag.ts [runsPerCell] [seed]` */
import { BACKGROUNDS } from '../src/content/backgrounds';
import { playRun, STRATEGIES } from './bots';
import { T } from '../src/engine/tuning';
import { applyTuning } from './util';

applyTuning(T);

const names = (process.env.BOTS ?? 'careful,balanced,perk-heavy,hires-early,always-pitches,crew-first,reckless').split(',');
const per = Number(process.argv[2] ?? 4);
let seed = Number(process.argv[3] ?? 9) * 100000;
const med = (x: number[]) => {
  const a = [...x].sort((p, q) => p - q);
  return a.length ? a[Math.floor(a.length / 2)] : 0;
};
const q = (x: number[], p: number) => {
  const a = [...x].sort((m, n) => m - n);
  return a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;
};
const all: ReturnType<typeof playRun>[] = [];
for (const n of names) {
  const st = STRATEGIES.find((s) => s.name === n)!;
  for (const bg of BACKGROUNDS) for (let size = 1; size <= 5; size++) for (let i = 0; i < per; i++) { const o = playRun(bg.id, size, seed, st); (o as any).seed = seed++; all.push(o); }
}
for (let size = 1; size <= 5; size++) {
  const rs = all.filter((r) => r.teamSize === size && r.strategy !== 'reckless');
  const ex = rs.filter((r) => ['ipo', 'acquisition', 'ramen-profitable'].includes(r.exit)).length;
  const fs = rs.filter((r) => r.firstStopWeek > 0).map((r) => r.firstStopWeek);
  console.log(
    `size ${size}: n=${rs.length} exit=${((100 * ex) / rs.length).toFixed(1)}% medFurthest=${med(rs.map((r) => r.furthest)).toFixed(0)} p90=${q(rs.map((r) => r.furthest), 0.9).toFixed(0)} firstStop med wk ${med(fs)} (never ${rs.length - fs.length}) before20=${((100 * rs.filter((r) => r.weeks < 20).length) / rs.length).toFixed(1)}% home=${rs.filter((r) => r.exit === 'everyone-home').length} medWeeks=${med(rs.map((r) => r.weeks))}`,
  );
  const m = new Map<string, typeof rs>();
  for (const r of rs) {
    const k = r.exit + '/' + r.cause;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(r);
  }
  for (const [k, v] of [...m.entries()].sort((a, b) => b[1].length - a[1].length))
    console.log(`    ${k.padEnd(34)} ${String(v.length).padStart(4)}  medWeek ${med(v.map((r) => r.weeks))}  medFurthest ${med(v.map((r) => r.furthest)).toFixed(0)}`);
}
const rk = all.filter((r) => r.strategy === 'reckless');
console.log('reckless ended before week 20:', ((100 * rk.filter((r) => r.weeks < 20).length) / rk.length).toFixed(0) + '%');

if (process.argv[4]) for (const r of all.filter((x) => x.exit === 'shutdown' && x.cause === 'out-of-cash' && x.teamSize === Number(process.argv[4])).slice(0, 12)) console.log(r.background, r.teamSize, (r as any).seed, r.strategy, r.weeks, r.furthest.toFixed(0));
const solo = all.filter((r) => r.teamSize === 1 && r.exit === 'shutdown');
const bys = new Map<string, number>();
for (const r of solo) bys.set(r.strategy, (bys.get(r.strategy) ?? 0) + 1);
console.log('solo shutdowns by strategy', [...bys.entries()].join(' '));
// pitch table
const pt = new Map<string, { n: number; qs: number[] }>();
for (const r of all.filter((x) => x.strategy !== 'reckless'))
  for (const p of r.pitches) {
    const k = `${p.round}/${p.outcome}`;
    if (!pt.has(k)) pt.set(k, { n: 0, qs: [] });
    pt.get(k)!.n++;
    pt.get(k)!.qs.push(p.q);
  }
for (const [k, v] of [...pt.entries()].sort()) console.log('pitch', k.padEnd(24), v.n, 'median q', med(v.qs).toFixed(2));
