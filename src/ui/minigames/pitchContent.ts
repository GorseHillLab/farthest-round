/** Words for the two pitch mini-games. Invented text only; investors are "the patrons", clients "the rights buyers". */

export type Topic = "traction" | "market" | "team" | "moat" | "economics";

/** The four answer slots of the investor pitch. */
export const ANSWER_LABELS = ["NUMBERS", "MARKET", "TEAM", "EDGE"] as const;

/** Which answer slot answers which topic. */
export const TOPIC_ANSWER: Record<Topic, 0 | 1 | 2 | 3> = {
  traction: 0,
  economics: 0,
  market: 1,
  team: 2,
  moat: 3,
};

export const TOPICS: readonly Topic[] = ["traction", "economics", "market", "team", "moat"];

/** Plain questions name the topic; subtle ones only hint at it (more of them when the pitch is weak). */
export const QUESTIONS: Record<Topic, { plain: readonly string[]; subtle: readonly string[] }> = {
  traction: {
    plain: ["How many customers pay you?", "What is your growth each month?", "How many people use it daily?"],
    subtle: ["Who is using it today?", "What changed since spring?", "Is the crowd still growing?"],
  },
  economics: {
    plain: ["What are your unit economics?", "What does a sale cost you?", "How long does your cash last?"],
    subtle: ["Do you earn more than you spend?", "What does one sale leave you?", "When does the stove pay for itself?"],
  },
  market: {
    plain: ["How big is your market?", "Who are your buyers?", "Is the market growing?"],
    subtle: ["How far can this sail?", "Who else needs it?", "Is the harbour big enough?"],
  },
  team: {
    plain: ["Tell us about your team.", "Who runs the company?", "Why are you the right crew?"],
    subtle: ["Who stays if it gets hard?", "Why you, of all people?", "Who steers when you sleep?"],
  },
  moat: {
    plain: ["What is your moat?", "Can a rival copy you?", "What do you own that lasts?"],
    subtle: ["What stops the next crew?", "Why would they stay with you?", "What is hard to rebuild?"],
  },
};

export const CHATTER = ["*cough*", "hmm...", "*wind*", "psst...", "*rustle*", "murmur..."] as const;

export type Role = "champion" | "buyer" | "security" | "legal" | "procurement";
export const ROLES: readonly Role[] = ["champion", "buyer", "security", "legal", "procurement"];
export const ROLE_LABEL: Record<Role, string> = {
  champion: "CHAMPION",
  buyer: "BUYER",
  security: "SECURITY",
  legal: "LEGAL",
  procurement: "PURSER",
};
export const ROLE_LONG: Record<Role, string> = {
  champion: "The champion",
  buyer: "The money buyer",
  security: "Security",
  legal: "Legal",
  procurement: "The purser",
};
/** Which response a person usually wants first. */
export const ROLE_FIRST_WANT: Record<Role, 0 | 1 | 2> = {
  champion: 0,
  buyer: 1,
  security: 0,
  legal: 2,
  procurement: 1,
};

/** The three response types of the sales call. */
export const RESPONSE_LABELS = ["SHOW", "COUNT", "PROMISE"] as const;
export const RESPONSE_HINTS = ["a demo", "the figures", "terms"] as const;

export const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
