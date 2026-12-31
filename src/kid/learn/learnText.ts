// The wording for the learning features. Every amount comes from the data; these only
// put words around them.

import { classDay, dayWords, END_DATE, formatMonth, onDay } from '../../lib/classTime';
import { formatRate } from '../../lib/format';
import { formatCents } from '../../lib/money';

/** Wherever interest shows, and in the glossary. */
export const ROUNDING =
  'This demo rounds interest up to the next cent, in your favour. Banks usually round to the nearest cent.';

export const TEXT = {
  // Modes
  simpler: 'Simpler view',
  moreDetail: 'More detail',
  simplerNote: 'Larger numbers and less detail. You can switch back at any time.',
  // Inflation: a question, and a Show / Hide tag.
  reallyWorth: 'What is my money really worth?',
  worthWhy:
    'Inflation means prices rise over time, so the same money buys a little less each year.',
  rightNowHow: '(prices compared with 12 months ago)',
  aheadRate: 'Inflation per year',
  aheadStacked: 'inflation per year',
  today: '≈ today',
  todayHeard: "closest to today's inflation",
  aheadAbove: 'Prices are rising faster than anything in this table right now.',
  show: 'Show',
  hide: 'Hide',
  // What-if
  whatIfTitle: 'What if?',
  whatIfIntro:
    "Here's what would have happened if all the money you put in had gone into just one place.",
  whatIfYours: 'What you have',
  whatIfSavings: 'All in savings',
  whatIfGics: 'All in 1-year GICs',
  whatIfTech: 'All in the Tech Fund',
  whatIfClose: 'Different choices do better at different times. Nobody can know ahead of time.',
  whatIfNone: "Once you've put money in, you'll see what would have happened with it here.",
  whatIfHow: 'How was this calculated?',
  whatIfHowLines: [
    'Each case uses your deposits and withdrawals, on the days they happened.',
    'Savings: the savings rate on each day, with interest paid on the 1st, like your savings.',
    "1-year GICs: each deposit buys a 1-year GIC that day, at that day's rate. When one matures, all of it goes into a new one. (The $10 smallest GIC is left out.)",
    'The Tech Fund: each deposit buys at the next market close. Dividends are paid like yours.',
    'A withdrawal comes out the way it would: from savings, by selling units, or by breaking a GIC early (which pays no interest).',
    'Interest counts when it would be paid, just like your money.',
  ],
  // Markets
  marketsTitle: 'Compare the markets',
  marketsIntro: 'Same time, different markets. Each fund follows a different group of companies.',
  marketsRanges: {
    '1M': '1M',
    '3M': '3M',
    '1Y': '1Y',
    '2Y': '2Y',
    start: 'Since you started',
  } as Record<string, string>,
  // Reflection
  reflectTitle: 'Why did you sell?',
  reflectNote: 'In the full version, your teacher can see this. In this demo, nothing is saved.',
  reflectSkipNote: 'You can skip this.',
  reflectSave: 'Save',
  reflectSkip: 'Skip',
  reflectSaved: 'Saved. You can find it in your history.',
  whyISold: 'Why I sold:',
  // Interest
  rounding: ROUNDING,
  // Statements
  statementsLink: 'Your statements',
  statementsTitle: 'Your statements',
  statementsIntro:
    'Each month: where your money started, what came in and went out, what it earned, and where it ended.',
  start: 'Starting balance',
  moneyIn: 'Money in',
  moneyOut: 'Money out',
  interest: 'Interest',
  dividends: 'Dividends',
  fundGains: 'Fund gains or losses',
  fixes: 'Corrections',
  earned: 'Earned',
  end: 'Ending balance',
  print: 'Print or save as PDF',
  checking: 'This statement is being checked and will be available soon.',
  none: 'Your first statement comes at the end of your first month.',
} as const;

/** "Year 2, Month 12 statement": a statement's heading. */
export const statementName = (month: string) => `${formatMonth(month)} statement`;

const monthOnly = (month: string) => `Month ${classDay(month).month}`;

export const readyOn = (month: string, readyDay: string) =>
  `Your ${monthOnly(month)} statement will be ready ${onDay(readyDay)}.`;

/** Under a statement: this month's savings interest is paid on day 1 of the next, so it's on that
 * month's. (The class ends before the one after Year 10, Month 12.) */
export function interestNote(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const next = `${m === 12 ? y + 1 : y}-${String((m % 12) + 1).padStart(2, '0')}-01`;
  const paid = `Your ${monthOnly(month)} interest is paid ${onDay(next)}`;
  return next === END_DATE
    ? `${paid}.`
    : `${paid}, so it shows on your ${monthOnly(next)} statement.`;
}

export const startLine = (from: string, opened: boolean) =>
  opened ? `${TEXT.start} (${dayWords(from)}, when your account opened)` : TEXT.start;

export const gicsGrowing = (n: number) =>
  n > 0
    ? `GIC interest is paid when each GIC matures. ${n === 1 ? '1 is' : `${n} are`} still growing.`
    : null;

export const inYears = (n: number) => (n === 1 ? 'In 1 year' : `In ${n} years`);
/** Over the look-ahead table, so it isn't read as a forecast. */
export const ifStopped = (total: number) =>
  `If your ${formatCents(total)} stopped growing, here's what it would buy:`;
/** The table's rate nearest today's, to the whole percent: null for none, 'above' past the last. */
export function nearestRate(now: number | null, rates: number[]): number | 'above' | null {
  if (now === null) return null;
  if (now > Math.max(...rates)) return 'above';
  return rates.find((r) => r === Math.round(now)) ?? null;
}

export const rightNow = (rate: number) => `Inflation right now: ${formatRate(rate)} per year`;
export const sinceYearOne = (average: number, total: number, yearOne: number) =>
  `Since Year 1: prices have risen an average of ${formatRate(average)} per year, so your ${formatCents(total)} buys what ${formatCents(yearOne)} did in Year 1.`;
/** The first year, before there are 12 months to compare: how much prices are up (in percent, to one decimal), and what the total buys because of it. */
export const yearOneLine = (up: number, total: number, yearOne: number) =>
  `Prices are up ${up === 0 && total !== yearOne ? 'less than 0.1' : up}% since Year 1, so your ${formatCents(total)} buys what ${formatCents(yearOne)} did then.`;
