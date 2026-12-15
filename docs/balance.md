# Balance notes

Produced by the bot simulator (`npm run sim`). The runs are deterministic: the same seeds give the same table.
`npm run sim -- --check` (about 35 seconds) plays 7 runs per strategy x background x team size and fails when any target below is missed. **Every target is judged per team size (1 to 5 founders), never pooled**: a pooled check hid a solo founder who almost never finished and a team of two who rarely did.

## The targets (enforced by `--check`)
| Target | Solo | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Median furthest point (of 2000), sensible bots | 500+ | 500+ | 800+ | 800+ | 800+ |
| 90th percentile furthest point | 1280 (the Rescue) or beyond, at every size | | | | |
| Week of the first stop (median) | 6 to 10 | 5 to 9 | 4 to 7 | 4 to 7 | 4 to 7 |
| Money-exit rate (bots that sell) | 5 to 12% | 12 to 25% | 25 to 40% | 30 to 45% | 30 to 45% |
| Runs ending before week 20 (sensible bots) | under 5% at every size | | | | |
| "Everyone comes home", crew-first bot | n/a | n/a | 3%+ | 3%+ | 3%+ |

Also checked: no background's exit rate under 5% or over 60% (all sizes pooled); the reckless bot's money exits under 15% and at least half of its runs ending before week 20 (it still loses early); the crew ending scoring clearly below a great IPO; the median sensible run lasting 60 to 105 weeks; at most 4 engine actions (menu choices) a week on average; no unfinished runs.

- **Bots:** the six sensible bots are careful, balanced, perk-heavy, hires-early, always-pitches and **crew-first**. The others are probes: reckless (death march, lavish, no perks), perk-free (none), bootstrapper (never raises money), long-haul (never takes the acquisition: the route to the IPO). Crew-first keeps spirits up with five perks, crunches only while morale is very high, always counter-offers, never sells, never winters at the harbour and stays together at the Boat Journey; it never takes a money exit, so the exit-rate check uses the other five and the crew check uses crew-first.
- **Exit** counts IPO, acquisition and ramen-profitable (the money exits). **crew%** counts "Everyone comes home", a happy ending but not a money exit. Zombie and shutdown are neither.
- **Runs:** `--runs N` per strategy x background x team size (default 7, so 42 sensible runs per background and size), seed 1 (`--seed N` for other ranges). Cofounder backgrounds are picked to fill the skill grid.
- **Tools** (all in `sim/`): `run.ts` is the check and the tables; `diag.ts` lists end causes and a pitch table; `trace.ts` prints one run week by week; `sweep.ts` compares tuning variants in one go; `TUNE=baseTraction=12,roundHardness.preseed=-0.3 npm run sim` tries a number without editing the file.

## Why runs ended so early (before this pass)
The bots' median voyage reached only about 160 of 2000 points. Sensible bots, by team size, before the change (same tool, same seeds; in "how sensible runs end" the first number is the count, then the median week the runs of that cause ended and the median furthest point):

```
Per team size (sensible bots: careful, balanced, perk-heavy, hires-early, always-pitches, crew-first)
founders  runs  exit%*  crew%**  furthest(med/p90)  first stop(wk)  ended<wk20  weeks(med)  choices/wk
    1      588   0.6%    0.0%        167 /  652          16        0.2%          54      1.71
    2      588   3.9%    0.0%        590 / 1221          10        7.3%         110      1.95
    3      588  29.6%    1.0%        885 / 1320           7       13.3%         111      1.98
    4      588  43.1%    6.1%       1099 / 1334           6       25.2%         108      2.06
    5      588  46.3%   16.3%       1280 / 1448           5       30.1%         100      2.13
  * money exits among the five bots that sell; ** "Everyone comes home" among the crew-first bot.

How sensible runs end, by team size (count, median week, median furthest point)
1 founder   shutdown/out-of-cash 346 (wk 37, 102); zombie/out-of-time 239 (wk 160, 551); acquisition/event-sale 3 (wk 54, 160)
2 founders  shutdown/out-of-cash 279 (wk 27, 118); zombie/out-of-time 234 (wk 160, 1100); shutdown/no-team 56 (wk 17, 70); acquisition/offer-accepted 18 (wk 150, 1320); acquisition/event-sale 1 (wk 64, 260)
3 founders  shutdown/out-of-cash 322 (wk 23, 134); acquisition/offer-accepted 145 (wk 141, 1320); zombie/out-of-time 115 (wk 160, 1262); shutdown/no-team 5 (wk 73, 590); everyone-home/whole-crew-home 1 (wk 151, 2000)
4 founders  shutdown/out-of-cash 301 (wk 20, 137); acquisition/offer-accepted 209 (wk 128, 1320); zombie/out-of-time 63 (wk 160, 1513); everyone-home/whole-crew-home 6 (wk 158, 2000); acquisition/end-of-trail-sale 5 (wk 154, 2000); acquisition/event-sale 2 (wk 47, 392); shutdown/no-team 1 (wk 15, 78); ipo/ipo-bell 1 (wk 150, 2000)
5 founders  shutdown/out-of-cash 304 (wk 18, 140); acquisition/offer-accepted 226 (wk 119, 1320); zombie/out-of-time 27 (wk 160, 1802); everyone-home/whole-crew-home 16 (wk 146, 2000); acquisition/end-of-trail-sale 11 (wk 155, 2000); ipo/ipo-bell 3 (wk 137, 2000); acquisition/event-sale 1 (wk 92, 1027)
```

What the table says:
1. **Out of cash, early, at every size.** Between 45 and 60 percent of runs at every size shut down for lack of money, most of them before week 40 and before the first real round. Pre-seed needed 80 points (a solo founder got there in week 13 to 18) and then a pitch a bot or a first-time player seldom wins; with no round there is no bridge, so the first failed pitches ended the run.
2. **The pace.** A solo founder gained about 2.5 points a week and a team of three about 5.5, with no growth: the weekly gain was nearly constant for the whole voyage, so 2000 points was out of reach in the 160-week clock. "Zombie by time" was 40 percent of solo and two-founder runs, and a zombie's furthest point was only 550 to 1100.
3. **A cofounder leaving ended the run for two founders** ("no team", 10 percent of two-founder runs, median week 17): a lure from a big company in the first weeks closed the company.
4. **Acquisitions came only from the Tow Offer** (the bots take it when they get there, at 1320), so the exit rate was the chance of getting that far: 0.6 percent solo, 3.9 percent for two, 30 percent for three. The acqui-hire event rarely fires (0 to 3 runs per size), and a declined forced bridge is not a cause (the bots accept it).

## What changed, and why
All the numbers are in `src/engine/tuning.ts` (new ones marked); the rules keep their meaning.
- **Pace.** `baseTraction` 5 to 14, and a lower weight on headcount (`headcountExponent` 0.45 to 0.05) so a team is faster because it covers more skills, not because it has more people. The first stop now comes in week 8 for a solo founder and week 6 for a team, not week 16 and 7.
- **Slower with no product, faster as you grow.** `productFloor` 0.55 to 0.3 and `productSpan` 0.75 to 1 (a company with no product moves slowly) and **word of mouth** (new: `wordOfMouthScale`, `wordOfMouthCap`): traction is multiplied by 1 + customers/500, at most 400 customers counting. A company that has found its market speeds up, which is what lets a strong run reach the end of the trail.
- **A gentle drag with distance** (new, `tractionDragScale` 9000): each point costs a little more the farther south you are.
- **A lone founder moves faster** (new, `soloTractionMult` 1.3): no meetings to hold. It ends with the first hire. Without it a solo founder reached the Rescue in under 1 percent of runs.
- **Costs grow with distance** (new, `costGrowthScale` 500): salaries, rent and overhead grow by 1 + traction/500 (the supply line lengthens), and `overheadPerPerson` 250 to 500. This moves the cash test from the first weeks to the middle of the voyage (the Pre-seed Ice to the Pack at 1050), where a player can learn from it.
- **Funding a first-time player can win.** Pre-seed needs 60 points (was 80) and a lower threshold (`roundHardness.preseed` -0.12 to -0.3); Series A threshold 0.18 to 0.10. The two big weights of the pitch quality are knobs now (`pitchPerformanceWeight` 0.4, `pitchSkillWeight` 0.16, unchanged).
- **A grace period** (new, `departureGraceWeeks` 20): nobody is lured away by a big company or a rival in the first 20 weeks. Friction, burnout and visa departures still happen. This keeps a two-founder team from closing in week 17.
- **The clock** `maxWeeks` 160 to 130: the pooled median run is now about 95 weeks, and a solo run that survives rarely goes past 130.
- **IPO** `ipoRevenueMultiple` 9 to 14, so that a great IPO still scores clearly above an ordinary acquisition and the crew ending.
- Not changed: the river crossings, the events, the perks, the crew ending's conditions, the saves (no state field was added, so old saves load as before).

## Before and after, by team size (sensible bots)
Before:
```
Per team size (sensible bots: careful, balanced, perk-heavy, hires-early, always-pitches, crew-first)
founders  runs  exit%*  crew%**  furthest(med/p90)  first stop(wk)  ended<wk20  weeks(med)  choices/wk
    1      588   0.6%    0.0%        167 /  652          16        0.2%          54      1.71
    2      588   3.9%    0.0%        590 / 1221          10        7.3%         110      1.95
    3      588  29.6%    1.0%        885 / 1320           7       13.3%         111      1.98
    4      588  43.1%    6.1%       1099 / 1334           6       25.2%         108      2.06
    5      588  46.3%   16.3%       1280 / 1448           5       30.1%         100      2.13
  * money exits among the five bots that sell; ** "Everyone comes home" among the crew-first bot.
```
After:
```
Per team size (sensible bots: careful, balanced, perk-heavy, hires-early, always-pitches, crew-first)
founders  runs  exit%*  crew%**  furthest(med/p90)  first stop(wk)  ended<wk20  weeks(med)  choices/wk
    1      588   7.3%    0.0%        995 / 1280           8        0.7%         128      1.94
    2      588  22.0%    1.0%        960 / 1320           7        1.5%          98      2.03
    3      588  38.2%    6.1%       1050 / 1326           6        2.4%          91      2.11
    4      588  40.4%   22.4%       1050 / 1327           6        1.2%          83      2.14
    5      588  36.7%   21.4%        974 / 1329           6        2.6%          76      2.13
  * money exits among the five bots that sell; ** "Everyone comes home" among the crew-first bot.
```
How sensible runs end now:
```
How sensible runs end, by team size (count, median week, median furthest point)
1 founder   shutdown/out-of-cash 278 (wk 105, 795); zombie/out-of-time 274 (wk 130, 1104); acquisition/offer-accepted 29 (wk 124, 1320); acquisition/event-sale 7 (wk 80, 638)
2 founders  shutdown/out-of-cash 298 (wk 88, 784); acquisition/offer-accepted 102 (wk 119, 1320); zombie/out-of-time 101 (wk 130, 1258); shutdown/no-team 80 (wk 71, 590); acquisition/event-sale 6 (wk 91, 822); everyone-home/whole-crew-home 1 (wk 128, 2000)
3 founders  shutdown/out-of-cash 361 (wk 76, 793); acquisition/offer-accepted 178 (wk 103, 1320); zombie/out-of-time 24 (wk 130, 1816); acquisition/event-sale 9 (wk 67, 533); everyone-home/whole-crew-home 6 (wk 119, 2000); shutdown/no-team 5 (wk 64, 590); acquisition/end-of-trail-sale 4 (wk 120, 2000); ipo/ipo-bell 1 (wk 110, 2000)
4 founders  shutdown/out-of-cash 344 (wk 64, 660); acquisition/offer-accepted 190 (wk 98, 1320); everyone-home/whole-crew-home 22 (wk 121, 2000); zombie/out-of-time 15 (wk 130, 1893); acquisition/event-sale 8 (wk 66, 800); acquisition/end-of-trail-sale 5 (wk 124, 2000); ipo/ipo-bell 4 (wk 116, 2012)
5 founders  shutdown/out-of-cash 369 (wk 55, 542); acquisition/offer-accepted 179 (wk 93, 1320); everyone-home/whole-crew-home 21 (wk 120, 2000); acquisition/end-of-trail-sale 7 (wk 123, 2000); ipo/ipo-bell 6 (wk 119, 2000); zombie/out-of-time 5 (wk 130, 1827); acquisition/event-sale 1 (wk 41, 450)
```

## Real-time pacing
- A full run now lasts a median of 128 weeks for a solo founder (many reach the clock), 98 for two, 91 for three, 83 for four and 76 for five; pooled over all sizes about 95 weeks. A company that sells at the Tow Offer does so in week 93 to 124.
- The weekly loop: the bots make **2.0 to 2.1 engine actions a week** on average (the weekly menu choice, plus an event or a departure about every other week, plus stops). A casual player who only travels and answers events stays well under the budget of four.

## Final table (`npm run sim -- --check`)
```
Per strategy
strategy        exit%   crew%   score(avg)  weeks  endings
careful          36.0%    0.0%     4471231    100  shutdown:214 acquisition:189 zombie:122
balanced         24.6%    0.0%     3207723     88  shutdown:349 acquisition:129 zombie:47
reckless          0.0%    0.0%       39677     11  shutdown:525
perk-heavy       28.0%    0.0%     3379258     84  shutdown:319 acquisition:147 zombie:59
perk-free        13.3%    0.0%     2039549     92  shutdown:340 zombie:115 acquisition:70
hires-early      13.9%    0.0%     2658564     79  shutdown:448 acquisition:73 zombie:4
always-pitches   29.3%    0.0%     3690815     91  shutdown:294 acquisition:154 zombie:77
bootstrapper      0.6%    0.0%       75365     36  shutdown:518 zombie:4 acquisition:3
crew-first        5.3%    8.8%     2450809    101  shutdown:285 zombie:166 everyone-home:46 ipo:17 acquisition:11
long-haul         7.4%    2.1%     1615931     87  shutdown:414 zombie:61 acquisition:21 ipo:18 everyone-home:11

Per team size (sensible bots: careful, balanced, perk-heavy, hires-early, always-pitches, crew-first)
founders  runs  exit%*  crew%**  furthest(med/p90)  first stop(wk)  ended<wk20  weeks(med)  choices/wk
    1      630   6.9%    0.0%        980 / 1280           8        0.3%         128      1.94
    2      630  21.1%    0.0%        956 / 1320           7        1.6%         103      2.02
    3      630  33.0%    6.7%        997 / 1325           6        1.6%          90      2.10
    4      630  36.6%   21.0%       1050 / 1331           6        1.7%          85      2.13
    5      630  34.3%   16.2%        823 / 1326           6        2.5%          71      2.13
  * money exits among the five bots that sell; ** "Everyone comes home" among the crew-first bot.

How sensible runs end, by team size (count, median week, median furthest point)
1 founder   shutdown/out-of-cash 300 (wk 105, 799); zombie/out-of-time 294 (wk 130, 1095); acquisition/offer-accepted 28 (wk 122, 1320); acquisition/event-sale 8 (wk 114, 1100)
2 founders  shutdown/out-of-cash 321 (wk 88, 768); zombie/out-of-time 127 (wk 130, 1235); acquisition/offer-accepted 102 (wk 119, 1320); shutdown/no-team 71 (wk 71, 590); acquisition/event-sale 9 (wk 80, 681)
3 founders  shutdown/out-of-cash 410 (wk 77, 770); acquisition/offer-accepted 171 (wk 107, 1320); zombie/out-of-time 29 (wk 130, 1761); shutdown/no-team 8 (wk 67, 590); everyone-home/whole-crew-home 7 (wk 116, 2000); acquisition/event-sale 2 (wk 55, 473); acquisition/end-of-trail-sale 2 (wk 129, 2000); ipo/ipo-bell 1 (wk 121, 2000)
4 founders  shutdown/out-of-cash 388 (wk 67, 706); acquisition/offer-accepted 189 (wk 98, 1320); everyone-home/whole-crew-home 22 (wk 121, 2000); zombie/out-of-time 19 (wk 130, 1833); acquisition/end-of-trail-sale 5 (wk 115, 2000); ipo/ipo-bell 4 (wk 124, 2000); acquisition/event-sale 3 (wk 60, 660)
5 founders  shutdown/out-of-cash 411 (wk 56, 565); acquisition/offer-accepted 178 (wk 94, 1320); everyone-home/whole-crew-home 17 (wk 115, 2000); ipo/ipo-bell 12 (wk 116, 2000); zombie/out-of-time 6 (wk 130, 1964); acquisition/end-of-trail-sale 4 (wk 125, 2000); acquisition/event-sale 2 (wk 80, 995)

Average score by ending (all bots)
ipo                  35 runs    15881035
acquisition         797 runs    12023256
ramen-profitable      0 runs           0
everyone-home        57 runs     9591244
zombie              655 runs     2117049
shutdown           3706 runs       89974

Departure reasons per strategy
careful         founder-breakup:78 big-company:76 visa-personal:31 poached:25
balanced        founder-breakup:69 big-company:50 visa-personal:44 poached:25
reckless        burnout:501 visa-personal:5
perk-heavy      founder-breakup:69 big-company:32 visa-personal:28 poached:10
perk-free       poached:203 big-company:198 founder-breakup:63 visa-personal:32 burnout:3
hires-early     founder-breakup:67 big-company:38 visa-personal:27 poached:18 burnout:2
always-pitches  founder-breakup:68 big-company:52 visa-personal:26 poached:18
bootstrapper    founder-breakup:16 visa-personal:10 big-company:6 poached:1
crew-first      visa-personal:43 big-company:18 poached:15 burnout:1
long-haul       founder-breakup:82 big-company:60 visa-personal:42 poached:21 burnout:2

Per background (sensible bots, all sizes)
background                          mult  exit%*  crew%   score(avg)  weeks  furthest(med)
Venture capitalist's kid             x1.0   48.0%    1.0%     4239976    105      1320
Serial founder (one exit)            x1.2   59.4%    4.8%     6820407    103      1320
Ex-Big Tech engineer                 x1.3   32.0%    1.9%     1972123     91      1097
Consultant (ex-big firm)             x1.4   38.9%    2.9%     4495826    101      1165
MBA from a famous school             x1.5   34.9%    4.3%     4682352     99      1126
Domain expert (nurse, farmer, forest x1.8   14.3%    0.0%     2213772     84       730
Academic researcher (PhD)            x1.8   14.9%    0.0%     1607749     81       750
Sales leader turned founder          x1.8   21.7%    0.0%     2631562     92       953
Product designer                     x2.0   21.1%    0.5%     2357830     85       929
Bootcamp graduate                    x2.2   16.6%    2.4%     2375562     87       851
Startup employee #5                  x2.0   17.1%    1.4%     2237692     82       789
Veteran                              x1.8    9.1%    1.0%     1255696     80       706
Immigrant founder                    x2.1   18.9%    1.4%     2632484     85       880
College student                      x2.5   18.3%    0.5%     3278728     90       833
College dropout, no money            x3.0   30.3%    0.0%     6844240     94      1016

Exit rate by background and team size (sellers)
background                               1f     2f     3f     4f     5f
Venture capitalist's kid               0.0%  37.1%  71.4%  65.7%  65.7%
Serial founder (one exit)             48.6%  51.4%  68.6%  65.7%  62.9%
Ex-Big Tech engineer                  28.6%  51.4%  31.4%  25.7%  22.9%
Consultant (ex-big firm)               0.0%  22.9%  48.6%  68.6%  54.3%
MBA from a famous school               2.9%  28.6%  51.4%  51.4%  40.0%
Domain expert (nurse, farmer, forest   2.9%   5.7%  20.0%  14.3%  28.6%
Academic researcher (PhD)              2.9%  20.0%  17.1%  14.3%  20.0%
Sales leader turned founder            0.0%  17.1%  25.7%  40.0%  25.7%
Product designer                       5.7%  17.1%  22.9%  34.3%  25.7%
Bootcamp graduate                      2.9%   5.7%  17.1%  31.4%  25.7%
Startup employee #5                    2.9%  20.0%  17.1%  22.9%  22.9%
Veteran                                0.0%   2.9%   2.9%  20.0%  20.0%
Immigrant founder                      5.7%   8.6%  28.6%  22.9%  28.6%
College student                        0.0%   0.0%  25.7%  31.4%  34.3%
College dropout, no money              0.0%  28.6%  45.7%  40.0%  37.1%

Reckless bot: 100% of runs end before week 20, 0.0% money exits.
```

## Known quirks
- Almost all acquisitions come from the Tow Offer fork (at 1320); the acqui-hire event fires in under 2 percent of runs. The money-exit rate is therefore mostly "reached the Tow Offer and the bot took it".
- The pack at about 1000 points is the main wall: bots that fail the seed and Series A pitches run out of money there (about 55 percent of runs). The bots do not use every option (they never negotiate, use few fort options, and pitch at 0.6 plus noise), so a human can do better.
- The serial founder and the venture capitalist's kid sit at the top of the allowed band; the researcher and the veteran at the bottom.
- "Everyone comes home" is reached by about a fifth of crew-first runs with four or five founders and by 6 percent with three. It gives up every money exit, averages about half a great IPO's score and less than an ordinary acquisition, and needs nobody to leave in well over a hundred weeks.

## Earlier changes (content pass)
- **New ending, "Everyone comes home"** (`exit: 'everyone-home'`): at the far shore, if the company is not strong enough to plant the flag (IPO), nobody who sailed has left (no departure of any kind; a counter-offer that works counts as staying), at least two people are aboard and average morale is at least 45 ("fair"). Score: 40,000 per person aboard, 3,000 x average morale, 1,500 per week the team stayed together, plus product, customers and cash, with no valuation term, then the background multiplier. Knobs in `tuning.ts`: `crewMinPeople`, `crewMinMorale`, `crewSurvivorPoints`, `crewMoralePoints`, `crewWeekPoints`.
- **Settled crews stay:** a person with morale at least 60, on a team whose perks meet the need, is ten times less likely to be lured away by a big company or a rival (`contentMorale`, `contentRiskMult`). Visa and personal departures are rarer (`visaBase`).
- **A longer voyage:** four stops (the Ship Is Crushed, Ice Camp, the Boat Journey fork, the Rescue) and the pivot route rejoins the main route after the pack.
- **57 more events** (setbacks, windfalls, dilemmas), close to neutral on average.

Tuning knobs are all in `src/engine/tuning.ts`; data (prices, salaries, river difficulty, event effects) is in `src/content/`.
