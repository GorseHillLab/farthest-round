/**
 * Balance simulator: `npm run sim [-- --runs N --seed S --strategies a,b --check --quiet]`.
 * Plays N runs per strategy, per background and per team size (1 to 5), and prints exit rates,
 * scores, how runs end, average weeks and departure reasons. `--check` fails when the balance is off.
 */
import { BACKGROUNDS } from '../src/content/backgrounds';
import { isCrewEnding, isSuccess } from '../src/engine';
import type { ExitKind } from '../src/engine';
import { playRun, STRATEGIES } from './bots';
import type { RunOutcome } from './bots';

interface Args {
  runs: number;
  seed: number;
  check: boolean;
  quiet: boolean;
  strategies: string[] | null;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { runs: 8, seed: 1, check: false, quiet: false, strategies: null };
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

const pct = (n: number, d: number): string => (d === 0 ? '  -' : `${((100 * n) / d).toFixed(1)}%`.padStart(6));
const rate = (rs: RunOutcome[]): number => (rs.length === 0 ? 0 : (100 * rs.filter((r) => isSuccess(r.exit as ExitKind)).length) / rs.length);
const avg = (xs: number[]): number => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length);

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

  if (!args.quiet) {
    console.log(`Farthest Round balance: ${all.length} runs (${args.runs} per strategy x background x team size)\n`);
    console.log('Per strategy');
    console.log('strategy        exit%   crew%   score(avg)  weeks  endings');
    for (const strat of strategies) {
      const rs = all.filter((r) => r.strategy === strat.name);
      console.log(
        `${strat.name.padEnd(15)} ${pct(rs.filter((r) => isSuccess(r.exit as ExitKind)).length, rs.length)}  ${pct(rs.filter((r) => isCrewEnding(r.exit as ExitKind)).length, rs.length)}  ${String(Math.round(avg(rs.map((r) => r.score)))).padStart(10)}  ${avg(rs.map((r) => r.weeks)).toFixed(0).padStart(5)}  ${tally(rs.map((r) => r.exit))}`,
      );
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
    const sensible = all.filter((r) => strategies.find((s) => s.name === r.strategy)!.sensible);
    console.log('\nPer background (sensible bots)');
    console.log('background                          mult  exit%   score(avg)  weeks');
    for (const bg of BACKGROUNDS) {
      const rs = sensible.filter((r) => r.background === bg.id);
      console.log(
        `${bg.name.slice(0, 36).padEnd(36)} x${bg.multiplier.toFixed(1)}  ${pct(rs.filter((r) => isSuccess(r.exit as ExitKind)).length, rs.length)}  ${String(Math.round(avg(rs.map((r) => r.score)))).padStart(10)}  ${avg(rs.map((r) => r.weeks)).toFixed(0).padStart(5)}`,
      );
    }
    console.log('\nPer team size (sensible bots)');
    for (let size = 1; size <= 5; size++) {
      const rs = sensible.filter((r) => r.teamSize === size);
      console.log(`${size} founder${size > 1 ? 's' : ' '}   exit ${pct(rs.filter((r) => isSuccess(r.exit as ExitKind)).length, rs.length)}`);
    }
    console.log('\nHow sensible runs end: ' + tally(sensible.map((r) => `${r.exit}/${r.cause}`)));
  }

  if (args.check) {
    const fails: string[] = [];
    for (const strat of strategies.filter((s) => s.sensible)) {
      const r = rate(all.filter((x) => x.strategy === strat.name));
      if (r < 15 || r > 40) fails.push(`${strat.name}: exit rate ${r.toFixed(1)}% is outside 15-40%`);
    }
    const sensible = all.filter((r) => strategies.find((s) => s.name === r.strategy)!.sensible);
    for (const bg of BACKGROUNDS) {
      const r = rate(sensible.filter((x) => x.background === bg.id));
      if (r < 5 || r > 60) fails.push(`${bg.name}: exit rate ${r.toFixed(1)}% is outside 5-60%`);
    }
    const reckless = all.filter((r) => r.strategy === 'reckless');
    if (reckless.length > 0 && rate(reckless) >= 15) fails.push(`reckless: exit rate ${rate(reckless).toFixed(1)}% is not rare (under 15%)`);
    const crewBot = all.filter((r) => r.strategy === 'crew-first');
    if (crewBot.length > 0) {
      const crewRate = (100 * crewBot.filter((r) => isCrewEnding(r.exit as ExitKind)).length) / crewBot.length;
      if (crewRate < 4 || crewRate > 50) fails.push(`crew-first: "Everyone comes home" rate ${crewRate.toFixed(1)}% is outside 4-50%`);
    }
    const crewScores = all.filter((r) => isCrewEnding(r.exit as ExitKind)).map((r) => r.score);
    const ipoScores = all.filter((r) => r.exit === 'ipo').map((r) => r.score);
    if (crewScores.length > 0 && ipoScores.length > 0 && avg(crewScores) * 1.5 > avg(ipoScores)) fails.push('everyone-home scores too close to a great IPO (needs a clear gap)');
    const unfinished =all.filter((r) => r.exit === 'unfinished').length;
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
