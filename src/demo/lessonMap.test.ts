// The Next button's words at every point, the timeline's dots, and the day-by-day stretch.
import { describe, expect, it } from 'vitest';
import { history, market, prices } from '../test/data';
import {
  canWatchDaily,
  classAt,
  dots,
  justHappened,
  nextDay,
  nameOn,
  nextMoment,
  whenAndName,
  whenAndWhat,
} from './lessonMap';
import { findMoments } from './moments';
import { PLANS } from './plans';
import { QUESTIONS } from '../teacher/questions';

const { days } = market();
const of = (id: string) =>
  findMoments({ market: market(), prices: prices(), history: history(id) });
const all = of('s01');

describe('no spoilers', () => {
  it('a moment has no name until the clock reaches it, on every day there is', () => {
    for (const day of days)
      for (const m of all) {
        const names = [nameOn(m, day), whenAndName(m, day)];
        const about = `day ${day}: ${names[1]}`;
        for (const n of names) {
          if (m.day <= day) expect(n, about).toContain(m.label);
          else {
            expect(n, about).toMatch(/Coming up$/);
            for (const told of [m.label, m.happened]) expect(n, about).not.toContain(told);
          }
        }
      }
  });
  it('the hold-or-sell moment never says it was the lowest', () => {
    for (const m of all)
      for (const n of [m.label, justHappened(m), whenAndName(m, 3654), ...QUESTIONS[m.id]])
        expect(n).not.toMatch(/bottom|lowest/i);
    expect(justHappened(all.find((m) => m.id === 'year6_bottom')!)).toBe(
      'Year 6, Month 3: Hold or sell?',
    );
  });
  it('the unit plan has the full names', () => {
    expect(whenAndWhat(all.find((m) => m.id === 'year6_bottom')!)).toBe(
      'Year 6, Month 3: The bottom of the Year 6 drop',
    );
  });
});

describe('the next moment', () => {
  it('skips the GIC moment in a plan with no GICs', () => {
    const none = of(PLANS.find((p) => p.gics === 0)!.hold);
    expect(none).toHaveLength(8);
    expect(nextMoment(none, 92)?.day).toBe(1429);
  });
  it('goes through them all and stops', () => {
    const seen = [];
    for (let m = nextMoment(all, 1); m; m = nextMoment(all, m.day)) seen.push(m.day);
    expect(seen).toEqual([8, 36, 92, 372, 1429, 1878, 1908, 2906, 3654]);
  });
});

describe('the line after a jump', () => {
  it('says when, and what just happened', () => {
    expect(all.map(justHappened)).toEqual([
      'Year 1, Month 1: Your first funds were bought',
      'Year 1, Month 2: First interest paid',
      'Year 1, Month 4: First dividend paid',
      'Year 2, Month 1: Your first 1-year GIC matured',
      'Year 4, Month 11: Funds near their Year 4 lows',
      'Year 6, Month 2: The Year 6 drop begins',
      'Year 6, Month 3: Hold or sell?',
      'Year 8, Month 12: The Year 8 slide',
      'The end of Year 10',
    ]);
  });
});

describe('the timeline', () => {
  it('has a dot for each moment: its day, its year and, at the end, its name', () => {
    expect(dots(all).map((d) => [d.moment.day, d.year, whenAndName(d.moment, 3654)])).toEqual([
      [8, 'Y1', 'Year 1, Month 1: Your funds are bought'],
      [36, 'Y1', 'Year 1, Month 2: First interest'],
      [92, 'Y1', 'Year 1, Month 4: First dividend'],
      [372, 'Y2', 'Year 2, Month 1: First 1-year GIC matures'],
      [1429, 'Y4', 'Year 4, Month 11: The Year 4 dip'],
      [1878, 'Y6', 'Year 6, Month 2: The Year 6 drop'],
      [1908, 'Y6', 'Year 6, Month 3: Hold or sell?'],
      [2906, 'Y8', 'Year 8, Month 12: The Year 8 slide'],
      [3654, 'Y10', 'End of Year 10'],
    ]);
  });
  it('spaces the dots evenly', () => {
    for (const moments of [all, of('s02')]) {
      const at = dots(moments).map((d) => d.at);
      for (const [i, x] of at.entries()) expect(x).toBeCloseTo(((i + 0.5) * 100) / at.length);
    }
  });
  it('puts the class on a dot on its day, and always moves it on', () => {
    for (const d of dots(all)) expect(classAt(all, d.moment.day)).toBeCloseTo(d.at);
    const at = days.map((day) => classAt(all, day));
    expect(at[0]).toBe(0);
    for (const [i, x] of at.entries()) if (i) expect(x).toBeGreaterThan(at[i - 1]);
  });
});

describe('day by day', () => {
  it('is there from the start of the drop until a week after the bottom', () => {
    const on = days.filter((day) => canWatchDaily(all, day));
    expect([on[0], on.at(-1)]).toEqual([1878, 1914]);
  });
  it('moves one day at a time, and stops at the end of that week', () => {
    for (let day = 1878; day < 1915; day++) expect(nextDay(all, days, day)).toBe(day + 1);
    expect(nextDay(all, days, 1915)).toBe(1915);
    expect(nextDay(all, days, 92)).toBe(92);
  });
});
