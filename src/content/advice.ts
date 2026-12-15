/**
 * Advice from the old hands at each kind of outpost: witty and real, about runway, dilution, hiring, product-market fit and teams.
 * The speakers are invented and unnamed. Each line says something true in startup terms.
 */
import type { StopKind } from '../engine/types';

export const ADVICE: Partial<Record<StopKind, string[]>> = {
  // The patron dinner (accelerator): money, prestige, dilution.
  'fort-accelerator': [
    'An old captain says: "Runway is time. Every dollar you save is a day you get to be wrong and still try again."',
    'A patron murmurs: "Raise when you do not need to. Investors can smell a deadline from two harbours away."',
    'A retired purser taps the table: "Dilution is the price of speed. Pay it on purpose, not by accident."',
    'The host leans in: "A cheque with strings is still a cheque with strings. Read the terms before you read the compliments."',
    'A navigator by the fire: "Raise enough for eighteen months, not twelve. The second year always costs more than the chart says."',
    'A sponsor shrugs: "Prestige is lovely and it pays no wages. Ask what the dinner does for your next six weeks."',
    'A quiet mentor: "Pitch the voyage, not the ship. Investors fund where you are going and how you will know you are lost."',
  ],
  // The whaling station (coworking): hiring, customers, teams.
  'fort-coworking': [
    'A harpooner turned bookkeeper: "Hire slowly. The wrong first five people are harder to fix than a wrong first version."',
    'The stove-keeper grins: "Ask a customer what they would pay today. \'Nice idea\' is not a price."',
    'A cooper at the long table: "Talk to your officers before the tension has a name. Small chats are cheaper than big fights."',
    'A deckhand with a cup of tea: "Do the thing that does not scale first. Write to the first twenty customers by hand."',
    'A station clerk: "Count your weeks of stores every Monday. People who count rarely get surprised."',
    'An old boatswain: "When two good people disagree, write down who decides. Then let them disagree in peace."',
    'A trader by the door: "Keep a routine. A crew with a timetable survives a bad month; a crew without one invents a worse one."',
  ],
  // The lecture circuit (conference): product-market fit, sales, burn.
  'fort-conference': [
    'A lecturer between slides: "Product-market fit feels like being pulled forward. If you are pushing, keep looking."',
    'A stallholder sighs: "Everyone at the exhibition is selling. The useful person is the one asking you a question."',
    'A speaker in the hallway: "Burn multiple matters: how many dollars do you spend for each new dollar of revenue? Under two is good."',
    'A printer with a stack of leaflets: "A badge scan is not a lead. A reply is a lead. A meeting is a lead with legs."',
    'A fellow traveller: "Churn is a leak below the waterline. Fill it before you buy a bigger sail."',
    'A chairwoman at the podium: "Say what you do in one sentence. If it takes two, they have already gone for tea."',
    'A rival\'s clerk, kindly: "Do not copy the competitor. Do the one thing they are too big to do."',
  ],
};
