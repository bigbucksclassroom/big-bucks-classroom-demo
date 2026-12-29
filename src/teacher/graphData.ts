// What the class graph draws on a day. The band, the middle students and everyone's finish were
// worked out by the engine (docs/demo-data.md): this looks them up, and works out where they go.

import type { PlanId } from '../demo/plans';

export interface GraphFile {
  days: number[];
  count: number;
  low: number[];
  low_who: string[];
  high: number[];
  high_who: string[];
  middle: number[];
  middle_who: string[];
  plans: Record<PlanId, { count: number; middle: number[]; who: string[] }>;
  held: { from: number; count: number };
  markers: { drop: number; rates_rise: number };
  dots: { id: string; plan: PlanId; total: number; sold_on: number | null }[];
}

/** The figures over the graph. How many held is only there once the drop has happened. */
export function tilesAt(g: GraphFile, day: number) {
  const i = g.days.indexOf(day);
  return {
    count: g.count,
    held: day >= g.held.from ? g.held.count : null,
    middle: g.middle[i],
    low: g.low[i],
    high: g.high[i],
  };
}

/** The lines somebody can point at: the three middle students, and the edges of the band. */
export const LINES = ['funds', 'balanced', 'saver', 'high', 'low'] as const;
export type Line = (typeof LINES)[number];

/** Who a line is on a day, and their total. */
export function whoAt(g: GraphFile, line: Line, i: number) {
  const [id, total] =
    line === 'high'
      ? [g.high_who[i], g.high[i]]
      : line === 'low'
        ? [g.low_who[i], g.low[i]]
        : [g.plans[line].who[i], g.plans[line].middle[i]];
  const { plan, sold_on } = g.dots.find((d) => d.id === id)!;
  const day = g.days[i];
  const choice: 'held' | 'sold' | null =
    sold_on !== null && day >= sold_on ? 'sold' : day >= g.held.from ? 'held' : null;
  return { id, plan, total, day, choice };
}

/** Round dollar marks (in cents) for an axis over a range, about `want` of them, both ends in. */
export function ticks(low: number, high: number, want: number): number[] {
  const STEPS = [100_00, 200_00, 250_00, 500_00, 1000_00, 2000_00];
  const step = STEPS.find((s) => (high - low) / s <= want) ?? STEPS[STEPS.length - 1];
  const from = Math.floor(low / step);
  const to = Math.max(Math.ceil(high / step), from + 1);
  return Array.from({ length: to - from + 1 }, (_, n) => (from + n) * step);
}

/** Moves labels down, then back up, so none is within `gap` of another or past an end. */
export function spread(wanted: number[], gap: number, bottom: number): number[] {
  const order = wanted.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  order.forEach((o, n) => {
    if (n > 0) o.y = Math.max(o.y, order[n - 1].y + gap);
  });
  for (let n = order.length - 1, most = bottom; n >= 0; n--) {
    order[n].y = Math.min(order[n].y, most);
    most = order[n].y - gap;
  }
  const out = [...wanted];
  for (const o of order) out[o.i] = o.y;
  return out;
}

/** A row for each dot, 0 at the bottom, so none covers another. The dots are in order of x. */
export function rowsFor(xs: number[], apart: number): number[] {
  const last: number[] = [];
  return xs.map((x) => {
    const free = last.findIndex((l) => x - l >= apart);
    const row = free < 0 ? last.length : free;
    last[row] = x;
    return row;
  });
}
