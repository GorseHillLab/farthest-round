/** Mentor advice: three lines per fort type. TODO(content): the writer may add more; keep each witty and real. */
import type { StopKind } from '../engine/types';

export const ADVICE: Partial<Record<StopKind, string[]>> = {
  'fort-accelerator': [
    'Runway is time. Every dollar you save is a day you get to be wrong and still try again.',
    'Raise when you do not need to. Investors can smell a deadline from two states away.',
    'Dilution is the price of speed. Pay it on purpose, not by accident.',
  ],
  'fort-coworking': [
    'Hire slowly. The wrong first five people are harder to fix than a wrong first version.',
    'Ask a customer what they would pay today. "Nice idea" is not a price.',
    'Talk to your cofounders before the tension has a name. Small chats are cheaper than big fights.',
  ],
  'fort-conference': [
    'Product-market fit feels like being pulled forward. If you are pushing, keep looking.',
    'Everyone at the booth is selling. The useful person is the one asking a question.',
    'Burn multiple matters: how many dollars do you spend for each new dollar of revenue?',
  ],
};
