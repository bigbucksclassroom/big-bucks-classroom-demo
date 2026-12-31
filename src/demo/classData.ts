// The whole class's figures, as the screens ask for them. Every amount, average, share and point
// was worked out by the private engine's export step: this only looks up the day.

import { BADGE_ORDER, badgeWords } from '../kid/dataWords';
import { END_DATE, FIRST_DATE } from '../lib/classTime';
import type { Moment, MomentId } from './moments';
import { PLANS, SELL_DAY, type Plan } from './plans';
import { numberOf } from './rebuild';

/** Percents in savings, GICs and funds. They add up to 100. */
export type Mix = [savings: number, gic: number, funds: number];

export interface HomeFile {
  days: number[];
  count: number;
  /** How far prices are up since Year 1, Month 1, in percent. */
  prices_up: number[];
  /** Prices against 12 months earlier, in percent. Null in the first year. */
  inflation_now: (number | null)[];
  /** The compound average per year since Year 1, in percent. Null in the first year. */
  inflation_average: (number | null)[];
  average: { total: number[]; mix: Mix[] };
  /** `year_one` is what each total buys, in Year 1, Month 1 money. */
  students: Record<string, { total: number[]; year_one: number[]; mix: Mix[] }>;
  /** Who sold in the Year 6 drop, and whether it was everything. */
  sold: { id: string; on: number; all: boolean }[];
}

/** What each day's total buys later, if it doesn't grow: a row for each rate, a figure for each
 *  number of years. */
export interface LaterFile {
  days: number[];
  /** Inflation, in percent a year. */
  rates: number[];
  years: number[];
  buys: number[][][];
}
export interface LookAhead {
  total: number;
  years: number[];
  rows: { rate: number; buys: number[] }[];
}
export function lookAhead(f: LaterFile, home: HomeFile, id: string, day: number): LookAhead {
  const i = f.days.indexOf(day);
  if (i < 0) throw new Error(`Nothing to look ahead from on day ${day}`);
  return {
    total: classHome(home, id, day).total,
    years: f.years,
    rows: f.rates.map((rate, r) => ({ rate, buys: f.buys[i][r] })),
  };
}

export interface ClassHome {
  total: number;
  /** What it buys, in Year 1, Month 1 money. */
  yearOne: number;
  /** How far prices are up since then, in percent. */
  pricesUp: number;
  /** Percent per year: against 12 months ago, and on average since Year 1. Null in the first year. */
  inflation: { now: number; average: number } | null;
  average: number;
  mix: Mix;
  averageMix: Mix;
  /** Totals so far, a point for each day the clock can show. */
  line: { you: number[]; average: number[] };
  /** Once the drop's sales are in: how many others sold. */
  drop: { others: number; count: number } | null;
}
export function classHome(f: HomeFile, id: string, day: number): ClassHome {
  const i = f.days.indexOf(day);
  const mine = f.students[id];
  if (i < 0 || !mine) throw new Error(`No class figures for ${id} on day ${day}`);
  const now = f.inflation_now[i];
  const average = f.inflation_average[i];
  return {
    total: mine.total[i],
    yearOne: mine.year_one[i],
    pricesUp: f.prices_up[i],
    inflation: now === null || average === null ? null : { now, average },
    average: f.average.total[i],
    mix: mine.mix[i],
    averageMix: f.average.mix[i],
    line: { you: mine.total.slice(0, i + 1), average: f.average.total.slice(0, i + 1) },
    drop:
      day > SELL_DAY
        ? { others: f.sold.filter((s) => s.on <= day && s.id !== id).length, count: f.count }
        : null,
  };
}

/** From Year 7, Month 6 on, both paths from the drop are compared. */
export const PATHS_DAY = numberOf(FIRST_DATE, `${Number(FIRST_DATE.slice(0, 4)) + 6}-06-01`);
export const LAST = numberOf(FIRST_DATE, END_DATE);

export interface Paths {
  hold: number;
  sell: number;
}
export function bothPaths(f: HomeFile, plan: Plan, day: number): Paths | null {
  const i = f.days.indexOf(day);
  if (day < PATHS_DAY || i < 0) return null;
  return { hold: f.students[plan.hold].total[i], sell: f.students[plan.sell].total[i] };
}
/** The first interest, worked out by the engine. Fractions of a cent are strings, as written. */
export interface FirstInterest {
  rate: string;
  days_in_year: number;
  days: number;
  parts: { balance_cents: number; days: number; one_day: string; adds: string }[];
  total: string;
  paid_cents: number;
}
/** How long "Check the math" stays up as the clock moves on from the first interest. */
export const MATH_DAYS = 28;

export type PatienceReason = 'drops' | 'years' | 'gics' | 'mix';
export interface PatienceFile {
  month_ends: number[];
  students: Record<string, { points: number[]; reasons: Record<PatienceReason, number[]> }>;
}
export interface Patience {
  points: number;
  /** What earned them, leaving out anything that hasn't yet. They add up to the points. */
  reasons: { key: PatienceReason; points: number }[];
}
const monthsCounted = (f: { month_ends: number[] }, day: number) =>
  f.month_ends.filter((n) => n <= day).length;

/** A student's own points at the newest month's end; null in the first month, before any. */
export function myPatience(f: PatienceFile, id: string, day: number): Patience | null {
  const m = monthsCounted(f, day) - 1;
  const me = f.students[id];
  if (m < 0 || !me) return null;
  return {
    points: me.points[m],
    reasons: (Object.entries(me.reasons) as [PatienceReason, number[]][])
      .map(([key, points]) => ({ key, points: points[m] }))
      .filter((r) => r.points > 0),
  };
}

export interface Ranked {
  id: string;
  name: string;
  nickname: string;
  points: number;
  /** A tie shares one. */
  place: number;
}
/** The whole class by points, for the teacher; null in the first month. */
export function patienceRanking(
  days: DaysFile,
  summary: SummaryFile,
  day: number,
): Ranked[] | null {
  const m = monthsCounted(summary, day) - 1;
  if (m < 0) return null;
  return summary.students
    .map((s) => ({
      id: s.id,
      name: days.students.find((d) => d.id === s.id)!.name,
      nickname: s.nickname,
      points: s.points[m],
      place: s.place[m],
    }))
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
}
/** The reveal's top 5 by patience: nicknames and points at the end. Everybody in a tie is in it, so
 *  it can be more than five. */
export const topPatience = (summary: SummaryFile): Omit<Ranked, 'name'>[] =>
  summary.students
    .map((s) => ({
      id: s.id,
      nickname: s.nickname,
      points: s.points.at(-1)!,
      place: s.place.at(-1)!,
    }))
    .filter((r) => r.place <= 5)
    .sort((a, b) => a.place - b.place || a.nickname.localeCompare(b.nickname));
export const planOf = (id: string) => PLANS.find((p) => p.hold === id || p.sell === id);

// ---------------------------------------------------------------- the teacher's class list

export interface DaysFile {
  days: number[];
  students: { id: string; name: string; nickname: string; total: number[]; mix: Mix[] }[];
}
export type DropEvent =
  | { event: 'held'; during: string }
  | { event: 'sold'; during: string; on: number; funds: string[]; cents: number; all: boolean };
export interface SummaryFile {
  month_ends: number[];
  periods: Record<'year6_drop' | 'year8_slide', [from: number, to: number]>;
  students: {
    id: string;
    nickname: string;
    /** Cents, at each month's end. */
    total: number[];
    badges: { badge: string; on: number }[];
    events: DropEvent[];
    points: number[];
    /** Their place by points: a tie shares one. */
    place: number[];
  }[];
}
export interface ClassRow {
  id: string;
  name: string;
  nickname: string;
  total: number;
  mix: Mix;
  badges: { key: string; name: string }[];
  /** "Sold in the Year 6 drop", for each big drop so far. */
  sold: string[];
}
const DROPS = [
  { key: 'year6_drop', name: 'the Year 6 drop' },
  { key: 'year8_slide', name: 'the Year 8 slide' },
] as const;
/** A drop has its name once the clock reaches its moment; until then, only what can be seen. */
const nameIt = (key: MomentId, day: number, moments: Moment[]) =>
  moments.some((m) => m.id === key && m.day <= day);

/** The badges somebody in the class earns, in the order they always show in. */
export const classBadges = (summary: SummaryFile) =>
  BADGE_ORDER.filter((key) =>
    summary.students.some((s) => s.badges.some((b) => b.badge === key)),
  ).map((key) => ({ key, ...badgeWords(key) }));

export function classRows(
  days: DaysFile,
  summary: SummaryFile,
  day: number,
  moments: Moment[],
): ClassRow[] {
  const i = days.days.indexOf(day);
  if (i < 0) throw new Error(`No class figures on day ${day}`);
  return days.students.map((s) => {
    const more = summary.students.find((x) => x.id === s.id)!;
    return {
      id: s.id,
      name: s.name,
      nickname: s.nickname,
      total: s.total[i],
      mix: s.mix[i],
      badges: more.badges
        .filter((b) => b.on <= day)
        .sort((a, b) => BADGE_ORDER.indexOf(a.badge) - BADGE_ORDER.indexOf(b.badge))
        .map((b) => ({ key: b.badge, name: badgeWords(b.badge).name })),
      sold: DROPS.flatMap((d) => {
        const e = more.events.find((x) => x.event === 'sold' && x.during === d.key);
        if (e?.event !== 'sold' || e.on > day) return [];
        const when = nameIt(d.key, day, moments) ? `in ${d.name}` : 'as prices fell';
        return [`Sold ${e.all ? 'everything' : 'some'} ${when}`];
      }),
    };
  });
}

const students = (n: number) => (n === 1 ? '1 student' : `${n} students`);
/** One line about the class right now. */
export function spotlight(
  summary: SummaryFile,
  rows: ClassRow[],
  day: number,
  moments: Moment[],
): string {
  const latest = [...DROPS].reverse().find((d) => day >= summary.periods[d.key][0]);
  if (!latest) {
    const all = rows.filter((r) => r.mix.every((p) => p > 0)).length;
    return day === 1
      ? 'Everyone starts with $1,000.'
      : `${students(all)} of ${rows.length} ${all === 1 ? 'has' : 'have'} money in savings, GICs and funds.`.replace(
          ' students of ',
          ' of ',
        );
  }
  const sold = summary.students.filter((s) =>
    s.events.some((e) => e.event === 'sold' && e.during === latest.key && e.on <= day),
  ).length;
  const named = nameIt(latest.key, day, moments);
  if (sold === 0)
    return `Funds are falling${named ? ` in ${latest.name}` : ''}. Nobody has sold so far.`;
  return `${students(sold)} sold ${named ? `during ${latest.name}` : 'as prices fell'}. ${rows.length - sold} held on.`;
}
