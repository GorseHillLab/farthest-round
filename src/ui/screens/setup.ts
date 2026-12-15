/** The setup flow: recruitment text, backgrounds, cofounders, equity, the ship's name, the departure quarter. */
import { BACKGROUNDS, FIRST_NAMES, LAST_NAMES, SKILL_DISPLAY, WANTED_AD } from '../../content';
import { SKILL_IDS } from '../../engine';
import type { Background, GameSetup, PersonSetup } from '../../engine';
import { nameOf, withPlain } from '../display';
import { bar, kv, money, padLeft, padRight, pct1 } from '../format';
import type { Line } from '../layout';
import type { Meta } from '../save';
import { TXT } from '../text';
import type { UI } from '../ui';

const S = TXT.setup;

/** The table for one background: cash, multiplier, network, the five skills, the quirk. */
export function backgroundDetail(bg: Background): Line[] {
  const lines: Line[] = [bg.description, ''];
  lines.push(kv(S.startingCash, money(bg.startingCash), 'amber'));
  lines.push(kv(S.multiplier, `x${bg.multiplier}`, 'green'));
  lines.push(kv(S.network, `${bar(bg.network, 5, 5)} ${bg.network}`, 'white'));
  for (const id of SKILL_IDS) lines.push(kv(SKILL_DISPLAY[id].name, `${bar(bg.skills[id], 5, 5)} ${bg.skills[id]}`, 'white'));
  lines.push('');
  lines.push({ text: bg.quirk, color: 'orange' });
  return lines;
}

/** One row of the side-by-side comparison, at most 40 columns. */
export function compareRow(bg: Background): string {
  const skills = SKILL_IDS.map((id) => (bg.skills[id] >= 10 ? '9' : String(bg.skills[id]))).join(' ');
  const cash = bg.startingCash >= 1000 ? `${Math.round(bg.startingCash / 1000)}K` : String(bg.startingCash);
  return `${padRight(nameOf(bg), 17)} ${padLeft(cash, 4)} ${padLeft('x' + bg.multiplier, 4)} ${skills}`;
}

export const COMPARE_HEAD = `${padRight(S.compareName, 17)} ${padLeft(S.compareCash, 4)} ${padLeft(S.compareMult, 4)} ${SKILL_IDS.map((id) => TXT.skillShort[id]).join(' ')}`;

async function chooseBackground(ui: UI, who: string): Promise<PersonSetup['background'] & string> {
  for (;;) {
    const labels = [...BACKGROUNDS.map(nameOf), S.compare];
    const i = await ui.menu({ title: S.chooseBackground, body: [who] }, labels.map((label) => ({ label })), { initial: 0 });
    if (i === BACKGROUNDS.length) {
      await ui.pause({ title: S.compareTitle, body: [{ text: COMPARE_HEAD, color: 'ice' }, ...BACKGROUNDS.map((b) => compareRow(b)), '', ...SKILL_IDS.map((id) => `${TXT.skillShort[id]} ${SKILL_DISPLAY[id].name} (${SKILL_DISPLAY[id].plain})`)] });
      continue;
    }
    const bg = BACKGROUNDS[i];
    const c = await ui.menu({ title: nameOf(bg), body: backgroundDetail(bg) }, [{ label: S.beThis(nameOf(bg)) }, { label: S.seeList }], { cancel: 1 });
    if (c === 0) return bg.id;
  }
}

async function personSetup(ui: UI, who: string, name: string): Promise<PersonSetup> {
  const background = await chooseBackground(ui, who);
  const bg = BACKGROUNDS.find((b) => b.id === background)!;
  const person: PersonSetup = { name, background };
  if (bg.pickFocus) {
    const f = await ui.menu({ title: S.focusAsk, body: [] }, [{ label: withPlain(SKILL_DISPLAY.engineering) }, { label: withPlain(SKILL_DISPLAY.product) }]);
    person.focus = f === 0 ? 'engineering' : 'product';
  }
  return person;
}

/** Walk the player through the whole setup. Returns the game setup and the UI-only extras. */
export async function runSetup(ui: UI, seed: number): Promise<{ setup: GameSetup; meta: Meta }> {
  await ui.pause({ title: WANTED_AD.headline, art: 'quay', body: [...WANTED_AD.lines, '', { text: WANTED_AD.apply, color: 'amber' }] });
  const founderName = (await ui.ask({ body: [] }, { label: S.yourName, initial: S.defaultFounder, maxLength: 20 })) || S.defaultFounder;
  const founder = await personSetup(ui, S.whoAreYou, founderName);

  const n = await ui.menu(
    { title: S.teamTitle, body: [S.howManyCofounders] },
    [{ label: S.cofounderNone }, ...[1, 2, 3, 4].map((k) => ({ label: S.cofounderN(k) }))],
  );
  const cofounders: PersonSetup[] = [];
  for (let k = 1; k <= n; k++) {
    const name = (await ui.ask({ body: [] }, { label: S.cofounderName(k), initial: `${FIRST_NAMES[(seed + k * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(seed + k * 5) % LAST_NAMES.length]}`, maxLength: 20 })) || S.officer(k);
    cofounders.push(await personSetup(ui, S.cofounderIntro(k), name));
  }

  let equitySplit: number[] | undefined;
  if (n > 0) {
    const e = await ui.menu({ title: S.equityIntro, body: [] }, [{ label: S.equityEven }, { label: S.equityCustom }]);
    if (e === 1) equitySplit = await askEquity(ui, [founder, ...cofounders]);
  }

  const company = (await ui.ask({ body: [] }, { label: S.shipAsk, initial: S.defaultShip, maxLength: 22 })) || S.defaultShip;
  const q = await ui.menu({ title: S.quarterIntro, body: [] }, S.quarters.map((label) => ({ label })));

  const setup: GameSetup = { companyName: company, founder, cofounders, equitySplit };
  const even = 100 / (cofounders.length + 1);
  const shares = equitySplit ?? Array.from({ length: cofounders.length + 1 }, () => even);
  const lines: Line[] = [{ text: S.shipLine(company), color: 'amber' }, ''];
  [founder, ...cofounders].forEach((p, i) => {
    const bg = BACKGROUNDS.find((b) => b.id === p.background)!;
    lines.push(`${p.name}, ${nameOf(bg)}: ${pct1(shares[i])}`);
  });
  await ui.pause({ title: S.summaryTitle, body: lines });
  return { setup, meta: { startQuarter: q, founderName } };
}

/** Ask for each officer's share; the last takes what is left. Falls back to an even split on bad input. */
async function askEquity(ui: UI, people: PersonSetup[]): Promise<number[] | undefined> {
  const shares: number[] = [];
  let left = 100;
  for (let i = 0; i < people.length - 1; i++) {
    const v = Number(await ui.ask({ body: [] }, { label: S.equityAsk(people[i].name, Math.round(left)), initial: String(Math.round(left / (people.length - i))), numeric: true, maxLength: 3 }));
    const rest = people.length - 1 - i;
    if (!(v > 0) || v > left - rest) {
      await ui.pause({ body: [S.equityBad] });
      return undefined;
    }
    shares.push(v);
    left -= v;
  }
  shares.push(left);
  return shares;
}
