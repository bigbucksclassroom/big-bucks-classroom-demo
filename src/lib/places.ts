/** Each score's place, best first: 1 more than how many are ahead of it, so a tie shares one. */
export const placesOf = (scores: number[]): number[] =>
  scores.map((s) => 1 + scores.filter((other) => other > s).length);

const ENDINGS: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
const rule = new Intl.PluralRules('en', { type: 'ordinal' });
/** 1st, 2nd, 3rd, 4th, 11th. */
export const ordinal = (n: number) => `${n}${ENDINGS[rule.select(n)]}`;
