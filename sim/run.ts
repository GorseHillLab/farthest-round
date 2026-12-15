/**
 * Balance simulator: `npm run sim [-- --runs N --seed S --strategies a,b --check --quiet]`.
 * Plays N runs per strategy, per background and per team size (1 to 5), and prints exit rates,
 * progress, how runs end (by team size), scores, average weeks and departure reasons.
 * `--check` fails when the balance is off: every target is judged per team size, not pooled.
 */
import { BACKGROUNDS } from '../src/content/backgrounds';
import { isCrewEnding, isSuccess } from '../src/engine';
import type { ExitKind } from '../src/engine';
import { playRun, STRATEGIES } from './bots';
import type { RunOutcome } from './bots';
import { T } from '../src/engine/tuning';
import { applyTuning } from './util';

applyTuning(T);

interface Args {
  runs: number;
  seed: number;
  check: boolean;
  quiet: boolean;
  strategies: string[] | null;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { runs: 7, seed: 1, check: false, quiet: false, strategies: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--runs') a.runs = Number(argv[++i]);
    else if (k === '--seed') a.seed = Number(argv[++i]);
    else if (k === '--check') a.check = true;
    else if (k === '--quiet') a.quiet = true;
    else if (k === '--strategies') a.strategies = argv[++i].split(',');
  }
  return a;
}

/** Targets per team size (index 1..5), the numbers the check enforces. See docs/balance.md. */
export const TARGETS = {
  exit: [0, [5, 12], [12, 25], [25, 40], [30, 45], [30, 45]] as [number, number][],
  medianFurthest: [0, 500, 500, 800, 800, 800],
  /** "The end region": the Tow Offer stop (1320) or beyond. */
  endRegion: 1280,
  firstStopWeek: [0, [6, 10], [5, 9], [4, 7], [4, 7], [4, 7]] as [number, number][],
  maxEarlyEnd: 5, // percent of sensible runs that end before week 20
  earlyWeek: 20,
  minCrewHome: 3, // percent, crew-first bot, 3 or more founders
  runWeeks: [60, 105] as [number, number], // median length of a sensible run
  maxStepsPerWeek: 4,
};

const pct = (n: number, d: number): string => (d === 0 ? '  -' : `${((100 * n) / d).toFixed(1)}%`.padStart(6));
const share = (rs: RunOutcome[], f: (r: RunOutcome) => boolean): number => (rs.length === 0 ? 0 : (100 * rs.filter(f).length) / rs.length);
const isMoney = (r: RunOutcome): boolean => isSuccess(r.exit as ExitKind);
const isHome = (r: RunOutcome): boolean => isCrewEnding(r.exit as ExitKind);
const rate = (rs: RunOutcome[]): number => share(rs, isMoney);
const avg = (xs: number[]): number => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length);
const quantile = (xs: number[], p: number): number => {
  const a = [...xs].sort((m, n) => m - n);
  return a.length === 0 ? 0 : a[Math.min(a.length - 1, Math.floor(a.length * p))];
};
const median = (xs: number[]): number => quantile(xs, 0.5);

function tally(items: string[]): string {
  const m = new Map<string, number>();
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(' ');
}

function main(): void {
  const args = parseArgs(process.argv.slice(2));
  const strategies = STRATEGIES.filter((s) => !args.strategies || args.strategies.includes(s.name));
  const all: RunOutcome[] = [];
  let seed = args.seed * 100000;
  for (const strat of strategies) {
    for (const bg of BACKGROUNDS) {
      for (let size = 1; size <= 5; size++) {
        for (let i = 0; i < args.runs; i++) all.push(playRun(bg.id, size, seed++, strat));
      }
    }
  }
  const sensibleNames = new Set(strategies.filter((s) => s.sensible).map((s) => s.name));
  const sensible = all.filter((r) => sensibleNames.has(r.strategy));
  // The money-exit rate is judged on the bots that are willing to sell; crew-first never sells and has its own check.
  const sellers = sensible.filter((r) => r.strategy !== 'crew-first');
  const sizes = [1, 2, 3, 4, 5];

  if (!args.quiet) {
    console.log(`Farthest Round balance: ${all.length} runs (${args.runs} per strategy x background x team size)\n`);
    console.log('Per strategy');
    console.log('strategy        exit%   crew%   score(avg)  weeks  endings');
    for (const strat of strategies) {
      const rs = all.filter((r) => r.strategy === strat.name);
      console.log(
        `${strat.name.padEnd(15)} ${pct(rs.filter(isMoney).length, rs.length)}  ${pct(rs.filter(isHome).length, rs.length)}  ${String(Math.round(avg(rs.map((r) => r.score)))).padStart(10)}  ${avg(rs.map((r) => r.weeks)).toFixed(0).padStart(5)}  ${tally(rs.map((r) => r.exit))}`,
      );
    }

    console.log('\nPer team size (sensible bots: careful, balanced, perk-heavy, hires-early, always-pitches, crew-first)');
    console.log('founders  runs  exit%*  crew%**  furthest(med/p90)  first stop(wk)  ended<wk20  weeks(med)  choices/wk');
    for (const size of sizes) {
      const rs = sensible.filter((r) => r.teamSize === size);
      const sl = sellers.filter((r) => r.teamSize === size);
      const crew = rs.filter((r) => r.strategy === 'crew-first');
      console.log(
        `${String(size).padStart(5)}    ${String(rs.length).padStart(5)} ${pct(sl.filter(isMoney).length, sl.length)}  ${pct(crew.filter(isHome).length, crew.length)}   ${String(Math.round(median(rs.map((r) => r.furthest)))).padStart(8)} /${String(Math.round(quantile(rs.map((r) => r.furthest), 0.9))).padStart(5)}  ${String(median(rs.filter((r) => r.firstStopWeek > 0).map((r) => r.firstStopWeek))).padStart(10)}      ${pct(rs.filter((r) => r.weeks < TARGETS.earlyWeek).length, rs.length)}  ${String(median(rs.map((r) => r.weeks))).padStart(10)}  ${avg(rs.map((r) => r.steps / Math.max(1, r.weeks))).toFixed(2).padStart(8)}`,
      );
    }
    console.log('  * money exits among the five bots that sell; ** "Everyone comes home" among the crew-first bot.');

    console.log('\nHow sensible runs end, by team size (count, median week, median furthest point)');
    for (const size of sizes) {
      const rs = sensible.filter((r) => r.teamSize === size);
      const groups = new Map<string, RunOutcome[]>();
      for (const r of rs) {
        const k = `${r.exit}/${r.cause}`;
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k)!.push(r);
      }
      const parts = [...groups.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `${k} ${v.length} (wk ${median(v.map((r) => r.weeks))}, ${Math.round(median(v.map((r) => r.furthest)))})`);
      console.log(`${size} founder${size > 1 ? 's' : ' '}  ${parts.join('; ')}`);
    }

    console.log('\nAverage score by ending (all bots)');
    for (const kind of ['ipo', 'acquisition', 'ramen-profitable', 'everyone-home', 'zombie', 'shutdown']) {
      const rs = all.filter((r) => r.exit === kind);
      console.log(`${kind.padEnd(17)} ${String(rs.length).padStart(5)} runs  ${String(Math.round(avg(rs.map((r) => r.score)))).padStart(10)}`);
    }
    console.log('\nDeparture reasons per strategy');
    for (const strat of strategies) {
      const rs = all.filter((r) => r.strategy === strat.name);
      console.log(`${strat.name.padEnd(15)} ${tally(rs.flatMap((r) => r.departures))}`);
    }

    console.log('\nPer background (sensible bots, all sizes)');
    console.log('background                          mult  exit%*  crew%   score(avg)  weeks  furthest(med)');
    for (const bg of BACKGROUNDS) {
      const rs = sensible.filter((r) => r.background === bg.id);
      const sl = sellers.filter((r) => r.background === bg.id);
      console.log(
        `${bg.name.slice(0, 36).padEnd(36)} x${bg.multiplier.toFixed(1)}  ${pct(sl.filter(isMoney).length, sl.length)}  ${pct(rs.filter(isHome).length, rs.length)}  ${String(Math.round(avg(rs.map((r) => r.score)))).padStart(10)}  ${avg(rs.map((r) => r.weeks)).toFixed(0).padStart(5)}  ${String(Math.round(median(rs.map((r) => r.furthest)))).padStart(8)}`,
      );
    }
    console.log('\nExit rate by background and team size (sellers)');
    console.log('background'.padEnd(36) + sizes.map((z) => `  ${z}f`.padStart(7)).join(''));
    for (const bg of BACKGROUNDS) {
      console.log(bg.name.slice(0, 36).padEnd(36) + sizes.map((z) => pct(sellers.filter((r) => r.background === bg.id && r.teamSize === z).filter(isMoney).length, sellers.filter((r) => r.background === bg.id && r.teamSize === z).length).padStart(7)).join(''));
    }
    const reckless = all.filter((r) => r.strategy === 'reckless');
    if (reckless.length > 0) console.log(`\nReckless bot: ${share(reckless, (r) => r.weeks < TARGETS.earlyWeek).toFixed(0)}% of runs end before week ${TARGETS.earlyWeek}, ${rate(reckless).toFixed(1)}% money exits.`);
  }

  if (args.check) {
    const fails: string[] = [];
    const inBand = (label: string, v: number, [lo, hi]: [number, number], unit = ''): void => {
      if (v < lo || v > hi) fails.push(`${label}: ${v.toFixed(1)}${unit} is outside ${lo}-${hi}${unit}`);
    };
    if (sensible.length > 0) {
      for (const size of sizes) {
        const label = `${size} founder${size > 1 ? 's' : ''}`;
        const rs = sensible.filter((r) => r.teamSize === size);
        const sl = sellers.filter((r) => r.teamSize === size);
        const med = median(rs.map((r) => r.furthest));
        if (med < TARGETS.medianFurthest[size]) fails.push(`${label}: median furthest point ${Math.round(med)} is under ${TARGETS.medianFurthest[size]}`);
        const p90 = quantile(rs.map((r) => r.furthest), 0.9);
        if (p90 < TARGETS.endRegion) fails.push(`${label}: p90 furthest point ${Math.round(p90)} does not reach the end region (${TARGETS.endRegion})`);
        if (sl.length > 0) inBand(`${label}: money-exit rate`, rate(sl), TARGETS.exit[size], '%');
        inBand(`${label}: median week of the first stop`, median(rs.filter((r) => r.firstStopWeek > 0).map((r) => r.firstStopWeek)), TARGETS.firstStopWeek[size]);
        const early = share(rs, (r) => r.weeks < TARGETS.earlyWeek);
        if (early >= TARGETS.maxEarlyEnd) fails.push(`${label}: ${early.toFixed(1)}% of sensible runs end before week ${TARGETS.earlyWeek} (needs under ${TARGETS.maxEarlyEnd}%)`);
        const steps = avg(rs.map((r) => r.steps / Math.max(1, r.weeks)));
        if (steps > TARGETS.maxStepsPerWeek) fails.push(`${label}: ${steps.toFixed(2)} choices a week is over ${TARGETS.maxStepsPerWeek}`);
      }
      inBand('median length of a sensible run (weeks)', median(sensible.map((r) => r.weeks)), TARGETS.runWeeks);
    }
    for (const bg of BACKGROUNDS) {
      const sl = sellers.filter((x) => x.background === bg.id);
      if (sl.length === 0) continue;
      const r = rate(sl);
      if (r < 5 || r > 60) fails.push(`${bg.name}: exit rate ${r.toFixed(1)}% is outside 5-60%`);
    }
    const reckless = all.filter((r) => r.strategy === 'reckless');
    if (reckless.length > 0) {
      if (rate(reckless) >= 15) fails.push(`reckless: exit rate ${rate(reckless).toFixed(1)}% is not rare (under 15%)`);
      if (share(reckless, (r) => r.weeks < TARGETS.earlyWeek) < 50) fails.push(`reckless: fewer than half of its runs end before week ${TARGETS.earlyWeek}`);
    }
    const crewBot = all.filter((r) => r.strategy === 'crew-first');
    if (crewBot.length > 0) {
      for (const size of [3, 4, 5]) {
        const rs = crewBot.filter((r) => r.teamSize === size);
        const home = share(rs, isHome);
        if (home < TARGETS.minCrewHome || home > 50) fails.push(`crew-first, ${size} founders: "Everyone comes home" rate ${home.toFixed(1)}% is outside ${TARGETS.minCrewHome}-50%`);
      }
    }
    const crewScores = all.filter(isHome).map((r) => r.score);
    const ipoScores = all.filter((r) => r.exit === 'ipo').map((r) => r.score);
    if (crewScores.length > 0 && ipoScores.length > 0 && avg(crewScores) * 1.5 > avg(ipoScores)) fails.push('everyone-home scores too close to a great IPO (needs a clear gap)');
    const unfinished = all.filter((r) => r.exit === 'unfinished').length;
    if (unfinished > 0) fails.push(`${unfinished} runs did not finish`);
    if (fails.length > 0) {
      console.error('\nBALANCE CHECK FAILED');
      for (const f of fails) console.error(' - ' + f);
      process.exit(1);
    }
    console.log('\nBalance check passed.');
  }
}

main();
