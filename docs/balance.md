# Balance notes

Produced by the bot simulator (`npm run sim`). The runs are deterministic: the same seeds give the same table.
`npm run sim -- --check` fails if a sensible bot's exit rate is outside 15 to 40 percent, if any background's rate (sensible bots) is under 5 or over 60 percent, if the reckless bot's rate is not rare (under 15 percent), or if a run does not finish.

- **Bots:** careful and balanced are the "sensible" bots that the check judges. The others are probes: reckless (death march, lavish, no perks), perk-heavy (all eight perks), perk-free (none), hires-early, always-pitches, bootstrapper (never raises money; the route to ramen-profitable), long-haul (never takes the acquisition: the route to the IPO).
- **Exit** counts IPO, acquisition and ramen-profitable. Zombie and shutdown are not exits.
- **Runs:** 8 per strategy x background x team size (1 to 5 founders), seed 1 (`--seed N` for other ranges). Cofounder backgrounds are picked to fill the skill grid.
- **What the table says:** careful and balanced both land near 30 percent; reckless never gets an exit; the poorer backgrounds (and the solo founder) have a harder start but a real chance, and they score more per exit (the multiplier); bigger founding teams do better (more coverage and savings, more burn); perk-free loses people (poached and big-company departures up by about half) and perk-heavy burns cash; IPO and ramen-profitable are reachable but rare.
- **Known quirks:** about half of the sensible bots' acquisitions are the "acqui-hire offer" event (they pick choices at random), which is a soft landing when runway is short. The bots do not use every option (they never negotiate and use few fort options), so a human can do better than the bots.

Final table (default `npm run sim -- --check`):

```
Silicon Trail balance: 5040 runs (8 per strategy x background x team size)

Per strategy
strategy        exit%   score(avg)  weeks  endings
careful          29.6%     1389470     82  shutdown:272 acquisition:166 zombie:122
balanced         29.6%     1244539     68  shutdown:324 acquisition:166 zombie:70
reckless          0.0%       45862     11  shutdown:560
perk-heavy       23.8%      962544     61  shutdown:357 acquisition:133 zombie:70
perk-free        16.8%      657042     75  shutdown:328 zombie:138 acquisition:94
hires-early      25.5%     1087515     61  shutdown:376 acquisition:143 zombie:41
always-pitches   25.7%     1228274     71  shutdown:320 acquisition:144 zombie:96
bootstrapper      6.8%      190659     50  shutdown:430 zombie:92 acquisition:32 ramen-profitable:6
long-haul        25.5%      767462     65  shutdown:355 acquisition:133 zombie:62 ipo:10

Departure reasons per strategy
careful         big-company:176 poached:162 visa-personal:107 founder-breakup:66 burnout:7
balanced        big-company:193 poached:142 visa-personal:79 founder-breakup:42 burnout:6
reckless        burnout:521 big-company:146 poached:115 visa-personal:14
perk-heavy      big-company:146 poached:112 visa-personal:73 founder-breakup:40 burnout:2
perk-free       poached:268 big-company:256 visa-personal:98 founder-breakup:46 burnout:9
hires-early     big-company:167 poached:139 visa-personal:80 founder-breakup:31 burnout:7
always-pitches  big-company:168 poached:125 visa-personal:108 founder-breakup:50 burnout:3
bootstrapper    poached:95 big-company:77 visa-personal:53 founder-breakup:17
long-haul       big-company:193 poached:154 visa-personal:107 founder-breakup:47 burnout:15

Per background (sensible bots)
background                          mult  exit%   score(avg)  weeks
Venture capitalist's kid             x1.0   45.0%     2112880    119
Serial founder (one exit)            x1.2   58.8%     2730225    117
Ex-Big Tech engineer                 x1.3   45.0%     1220074    118
Consultant (ex-big firm)             x1.4   42.5%     2074432    114
MBA from a famous school             x1.5   50.0%     2588950    106
Domain expert (nurse, farmer, forest x1.8   20.0%      570069     55
Academic researcher (PhD)            x1.8   20.0%      904316     53
Sales leader turned founder          x1.8   28.8%     1132196     64
Product designer                     x2.0   25.0%     1059492     60
Bootcamp graduate                    x2.2   13.8%      469438     49
Startup employee #5                  x2.0   11.3%      462465     39
Veteran                              x1.8   15.0%      760262     49
Immigrant founder                    x2.1   21.3%      900809     50
College dropout, no money            x3.0   18.8%     1452451     58

Per team size (sensible bots)
1 founder    exit   6.7%
2 founders   exit  13.8%
3 founders   exit  32.6%
4 founders   exit  43.3%
5 founders   exit  51.8%

How sensible runs end: shutdown/out-of-cash:538 zombie/out-of-time:192 acquisition/offer-accepted:173 acquisition/event-sale:159 shutdown/no-team:58

Balance check passed.
```

Tuning knobs are all in `src/engine/tuning.ts`; data (prices, salaries, river difficulty, event effects) is in `src/content/`.
