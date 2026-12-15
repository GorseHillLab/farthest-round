# Balance notes

Produced by the bot simulator (`npm run sim`). The runs are deterministic: the same seeds give the same table.
`npm run sim -- --check` fails if a sensible bot's money-exit rate is outside 15 to 40 percent, if any background's rate (sensible bots) is under 5 or over 60 percent, if the reckless bot's rate is not rare (under 15 percent), if the crew-first bot reaches "Everyone comes home" in under 4 or over 50 percent of its runs, if the crew ending averages more than two-thirds of a great IPO's score, or if a run does not finish.

- **Bots:** careful and balanced are the "sensible" bots that the check judges. The others are probes: reckless (death march, lavish, no perks), perk-heavy (all eight perks), perk-free (none), hires-early, always-pitches, bootstrapper (never raises money; the route to ramen-profitable), long-haul (never takes the acquisition: the route to the IPO), and **crew-first** (keeps spirits up with five perks, crunches only while morale is very high, always counter-offers, never sells, never winters at the harbour, stays together at the Boat Journey and avoids event choices that sell the company or make someone leave: the route to "Everyone comes home").
- **Exit** counts IPO, acquisition and ramen-profitable (the money exits). **crew%** counts "Everyone comes home", a happy ending but not a money exit. Zombie and shutdown are neither.
- **Runs:** 8 per strategy x background x team size (1 to 5 founders), seed 1 (`--seed N` for other ranges). Cofounder backgrounds are picked to fill the skill grid.
- **What the table says:** careful, balanced and always-pitches land between 26 and 32 percent money exits; reckless never gets one; the poorer backgrounds and the solo founder have a harder start but a real chance, and they score more per exit (the multiplier); bigger founding teams do better (more coverage and savings, more burn); perk-free loses people (big-company and poaching departures several times higher) and perk-heavy burns cash. "Everyone comes home" is reachable for a team that looks after its people (about one run in twenty-five for the crew-first bot, which gives up every money exit), averages about a third of a great IPO's score and less than an ordinary acquisition: it never needs luck with a valuation, but it needs nobody to leave in well over a hundred weeks.
- **Known quirks:** almost all acquisitions now come from the Tow Offer fork (the acqui-hire event rarely fires before it). IPOs are rare (about one run in two hundred): only strong, long runs make it. The bots do not use every option (they never negotiate and use few fort options), so a human can do better than the bots. The serial founder sits at the top of the allowed band (60.0 percent).

## What changed in the content pass
- **New ending, "Everyone comes home"** (`exit: 'everyone-home'`): at the far shore, if the company is not strong enough to plant the flag (IPO), nobody who sailed has left (no departure of any kind; a counter-offer that works counts as staying), at least two people are aboard and average morale is at least 45 ("fair"). Score: 40,000 per person aboard, 3,000 x average morale, 1,500 per week the team stayed together, plus product, customers and cash, with no valuation term, then the background multiplier. Knobs in `tuning.ts`: `crewMinPeople`, `crewMinMorale`, `crewSurvivorPoints`, `crewMoralePoints`, `crewWeekPoints`.
- **Settled crews stay:** a person with morale at least 60, on a team whose perks meet the need, is ten times less likely to be lured away by a big company or a rival (`contentMorale`, `contentRiskMult`; abstract staff get the same). Visa and personal departures are rarer (`visaBase`). This is what makes the crew ending reachable, and it rewards "morale first".
- **A longer voyage:** four new stops (the Ship Is Crushed, Ice Camp, the Boat Journey fork, the Rescue), and the pivot route now rejoins the main route after the pack, so it reaches the end (before, the pivot route had no way to finish). `maxWeeks` is 160 (was 150) and the IPO needs 32,000 a week of revenue (was 25,000), so that weak and strong companies alike reach the end, which is where the crew ending lives.
- **57 more events** (setbacks, windfalls, dilemmas) are in the pool. They are close to neutral on average and the table above includes them.

Final table (default `npm run sim -- --check`):

```
Farthest Round balance: 5600 runs (8 per strategy x background x team size)

Per strategy
strategy        exit%   crew%   score(avg)  weeks  endings
careful          32.1%    0.0%     2251275     95  shutdown:249 acquisition:180 zombie:131
balanced         27.1%    0.0%     2169135     87  shutdown:298 acquisition:152 zombie:110
reckless          0.0%    0.0%       46379     11  shutdown:560
perk-heavy       23.4%    0.0%     1739999     74  shutdown:337 acquisition:131 zombie:92
perk-free         8.0%    0.0%      798951     93  shutdown:305 zombie:210 acquisition:45
hires-early      18.6%    0.0%     1602009     77  shutdown:394 acquisition:104 zombie:62
always-pitches   26.3%    0.0%     2371985     86  shutdown:287 acquisition:147 zombie:126
bootstrapper      5.4%    0.0%      317244     61  shutdown:417 zombie:113 ramen-profitable:29 acquisition:1
crew-first        3.9%    4.1%     1181006     97  shutdown:288 zombie:227 everyone-home:23 acquisition:20 ipo:2
long-haul         6.6%    0.9%     1300917     84  shutdown:394 zombie:124 ipo:27 acquisition:10 everyone-home:5

Average score by ending (all bots)
ipo                  29 runs    15144599
acquisition         790 runs     6952778
ramen-profitable     29 runs     1994258
everyone-home        28 runs     5280136
zombie             1195 runs     1116520
shutdown           3529 runs       69248

Departure reasons per strategy
careful         big-company:107 founder-breakup:47 poached:41 visa-personal:38
balanced        big-company:107 poached:67 founder-breakup:52 visa-personal:27 burnout:4
reckless        burnout:518 big-company:148 poached:131 visa-personal:6
perk-heavy      big-company:53 founder-breakup:50 visa-personal:34 poached:24
perk-free       big-company:365 poached:332 founder-breakup:52 visa-personal:42 burnout:5
hires-early     big-company:87 founder-breakup:50 poached:45 visa-personal:32 burnout:1
always-pitches  big-company:108 founder-breakup:60 visa-personal:43 poached:41
bootstrapper    big-company:80 poached:52 visa-personal:27 founder-breakup:16
crew-first      big-company:54 visa-personal:47 poached:33 burnout:1
long-haul       big-company:109 poached:69 founder-breakup:45 visa-personal:41 burnout:1

Per background (sensible bots)
background                          mult  exit%   score(avg)  weeks
Venture capitalist's kid             x1.0   52.5%     2822409    142
Serial founder (one exit)            x1.2   60.0%     4583942    135
Ex-Big Tech engineer                 x1.3   42.5%     1759638    125
Consultant (ex-big firm)             x1.4   47.5%     4428684    137
MBA from a famous school             x1.5   50.0%     4658203    130
Domain expert (nurse, farmer, forest x1.8   21.3%     1368827     80
Academic researcher (PhD)            x1.8   11.3%      833103     64
Sales leader turned founder          x1.8   25.0%     1544320     80
Product designer                     x2.0   22.5%     1672924     87
Bootcamp graduate                    x2.2   20.0%     1403156     67
Startup employee #5                  x2.0    8.8%      437852     53
Veteran                              x1.8   13.8%      485617     54
Immigrant founder                    x2.1   17.5%     2277905     58
College dropout, no money            x3.0   22.5%     2666295     64

Per team size (sensible bots)
1 founder    exit   0.0%
2 founders   exit   3.1%
3 founders   exit  36.6%
4 founders   exit  51.3%
5 founders   exit  57.1%

How sensible runs end: shutdown/out-of-cash:523 acquisition/offer-accepted:327 zombie/out-of-time:241 shutdown/no-team:24 acquisition/event-sale:5

Balance check passed.
```

Tuning knobs are all in `src/engine/tuning.ts`; data (prices, salaries, river difficulty, event effects) is in `src/content/`.
