/**
 * Every number that tunes the feel of the game lives here. Content (prices, events, backgrounds)
 * lives in src/content; formulas live in the engine; the knobs live here.
 */
import type { BurnRate, Pace, RoundKind, Weather } from './types';

export const T = {
  // ---- the trail
  maxWeeks: 130, // past this the company is a zombie
  trailLength: 2000,
  weeksPerQuarter: 13,
  weatherEvery: 6, // weeks between weather re-rolls

  // ---- traction per week
  baseTraction: 14,
  pace: { sustainable: 1, crunch: 1.3, 'death-march': 1.6 } as Record<Pace, number>,
  activityTractionMult: 0.4, // a pitch or fort week
  coverageWeight: 0.55, // how much skill coverage matters (0..1)
  headcountExponent: 0.05,
  soloTractionMult: 1.3, // a lone founder has no meetings to hold: a bonus that ends with the first hire
  wordOfMouthScale: 500, // traction grows with customers: x (1 + customers / this), so a company that has found its market speeds up
  wordOfMouthCap: 400, // customers beyond this add nothing more
  tractionDragScale: 9000, // the farther south, the slower each point comes: traction is divided by 1 + traction / this
  productFloor: 0.3,
  productSpan: 1,
  debtDrag: 0.004, // traction lost per point of tech debt
  moraleFloor: 0.7,
  brokenEquipment: 30,
  brokenEquipmentMult: 0.75,
  weatherTraction: { 'bull-run': 1.15, steady: 1, rough: 0.88, 'funding-winter': 0.8 } as Record<Weather, number>,
  needsTechBelow: 3, // best engineering skill under this triggers the needsTech mod

  // ---- product, debt, customers
  productGainBase: 1.1,
  productDecayPerDebt: 0.01, // product quality lost per week per tech-debt point
  paceDebt: { sustainable: 0.25, crunch: 1.0, 'death-march': 2.4 } as Record<Pace, number>,
  restDebtRelief: 6,
  repairAutoSpend: 600, // dollars per week the repair fund spends to cut debt
  repairDebtPerDollar: 1 / 600,
  customersPerTraction: 0.3,
  customerChurn: 0.012, // per week
  weeklyRevenuePerCustomer: 50,
  equipmentDecay: 0.6, // condition points per week
  enterpriseWeeklyRevenue: 600,
  revenueFlag: 'revenue-on', // set at First Paying Customer

  // ---- money
  founderSalary: 1500,
  fixedWeekly: 1600,
  overheadPerPerson: 500, // laptop, software and admin per head per week
  costGrowthScale: 500, // the supply line lengthens: salaries, rent and overhead grow by 1 + traction / this (0 = off)
  bootstrapMult: 0.55, // founders live frugally and work from the kitchen until the first round closes
  coworkRentSaving: 350,
  serverBase: 150,
  serverPerCustomer: 1.2,
  burnMult: { lean: 0.82, normal: 1, lavish: 1.35 } as Record<BurnRate, number>,
  lowRunwayStress: 8, // weeks of runway under which people worry
  runwayCap: 999,

  // ---- morale (weekly deltas)
  paceMorale: { sustainable: 1.2, crunch: -2.2, 'death-march': -6 } as Record<Pace, number>,
  burnMorale: { lean: -0.9, normal: 0, lavish: 0.9 } as Record<BurnRate, number>,
  restMorale: 12,
  baselineMorale: 65,
  baselinePull: 0.03,
  stressMorale: -1.8,
  perkNeed: 5, // perk score a team needs to feel looked after
  perkMoraleScale: 0.45, // weekly morale per point of perk score above or below need
  perkResponse: 0.12, // how fast the felt perk score moves toward the target (the delay)
  startMorale: 72,
  talkMorale: 7,
  talkFriction: -12,
  overloadMorale: -1.5,

  // ---- friction
  frictionCrunch: 0.8,
  frictionCash: 0.5, // when runway is short
  frictionDecay: 0.35, // weekly drift down
  frictionPerEquityGap: 0.05, // per percentage point away from the mean (founders)
  offsiteFriction: -0.8,

  // ---- departures (weekly chances)
  burnoutAt: 3,
  bigCoBase: 0.0035,
  bigCoEngineer: 1.8,
  bigCoWinter: 1.8,
  bigCoRough: 1.25,
  bigCoAlumnus: 2,
  poachBase: 0.004,
  poachLowEquity: 1.5, // equity under lowEquityBelow percent
  lowEquityBelow: 3,
  poachStar: 2,
  poachShortfall: 0.16, // extra chance multiplier per perk point short of need
  poachCompetitorRaised: 1.6,
  breakupFrom: 62, // friction at which breakup risk starts
  breakupPerPoint: 0.004,
  departureGraceWeeks: 20, // the crew has just signed the articles: nobody is lured away by a big company or a rival before this week
  visaBase: 0.0004,
  visaTrait: 10,
  contentMorale: 60, // morale at which a person who has enough perks feels settled
  contentRiskMult: 0.1, // their chance of being lured away is multiplied by this
  moraleRiskScale: 0.04, // risk x (1 + (50 - morale) x this) for morale under 50
  staffRiskPerHead: 0.0035,
  leaverKeeps: 0.4, // share of a leaver's equity that stays with them
  counterCashWeeks: 14, // counter-offer in weeks of salary
  counterEquity: 1.2, // percent
  counterCashChance: 0.62,
  counterEquityChance: 0.55,
  counterMoraleBonus: 0.0015, // success chance per morale point over 50 (minus under)
  counterWarnReasons: ['big-company', 'poached'] as const,

  // ---- hiring
  hireFeeWeeks: 3, // fee in weeks of salary
  hireBaseChance: 0.72,
  hireBurnChance: { lean: -0.2, normal: 0, lavish: 0.14 } as Record<BurnRate, number>,
  hireWeatherChance: { 'bull-run': -0.08, steady: 0, rough: 0.05, 'funding-winter': 0.12 } as Record<Weather, number>,
  hirePerkChance: 0.02, // per perk point
  hireFailFeeShare: 0.25,
  boardFeeShare: 0.6,
  boardChanceBonus: 0.12,
  crowdChanceBonus: 0.08,
  hireWeatherCost: { 'bull-run': 1.25, steady: 1, rough: 0.95, 'funding-winter': 0.85 } as Record<Weather, number>,
  namedSlots: 5, // named people before extra hires become abstract headcount
  staffCoverage: 0.25, // skill per extra staff in their area
  deliveryPerPerson: 1.3,
  baseDeliveryCapacity: 1,

  // ---- funding
  roundMinTraction: { preseed: 60, seed: 450, 'series-a': 880, bridge: 0, 'down-round': 0 } as Record<RoundKind, number>,
  roundBasePre: { preseed: 1_800_000, seed: 6_000_000, 'series-a': 26_000_000, bridge: 0, 'down-round': 0 } as Record<RoundKind, number>,
  roundMaxDilution: { preseed: 12, seed: 20, 'series-a': 22, bridge: 14, 'down-round': 30 } as Record<RoundKind, number>,
  roundMinDilution: { preseed: 5, seed: 10, 'series-a': 12, bridge: 6, 'down-round': 18 } as Record<RoundKind, number>,
  downRoundFactor: 0.55,
  downRoundMorale: -10,
  downRoundReputation: -8,
  bridgeWeeks: 10, // an emergency bridge funds this many weeks of gross burn
  bridgeDilution: [12, 20],
  bridgeMorale: -6,
  maxBridges: 2,
  investorCooldown: 8,
  enterpriseCooldown: 6,
  pitchMarketingCost: 2500,
  pitchFatigue: 0.06, // each failed investor pitch lowers the next ones' quality for a while
  pitchFatigueWeeks: 12,
  pitchFailMorale: -3,
  pitchFailReputation: -2,
  pitchPerformanceWeight: 0.4, // investor pitch quality: the mini-game performance...
  pitchSkillWeight: 0.16, // ...and the best sales and finance skills in the team
  investorPass: 0.66, // quality needed for a term sheet (plus round hardness)
  roundHardness: { preseed: -0.3, seed: 0.04, 'series-a': 0.1, bridge: -0.1, 'down-round': -0.2 } as Record<RoundKind, number>,
  weatherFundraise: { 'bull-run': 1.3, steady: 1, rough: 0.75, 'funding-winter': 0.5 } as Record<Weather, number>,
  weatherFundraisePass: { 'bull-run': -0.05, steady: 0, rough: 0.05, 'funding-winter': 0.1 } as Record<Weather, number>,
  weeksOfBurnCap: 78, // investors cap checks at this many weeks of gross burn per round
  minCheck: { preseed: 120_000, seed: 600_000, 'series-a': 3_000_000, bridge: 100_000, 'down-round': 800_000 } as Record<RoundKind, number>,
  negotiateBase: 0.35,
  negotiateUp: 0.1,
  negotiateDown: 0.12,
  negotiateWithdraw: 0.3, // chance a failed negotiation withdraws the offer
  friendsFamilyAmount: 40_000,
  friendsFamilyDilution: 4,
  cofounderSavingsShare: 0.1,

  // ---- enterprise pitch
  enterpriseContract: 0.7,
  enterprisePilot: 0.5,
  pilotCash: 8000,
  pilotReputation: 3,

  // ---- forts
  acceleratorCash: 120_000,
  acceleratorEquity: 6,
  acceleratorReputation: 8,
  acceleratorTractionDrag: -0.12, // weekly commitment
  acceleratorWeeks: 12,
  mentorNetwork: 0.5,
  practiceFundraise: 0.12,
  practiceWeeks: 20,
  cheapDeskCost: 1500,
  boothCost: 9000,
  boothCustomers: 18,
  boothReputation: 4,
  introNetwork: 0.5,
  introCost: 3000,
  introFundraise: 0.1,
  introWeeks: 20,
  chatLeadChance: 0.4,
  chatCustomers: 6,

  // ---- rivers
  riverSkillStep: 0.07,
  riverWeather: { 'bull-run': -0.08, steady: 0, rough: 0.07, 'funding-winter': 0.14 } as Record<Weather, number>,
  riverHackFail: 0.3,
  riverHackSkillStep: 0.03,
  riverVendorFail: 0.04,
  riverWaitEasing: 0.05,
  riverCashHelp: 0.1, // DIY: a cushion when cash is plentiful
  riverMinFail: 0.05,

  // ---- events
  eventChance: 0.45,
  eventFreeWeeks: 4,
  gambleMin: 0.05,
  gambleMax: 0.95,

  // ---- weather transitions (weights)
  weatherNext: {
    'bull-run': { 'bull-run': 5, steady: 4, rough: 1, 'funding-winter': 0.3 },
    steady: { 'bull-run': 2, steady: 6, rough: 2, 'funding-winter': 0.4 },
    rough: { 'bull-run': 0.5, steady: 3, rough: 4, 'funding-winter': 1.5 },
    'funding-winter': { 'bull-run': 0.1, steady: 1.5, rough: 3, 'funding-winter': 4 },
  } as Record<Weather, Record<Weather, number>>,
  seasonBias: [1.15, 1, 0.9, 1.05], // weight on bull-run and steady by quarter (Q1..Q4)

  // ---- score and exits
  ipoMinProduct: 45,
  ipoMinRevenueWeekly: 32_000,
  ipoRevenueMultiple: 14, // x annual revenue
  ipoValuationFloor: 1.6, // x last valuation
  acquisitionRevenueMultiple: 5,
  acquisitionValuationShare: 0.7,
  acquisitionProductBase: 0.7,
  acquisitionProductSpan: 0.6,
  acquisitionMinValue: 1_500_000,
  ramenRevenueMultiple: 3.2,
  zombieRevenueMultiple: 0.8,
  healthPoints: 1200, // x average morale (0..100)
  productPoints: 1500, // x product quality (0..100)
  customerPoints: 350, // per customer
  cashPoints: 1, // per dollar left
  shutdownScoreShare: 0.25, // a shutdown keeps this share of the non-exit points
  zombieScoreShare: 0.6,
  // "Everyone comes home": scored for the crew, not for valuation
  crewMinPeople: 2, // a lone founder is not a crew
  crewMinMorale: 45, // "fair" or better
  crewSurvivorPoints: 40_000, // per person still aboard
  crewMoralePoints: 3000, // x average morale (0..100)
  crewWeekPoints: 1500, // per week the team stayed together

  // ---- supplies
  weeksPerMonth: 4.33,
  priceIndexRange: [0.85, 1.3] as [number, number],
  sellBack: 0.5, // fraction refunded when selling supplies
  tradeLoss: 0.25,
  startingEquipment: 70,
  hireSkillJitter: 1,
} as const;
