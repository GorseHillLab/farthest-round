/** Trace one run: `npx tsx sim/trace.ts <background> <size> <seed> <strategy> [every]` */
import { playRun, STRATEGIES } from './bots';
import { T } from '../src/engine/tuning';
import { applyTuning } from './util';
applyTuning(T);
const [bg, size, seed, strat, every] = process.argv.slice(2);
let last = -1;
const r = playRun(bg as never, Number(size), Number(seed), STRATEGIES.find((s) => s.name === strat)!, (s) => {
  if (s.week !== last && s.week % Number(every ?? 5) === 0) {
    last = s.week;
    console.log(`wk ${String(s.week).padStart(3)} trac ${s.traction.toFixed(0).padStart(5)} cash ${String(Math.round(s.cash)).padStart(8)} prod ${s.product.toFixed(0)} debt ${s.techDebt.toFixed(0)} cust ${s.customers.toFixed(1)} ppl ${s.team.filter((p) => p.active).length} mor ${(s.team.reduce((a, p) => a + p.morale, 0) / s.team.length).toFixed(0)} ${s.weather} mk ${Math.round(s.supplies.marketing)} rounds ${s.rounds.length} pitch ${s.lastPitch.investor} ${s.phase}`);
  }
});
console.log(r.exit, r.cause, r.weeks, r.furthest.toFixed(0), r.firstStopWeek);
