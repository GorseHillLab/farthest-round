# Farthest Round: design document (v1, 2026-12-14)

An Oregon Trail-style game about launching a startup. Decided: a **web app** hosted on the Gorse Hill Lab site; the tone is **both** satire and a real
teaching game; it is **free**. The UI follows the structure of the classic wagon-trail game; the game itself is different (no wagons, no dysentery).

## THEME (decided 2026-12-14, overrides the wagon-trail names below): an expedition, Shackleton and discovery
The skin is a polar expedition, not the Old West. Wherever this document says trail, river, fort, hunting or wagon, use the expedition words below; the rules
underneath do not change. You are not literally a polar explorer: you launch a startup AS an expedition. Both layers stay visible: the voyage words give the flavour and
the jokes, and every screen still says plainly what it means in startup terms (for example "Half rations: burn $6,400 a week").
"Discovery" is a pun on purpose: customer discovery and product discovery, and the polar ship of that name.
Title: **Farthest Round**: a pun on "Farthest South" (the polar record chase) and the funding round. Page: gorsehilllab.com/farthest-round. Repo: `farthest-round`.

| Old (wagon trail) | Expedition |
|---|---|
| The trail | The voyage south, from home port to the far shore; about 100 weeks |
| Landmarks | Ports, capes, ice features and huts |
| Fort | Outpost: **accelerator** = the Geographical Society's patron dinner (sponsors and prestige); **coworking space** = the whaling station (shared hut, supplies, crew); **conference or trade show** = the lecture circuit and the port exhibition |
| River crossing | Ice crossing: do it yourself (jump the floes), ship a hack (rig sledges, cut a channel), hire a pilot or icebreaker (vendor), or wait for the ice to open. Crossings: the Pre-seed Ice, the Compliance Strait, **beset in the pack** (the Valley of Death: a long funding gap where the ship is stuck and you wait and ration), the Down-Round Gap |
| Matt's General Store | **Outfitting the ship** (seed-round shopping): provisions (runway), sledges and tents (equipment), coal (cloud and tool credits), cameras and flags (marketing), carpenter's spares (repair fund), and **perks as morale supplies**: warm boots (health insurance), hot meals (free lunch), the banjo and gramophone (culture budget), letters home (remote and flexible work), shore leave (offsites), books (learning budget). Too few raise exhaustion and poaching; too many burn the stores. |
| Rations (filling, meager, bare bones) | Rations: **full, half, quarter** (burn rate: lavish, normal, lean): the real polar ration levels |
| Weather | Ice and sea conditions: open water (bull run), steady, heavy pack (rough), polar winter (funding winter) |
| Pace | Steady, forced march, death march |
| Dysentery and illness | People leave (nobody dies in this game): collapse from exhaustion (burnout), **took a berth on a bigger, steadier ship** (left for a big company), **signed with a rival expedition** (poached by another startup), a falling-out among the officers (founder breakup) |
| Hunting | The two pitches: **meet the patrons** (investors) and **sell the rights** (enterprise clients: newspaper, film and whaling-company contracts) |
| Tombstones | The ship's log of lost expeditions, with epitaphs |
| The party | Your officers (cofounders) until the seed round; after it, the ship's company (hires) |

Landmark guidance for the content writer (first pass, use real geography lightly and truthfully, and invent the rest): Home Port (the kitchen table); Signing the Articles (incorporation); the Patron Dinner
(accelerator); the Roaring Forties (build the prototype); Discovery Hut (the first real user: customer discovery); the whaling station (coworking); the Pre-seed Ice; the Lecture Circuit (conference); First Paying Cargo
(first paying customer); the Seed Round (the crew signs on, hiring opens); the Officers' Quarrel; the Pivot Strait (a fork); the Compliance Strait; Series A (a new ship and a bigger charter); the Weddell pack (beset: a long wait);
the Ship Is Crushed (a crisis that forces a decision); the Ice Camp; the Boat Journey (a last bridge round: a small crew goes for help); Elephant Island (the down-round gap: bare survival); the Rescue; the Acquisition Offer (a larger expedition offers a tow); the Wintering Harbour
(ramen-profitable fork); the Race for the Pole (competitor); Planting the Flag (IPO); the Exit.

New ending, central to the teaching: **"Everyone comes home."** You miss the original goal (no IPO, no big exit) but every officer and crew member is still aboard and in good health at the end. It scores for the crew, not the valuation, and
is the game's quiet hero ending. The "What the trail taught you" screen draws leadership lessons (keep morale first, keep routines, change the plan when the plan breaks, never lose the team) from the real history of the Endurance expedition (1914 to 1917,
the ship crushed by ice, all 28 men brought home), told briefly and accurately. Rule for the writer: real history is fine, short and factual; never invent quotes and attribute them to a real person; the famous "men wanted" recruitment ad is of doubtful origin, so write our own in its spirit.
Pictures: pixel ships in pack ice, sledges and dogs, penguins and seals as scenery, huts, the aurora, a whaling station, a lifeboat. No deaths or injuries are shown or joked about.

## The game in one paragraph
You pick a founder background, pick your cofounders' backgrounds, name the company, shop for your pre-seed supplies and perks, and set out along a trail
of about 100 weeks from the kitchen table to an exit. Each week you choose a work pace and a burn rate; the team's morale rises and falls; random
events hit; at landmarks you can raise money, pivot, hire; at hazards (rivers) you choose how to cross; at accelerators, coworking spaces and
conferences you trade, hire and meet people. You pitch investors and enterprise clients in two mini-games, the way the hunting game fed the wagon.
You finish with an exit (or the graveyard), a score, and a screen of what the trail taught you.

## Look and IP
The UI follows the original's structure: a title menu with numbered choices, text screens built from lists (status screen with date, weather, health,
supplies, next landmark, progress), "Press ENTER to continue", a typed or tapped number to choose, pixel-art pictures for each scene, a landmark picture
on arrival, a river-crossing choice screen, a store screen with a price list, a hunting-style action screen, tombstones. We draw all pictures ourselves, write
all text ourselves, use an open-licence pixel font (VT323, OFL, already used in Midstory), and never copy the original's art, music, text or code.
The rules and the screen structure are free to copy (a game's rules and the order of its screens are not protected); the original's artwork, writing,
sound and code are still under copyright, because a 1985 work is nowhere near expiry (copyright lasts decades past that), so "it is old" does not make
its pictures free. Since ours are drawn fresh, none of that touches the plan. Not legal advice.

## Platform and hosting
- TypeScript, Vite, no framework. Text screens on a 40-column character grid drawn on a canvas (crisp scaling, one font), pictures as small pixel-art
  sprites drawn on the same canvas, keyboard first (number keys, ENTER, arrows, space) with on-screen buttons for phones.
- Game logic is pure and separate from the screens, driven by a seeded random generator: deterministic, testable, and runnable by bots for balance checks.
- Saves in the browser (localStorage), including the startup graveyard of past runs. No server, no accounts, no analytics, nothing sent anywhere.
- Repo: `GorseHillLab/farthest-round` (MIT, public: GitHub Pages on the free organization plan serves only public repos). It deploys with GitHub Pages and,
  because the organization's site uses the gorsehilllab.com domain, appears at gorsehilllab.com/farthest-round/ (to be confirmed when enabling Pages).

## The trail
About 100 weeks, 30 or so stops. Progress is measured in "traction points" (the OT's miles): 0 to 2,000. Each week of travel adds points according to pace,
team size and skills, product quality, tech debt, and market weather. Landmarks (each with its own picture and a short text):
1. The Kitchen Table (start) 2. Incorporation (Delaware) 3. The Co-working Space (first fort) 4. Prototype Ridge 5. First Real User
6. Demo Day (accelerator fort) 7. Product Hunt Launch 8. The Pre-seed River (first river: runway) 9. First Paying Customer 10. The Seed Round
(hiring opens) 11. Founder Fight Gulch 12. Conference City (trade-show fort) 13. The Pivot Pass (a fork: stay on the route or pivot to a shorter, riskier one)
14. The Compliance River 15. Series A 16. The Scaling Desert (hiring and culture strain) 17. The Valley of Death (long funding gap river)
18. Competitor Canyon 19. The Down-Round Gap 20. The Acquisition Offer (a fork: take it, or push on) 21. Enterprise Plateau 22. The Profitability Bridge
(a fork: ramen-profitable ending) 23. The IPO Road 24. The Exit (end). Names and order are first-pass; the content helper may refine them.
Forks: at the Pivot Pass, the Acquisition Offer and the Profitability Bridge the player chooses a route; the trail picture and remaining landmarks change.

## Founder background (replaces profession)
Like banker, carpenter and farmer: starting cash trades against a score multiplier (poorer start, bigger multiplier). Each background gives starting cash,
five skills (Engineering, Product, Sales, Finance and Operations, Design and Craft; each 0 to 5), a network rating, one quirk, and a multiplier. Fourteen to start:
| Background | Cash | Multiplier | Strong at | Quirk |
|---|---|---|---|---|
| Venture capitalist's kid | $250,000 | x1 | Network, Finance | Investors take your calls; people doubt you earned it |
| Serial founder (one exit) | $180,000 | x1.2 | Sales, Finance, Network | Fundraising goes faster; you are slow to hear "stop" |
| Ex-Big Tech engineer | $150,000 | x1.3 | Engineering | Ships fast; poor at selling; the golden handcuffs call back (poaching risk up) |
| Consultant (ex-big firm) | $120,000 | x1.4 | Finance, Operations, Sales | Great decks, slides slow the product |
| MBA from a famous school | $100,000 | x1.5 | Finance, Network | Investors say yes to meetings; engineering is thin |
| Domain expert (nurse, farmer, forester) | $60,000 | x1.8 | Product (deep customer insight) | Customers love you; you need a technical cofounder |
| Academic researcher (PhD) | $50,000 | x1.8 | Engineering, Product | Grants and credibility; slow to ship, allergic to pricing |
| Sales leader turned founder | $60,000 | x1.8 | Sales | Closes enterprise deals; product quality is hit or miss |
| Product designer | $50,000 | x2 | Design and Craft, Product | Beautiful, delightful; weak on finance |
| Bootcamp graduate | $30,000 | x2.2 | Engineering (fast learner) | Scrappy: cheaper to run; fewer connections |
| Startup employee #5 | $60,000 | x2 | Operations, Product | Has seen it all, including how it ends |
| Veteran | $60,000 | x1.8 | Operations, Leadership | Team morale holds under pressure; unfamiliar with the startup world |
| Immigrant founder | $40,000 | x2.1 | Resilience, Engineering | Visa and paperwork events; a strong global network |
| College student | $25,000 | x2.5 | Engineering, Product, Design and Craft; Network (professors as standing advisors) | Cheap to run. Professors on call as advisors help you raise and pitch; a campus gives you first users. Classes take some of your hours |
| College dropout, no money | $10,000 | x3 | Engineering or Product (pick one) | The hardest start; the biggest score |
Numbers are a first guess for the balance bots to tune. Keep every description kind: no background is a joke at someone's expense.

## Cofounders
The player is founder #1. They then pick up to four cofounders, each with a background from the same list plus a name, for a party of at most five.
Backgrounds fill the skill grid, so the team's skill coverage matters (a team with no sales skill finds enterprise pitching painful). Each cofounder takes
an equity share the player sets (the default splits evenly): equity is later diluted by every round and counts in the score. Fewer cofounders mean more
equity and less coverage. **Until the seed round the team is cofounders only.** At the Seed Round landmark hiring opens: open slots fill with first hires
(an engineer, a designer, a salesperson, a generalist) who cost salary and ask for option grants, and the team can then grow past five as abstract headcount.
Relationships between cofounders are tracked (a "friction" number); the Founder Fight event draws on it.

## Seed-round shopping (replaces Matt's General Store)
At the start you spend your pre-seed money, plus anything you raise from friends and family, at the "Supply Store" screen. The categories keep the original's feel:
- **Runway and cash buffer:** months of living and server costs set aside (the food).
- **Equipment:** laptops, desks, hardware (the oxen's replacement: a broken set slows work).
- **Cloud and tools credits:** servers and software. Run out and things slow or break.
- **Marketing budget:** the ammunition: spent in the pitch and growth mini-games.
- **Repair fund:** a pot for outages and tech debt (the spare parts).
- **Employee perks** (new): a perks package chosen per category, each with a monthly cost per person and an effect on morale and poaching:
  health insurance, remote and flexible hours, free lunch and snacks, learning budget, a retirement match, team offsites, a premium office, and equity refreshers.
  Too few perks raise burnout and poaching; too many raise the burn rate. Perks can be changed at the trail menu, with a delay before morale responds.
Prices change from stop to stop, as at the original's forts.

## The weekly loop (the status screen)
Shows: date (week and quarter), market weather, team health (per person, in words: good, fair, poor, very poor), cash and runway in weeks, burn per week,
work pace, burn rate, perks, product quality, next landmark and the distance to it. Menu: travel on, look at supplies, look at the map, change pace, change
burn rate, change perks, stop to rest (a sprint break: a week of recovery and slower progress), try to trade, pitch (the mini-games, where allowed), talk to people.
- **Work pace:** sustainable, crunch, death march. Faster traction, worse morale, more bugs and tech debt.
- **Burn rate:** lean, normal, lavish. Lean stretches runway and lowers morale and hiring power; lavish does the reverse.
- **Market weather** (the OT's weather): bull run, steady, rough, funding winter. It changes fundraising, hiring and customer deals, and shifts by season of the year and by chance.
- **Rest:** recovers morale and lowers tech debt; costs runway.

## Health: how people leave (replaces dysentery and the rest)
Each person has morale from 0 to 100, shown in words. Departures show an OT-style screen, "[Name] has burned out." Reasons: **burnout** (morale at zero, helped by crunch and
too few perks), **left for a big company** (a Big Tech offer; likelier for engineers and during funding winters), **poached by another startup** (likelier when your
equity and perks are weak, when a competitor just raised, or when the team lead is the star), **founder breakup** (friction too high), and **visa and personal events**.
The player can try a counter-offer (cash or equity) when told someone is thinking about leaving. If the player (founder #1) goes, the run ends.

## The pitch mini-games (replace hunting; two kinds)
Both are short (30 to 45 seconds), keyboard-friendly, and tuned by the team's skills, product quality and traction, and by market weather. Like the hunt, what you can
"carry home" is capped by your capacity: investors cap how much money you can sensibly take before dilution bites; clients cap how many contracts your team can deliver.
- **Investor pitch:** a fast Q&A. Investors sit at a table in the picture; their questions drift across the screen (traction, market size, team, moat, unit economics). You answer
  by moving to and pressing the matching answer key before the question leaves. Strong answers raise the check size and valuation; fumbles lower both. Outcome: a term sheet
  (cash in, equity out) or a pass.
- **Enterprise sales call:** a buying committee at a conference table: champion, economic buyer, security, legal, and procurement, each with a mood. You aim your response at the right
  person in the right order. Outcome: a signed contract (revenue and a delivery load), a pilot, or a stall.
Pitching costs marketing budget and a week of time; failures hurt morale a little and reputation a little.

## Rivers (hazards) and the crossing choice
Four options on each river screen, as in the original: **do it yourself** (free, risky), **ship a hack** (cheap, medium risk, adds tech debt), **hire a vendor or consultant** (cash, safe),
**wait** (costs weeks of runway; the market might improve or worsen). Success depends on skills, cash and weather. Rivers: Pre-seed River, Compliance River, Valley of Death, Down-Round Gap.

## Forts: accelerators, coworking spaces and conferences
Three kinds of stop, each with a picture and a menu:
- **Accelerator** (Demo Day): take a standard deal (cash for equity), meet mentors, get a network boost and a pitch practice round; high prestige, a weekly commitment.
- **Coworking space:** a cheaper rent and a talent board for hires and trades; random chats may give advice or leads.
- **Conference or trade show:** buy a booth to generate leads, make investor and client introductions, hire from the crowd; costs cash and a week; random celebrity VCs and rivals appear.
At every stop: buy and sell supplies, trade, and hear a mentor's advice (witty and real, e.g. about runway, dilution, hiring, and product-market fit).

## Random events (a first list for the writer; satire on top, a real lesson underneath)
Server outage, a competitor launches a copy, a lawsuit letter, a viral post, a key hire quits, an investor ghosts, a press feature, a founder fight, a hacker finds a bug,
a customer churns, a big customer wants a custom feature, an acqui-hire offer, a regulator knocks, a coworking neighbor shares a lead, a good-intent advisor wants equity, a Big Tech
layoff floods the hiring market, a funding winter begins, a board member disagrees, a perk causes a scandal, a lucky intro. About 60 events at first, each with two or three choices that cost
or earn something, with a one-line "why it matters" shown after.

## Exits, score and the graveyard
Endings: **IPO** (ring the bell), **acquisition** (offers vary, the player may negotiate), **profitable and independent** (ramen-profitable), **zombie startup** (alive but stuck), and **shutdown** (out of cash with no bridge,
no cofounders left, or the founder burned out). Score: exit value x equity owned, plus team health, product quality, customers and cash left, then multiplied by the founder background's multiplier. The end
screen is "What the trail taught you": a short, plain summary of what happened in terms of runway, burn multiple, dilution and product-market fit. Local graveyard of past runs with epitaphs; shared leaderboards are a later maybe.

## Building it (order of work)
1. Repo, rules and the **engine**: types, data tables, weekly tick, health, events engine, rivers, forts, exits, score, seeded random generator, unit tests, and a bot simulator that plays many
   runs per setting to tune balance (target for a sensible bot: roughly one in four runs reaches an exit; a careless bot rarely does).
2. In parallel once the types exist: **content** (backgrounds, events, landmarks, advice, epitaphs, lessons, store prices) as data files; **screens** (the text-grid renderer, status, store, menus, river, fort,
   landmark and tombstone screens, sprites and pictures, sound off by default); **mini-games** (the two pitches).
3. Play-testing by the maintainer, balance pass with the bots, accessibility pass (keyboard, contrast, reduced motion), then deploy to Pages and link from the Gorse Hill site.
Content rules: invented companies and people only; no real person, employer, investor or company named; satire aims at situations, never at a group of people.

## Still open (small; defaults chosen)
- Final title spelling and a name search for "Farthest Round" (a web game does not need App Store clearance, but a clash with a known product is still worth a look).
- Sound: decided 12-15, open-source sea shanties: a chip synthesizer, short effects and arranged public-domain shanties, off by default; see `docs/audio.md`.
- A shared leaderboard (default: later, needs a server).
