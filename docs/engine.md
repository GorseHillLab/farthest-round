# Engine guide (for the screens and the content writer)

The engine is pure TypeScript in `src/engine/`; data is in `src/content/`. Everything the screens need is exported from `src/engine/index.ts`; the types are in `src/engine/types.ts`.

## How a screen drives the game
1. `newGame(setup, seed)` returns a `GameState` in phase `store`.
2. Show a screen by `state.phase`: `store`, `trail`, `landmark`, `river`, `fork`, `event`, `departure`, `offer`, `ended`.
3. Call `step(state, action)`. It returns `{ state, log }`: the new state and a structured log (`LogEntry[]`) of what happened. An illegal action returns the same state and a `rejected` entry. `availableActions(state)` lists the action types allowed in the phase.
4. Save with `serialize(state)` (plain JSON), resume with `deserialize(text)`. The generator's state is inside the state, so a resumed game continues exactly.

## Useful read-only helpers
`moneyOf`, `weeklyCosts`, `calendar`, `healthWord`, `teamSkills`, `nextLandmark`, `distanceToNext`, `riverOptions` (cost and failure chance of the four options), `fortOptions`, `availableRounds`, `canPitch`, `hireFee`, `hireChance`, `itemPrice`, `eligibleEvents`, `computeScore`. Items, perks, backgrounds, landmarks and advice are plain arrays in `src/content/`.

## The two pitch mini-games
The mini-game decides a `performance` from 0 to 1 and calls `resolvePitch(state, kind, performance, round?)` (the same as `step` with a `pitch` action). `kind` is `investor` (with a `round`, see `availableRounds`) or `enterprise`. The engine combines the performance with skills, product, traction, network, weather and capacity limits. It costs marketing budget and a week. An investor pitch ends in phase `offer` (accept, decline or negotiate once) or a pass; an enterprise pitch is a contract, a pilot or a stall.

## How to write an event (no logic changes needed)
Append a `GameEvent` to `src/content/events.ts` (the header comment there is the full recipe):
```ts
{
  id: 'server-outage',            // unique kebab-case
  title: 'The servers fall over',
  text: 'At 3 a.m. the dashboard turns red.',
  lesson: 'One plain line: why it matters.',
  weight: 1,                      // 1 = ordinary, 0.3 = rare
  cooldownWeeks: 14,              // omit: fires at most once per run
  conditions: [{ stat: 'week', op: '>=', value: 8 }],            // ALL must hold
  weightMods: [{ when: [{ stat: 'cloud', op: '<=', value: 0 }], mult: 2 }],
  choices: [
    { label: 'Fix it properly', text: 'Result text.', effects: [{ type: 'cost', amount: 6000 }] },
    { label: 'Patch it', text: 'You patch it.',
      gamble: { chance: 0.55, skill: 'engineering', skillStep: 0.06,
                win: { text: '...', effects: [] }, lose: { text: '...', effects: [] } } },
  ],
}
```
Conditions: `{ stat, op, value }`, `{ weather: [...] }`, `{ flag, set }`, `{ route }`. Effects: `cash`, `cost` (repair fund first), `morale`, `friction`, `traction`, `product`, `techDebt`, `customers`, `reputation`, `marketing`, `weather`, `flag`, `weeks`, `departure`, `dilute`, `modifier`, `openHiring`, `exit`. A landmark can force an event with `forceEvent`. `tests/core.test.ts` checks that every event has two or three choices and a lesson.

## Words for the screens: `src/content/display.ts`
Internal ids stay (`crunch`, `funding-winter`, `lean`, `big-company`). The screens never hardcode a name: they read `PACE_DISPLAY`, `BURN_DISPLAY` (rations), `WEATHER_DISPLAY`, `HEALTH_DISPLAY`, `DEPARTURE_DISPLAY` (with a `line` using `{name}`), `EXIT_DISPLAY`, `SKILL_DISPLAY`, `SUPPLY_DISPLAY` / `STORE_CATEGORY_DISPLAY`, `STOP_KIND_DISPLAY`, `RIVER_METHOD_DISPLAY`, `PITCH_DISPLAY`, `ROUND_DISPLAY`, `FORT_OPTION_DISPLAY`, `ROLE_DISPLAY`, `HIRE_KIND_DISPLAY` and `WORDS`. Each entry is `{ name, plain, line? }`: `name` is the expedition word, `plain` says what it means in startup terms. `rationLine(burn, weeklyDollars)` gives "Half rations: burn $6,400 a week". Landmarks, perks and store items keep `name` (expedition) and carry `plain` (startup meaning).

## The ending "Everyone comes home"
`ExitKind` has `'everyone-home'`. At the far shore (`resolveEnd`): a strong company plants the flag (IPO); otherwise, if `everyoneHome(state)` (nobody ever left, at least two aboard, average morale at least 45) the run ends `everyone-home` with cause `whole-crew-home`; otherwise it is acquired. `computeScore` fills `score.crew` (survivors and weeks together) and `score.health` (morale); `equityValue` is 0. `isCrewEnding(exit)` is true for it; `isSuccess` stays "money exit" only. People with morale at least 60 on a team whose perks meet the need are far less likely to leave (see docs/balance.md).

## The end screen: `runFacts` and lessons
`runFacts(state)` (engine) measures the run: runway, burn multiple, dilution, founder equity, people who left and why, perk spend, crunch weeks, product, tech debt, customers, morale, weeks together. `lessonsFor(facts, limit?)` (`src/content/lessons.ts`) returns the lesson cards that apply, worst first, each `{ id, concept, verdict, headline, explain, value }`. `HISTORY` is the short factual Endurance note for "Learn about the voyage" (pages and four leadership lessons), `WANTED_AD` is our own recruitment text for the title screen. `GameState.stats` holds the running totals (`crunchWeeks`, `deathMarchWeeks`, `perkSpend`, `burned`); `deserialize` gives old saves empty ones.

## Landmarks that force an event
`forceEvent` queues an event on arrival. An event only a landmark may fire (`ship-crushed`) has the condition `{ flag: 'forced-only', set: true }`, which never holds at random. Extra events live in `events-setbacks.ts`, `events-windfalls.ts` and `events-dilemmas.ts` and are joined in `events.ts`.

## Tuning
Every number that sets the feel is in `src/engine/tuning.ts`. After changing numbers, run `npm run sim -- --check` (it judges every target per team size) and update `docs/balance.md`. Pace is `tractionGain` in `trail.ts`: base x pace x skill coverage x headcount x product x debt x morale x weather x a drag with distance x a lone-founder bonus (until the first hire) x word of mouth (customers). Costs grow with distance (`costGrowthScale`), and nobody is lured away before `departureGraceWeeks`.
