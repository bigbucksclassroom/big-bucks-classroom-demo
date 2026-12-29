// What changed between two days' rates, for the one card that says so.

import type { Rate } from './useHome';

export interface RateChange {
  name: string;
  was: string;
  now: string;
  way: 'up' | 'down';
}
const nameOf = (r: Rate) =>
  r.gic_term === null
    ? 'Savings'
    : r.gic_term % 12 === 0
      ? `${r.gic_term / 12}-year GIC`
      : `${r.gic_term}-month GIC`;

/** Every rate that isn't what it was: savings first, then GICs from the shortest. */
export function rateChanges(before: Rate[], after: Rate[]): RateChange[] {
  return [...after]
    .sort((a, b) => (a.gic_term ?? 0) - (b.gic_term ?? 0))
    .flatMap((now) => {
      const was = before.find((r) => r.gic_term === now.gic_term && r.vehicle === now.vehicle);
      if (!was || Number(was.rate) === Number(now.rate)) return [];
      const way = Number(now.rate) > Number(was.rate) ? ('up' as const) : ('down' as const);
      return [{ name: nameOf(now), was: String(was.rate), now: String(now.rate), way }];
    });
}
