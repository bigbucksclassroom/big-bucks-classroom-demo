// The figures added for the class graph, Year 1 money, patience by reason, the strategies table and
// the first interest: each checked here a second way, from files the engine had already proved.
import { describe, expect, it } from 'vitest';
import { history, market, readData } from '../test/data';
import type { DaysFile, HomeFile, LaterFile, SummaryFile } from './classData';
import type { Results } from './demoData';
import { PLANS } from './plans';
import { dateOf, type SeriesFile } from './rebuild';

type PlanId = 'saver' | 'balanced' | 'funds';
interface Graph {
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
const graph = readData<Graph>('class-graph.json');
const list = readData<DaysFile>('class-days.json');
const home = readData<HomeFile>('class-home.json');
const summary = readData<SummaryFile>('class-summary.json');
const total = (id: string, i: number) => list.students.find((s) => s.id === id)!.total[i];
const planOf = (id: string) => graph.dots.find((d) => d.id === id)!.plan;

describe('the class graph', () => {
  it('has a dot for every student, on the plan they picked if they picked one', () => {
    expect(graph.dots.map((d) => d.id).sort()).toEqual(list.students.map((s) => s.id));
    for (const p of PLANS) expect([planOf(p.hold), planOf(p.sell)]).toEqual([p.id, p.id]);
    expect(Object.values(graph.plans).map((p) => p.count)).toEqual([8, 12, 5]);
    for (const d of graph.dots) expect(d.total).toBe(total(d.id, graph.days.length - 1));
  });
  it('every day: the band holds everyone, and is as tight as it can be', () => {
    expect(graph.days).toEqual(market().days);
    graph.days.forEach((_, i) => {
      const all = list.students.map((s) => s.total[i]);
      expect([graph.low[i], graph.high[i]]).toEqual([Math.min(...all), Math.max(...all)]);
    });
  });
  it('every day: each line is that plan’s middle student, by name', () => {
    graph.days.forEach((_, i) => {
      for (const [id, line] of Object.entries(graph.plans)) {
        const group = graph.dots.filter((d) => d.plan === id).map((d) => total(d.id, i));
        const under = group.filter((t) => t < line.middle[i]).length;
        const over = group.filter((t) => t > line.middle[i]).length;
        // No more than half on either side: that's what the middle is.
        expect(under).toBeLessThanOrEqual((group.length - 1) / 2);
        expect(over).toBeLessThanOrEqual(group.length / 2);
        expect(planOf(line.who[i])).toBe(id);
        expect(total(line.who[i], i)).toBe(line.middle[i]);
      }
      expect(total(graph.middle_who[i], i)).toBe(graph.middle[i]);
      expect(total(graph.low_who[i], i)).toBe(graph.low[i]);
      expect(total(graph.high_who[i], i)).toBe(graph.high[i]);
    });
  });
  it('21 of 25 held, the same four who sold in the student table', () => {
    const sold = summary.students
      .filter((s) => s.events.some((e) => e.event === 'sold' && e.during === 'year6_drop'))
      .map((s) => s.id);
    expect(
      graph.dots
        .filter((d) => d.sold_on)
        .map((d) => d.id)
        .sort(),
    ).toEqual(sold);
    expect(graph.held).toEqual({ from: 1908, count: 25 - sold.length });
  });
  it('the markers: Year 6, Month 3, and Year 8’s first rate rise', () => {
    const on = (day: number) => dateOf(market().first_day, day).slice(0, 7);
    expect([on(graph.markers.drop), on(graph.markers.rates_rise)]).toEqual(['2120-03', '2122-03']);
  });
});

describe('Year 1 money', () => {
  const rates = [1.1, 1.4, 1.6, 2.3, 1.9, 0.7, 3.4, 6.8, 3.9, 2.4];
  it('is the total over how far prices have risen, at each new year', () => {
    // A January's own few days add a little, so only a loose match there; the last day is exact.
    let up = 1;
    rates.forEach((r, y) => {
      const i = home.days.findIndex((d) => dateOf(market().first_day, d) >= `${2115 + y}-01-01`);
      for (const s of Object.values(home.students))
        expect(Math.abs(s.year_one[i] / (s.total[i] / up) - 1)).toBeLessThan(0.002);
      up *= 1 + r / 100;
    });
    for (const s of Object.values(home.students))
      expect(s.year_one.at(-1)).toBe(Math.round(s.total.at(-1)! / up));
  });
  it('how far prices are up: known answers, and never at odds with the totals', () => {
    const on = (day: number) => home.prices_up[home.days.indexOf(day)];
    expect([on(1), home.prices_up.at(-1)]).toEqual([0, 28.5]);
    home.days.forEach((_, i) => {
      for (const s of Object.values(home.students))
        expect(Math.abs((s.total[i] / s.year_one[i] - 1) * 100 - home.prices_up[i])).toBeLessThan(
          0.0521,
        );
    });
  });
  it('inflation right now and on average: known answers', () => {
    const on = (day: number) => {
      const i = home.days.indexOf(day);
      return [home.inflation_now[i], home.inflation_average[i]];
    };
    // Nothing until there are 12 months to look back on: Year 2, Month 1.
    expect([on(1), on(365), on(372)]).toEqual([
      [null, null],
      [null, null],
      [1.1, 1.1],
    ]);
    // Year 8 passes 5%, while the average is still 2.2%.
    expect(on(2780)).toEqual([5.5, 2.2]);
    expect(on(3654)).toEqual([2.4, 2.5]);
  });
  it('every day: both rates, worked out a second way', () => {
    // The first day of each year, and prices then, by plain multiplying.
    const starts = Array.from({ length: 11 }, (_, y) => Date.UTC(2115 + y, 0, 1) / 864e5);
    const price = (d: number) => {
      const y = Math.min(9, starts.filter((s) => s <= d).length - 1);
      const share = (d - starts[y]) / (starts[y + 1] - starts[y]);
      const before = rates.slice(0, y).reduce((p, r) => p * (1 + r / 100), 1);
      return { now: before * (1 + (rates[y] / 100) * share), years: y + share };
    };
    let checked = 0;
    home.days.forEach((day, i) => {
      const [y, m, d] = dateOf(market().first_day, day).split('-').map(Number);
      const [now, average] = [home.inflation_now[i], home.inflation_average[i]];
      if (y === 2115) return expect([now, average]).toEqual([null, null]);
      checked++;
      const { now: today, years } = price(Date.UTC(y, m - 1, d) / 864e5);
      const earlier = Date.UTC(y - 1, m - 1, m === 2 && d === 29 ? 28 : d) / 864e5;
      expect(Math.abs((today / price(earlier).now - 1) * 100 - now!)).toBeLessThan(0.0500001);
      // Compounded back up, the average comes to today's prices, to its one decimal.
      expect((1 + (average! - 0.0500001) / 100) ** years).toBeLessThan(today);
      expect((1 + (average! + 0.0500001) / 100) ** years).toBeGreaterThan(today);
    });
    expect(checked).toBe(home.days.filter((d) => d > 365).length);
  });
  it('uses the inflation rates the screens show', () => {
    type Infl = { inflation_rate: string };
    const shown = rates.map((_, y) => {
      const { reads } = readData<{ reads: Record<string, [number, Infl][]> }>(
        `students/s01/y${String(y + 1).padStart(2, '0')}.json`,
      );
      return Number(reads.kid_inflation[0][1].inflation_rate);
    });
    expect(shown).toEqual(rates);
  });
});

describe('looking ahead', () => {
  const file = (id: string) => readData<LaterFile>(`students/${id}/later.json`);
  it('known answers: Balanced’s final $2,202.26, and $1,000 on day 1', () => {
    const f = file('s01');
    expect([f.rates, f.years]).toEqual([
      [1, 2, 3, 4, 5],
      [1, 3, 5],
    ]);
    expect(f.buys.at(-1)).toEqual([
      [218046, 213749, 209537],
      [215908, 207524, 199465],
      [213812, 201538, 189969],
      [211756, 195780, 181010],
      [209739, 190239, 172553],
    ]);
    expect(f.buys[0][2]).toEqual([97087, 91514, 86261]);
  });
  it('every day, for all six: total ÷ (1 + rate)^years, worked out a second way', () => {
    let checked = 0;
    let wrong = 0;
    for (const [id, s] of Object.entries(home.students)) {
      const f = file(id);
      expect(f.days).toEqual(home.days);
      expect(f.buys).toHaveLength(home.days.length);
      f.buys.forEach((rows, i) =>
        [1.01, 1.02, 1.03, 1.04, 1.05].forEach((up, r) =>
          [1, 3, 5].forEach((years, y) => {
            // Year by year, not all at once.
            let left = s.total[i];
            for (let n = 0; n < years; n++) left /= up;
            checked++;
            // Half a cent either way is the rounding.
            if (Math.abs(rows[r][y] - left) > 0.5000001) wrong++;
          }),
        ),
      );
    }
    expect([checked, wrong]).toEqual([51_480, 0]);
  });
});

it('patience by reason adds up to the points, every month, with nobody else’s in the file', () => {
  const p = readData<{
    month_ends: number[];
    students: Record<string, { points: number[]; reasons: Record<string, number[]> }>;
  }>('class-patience.json');
  expect(Object.keys(p.students).sort()).toEqual(PLANS.flatMap((x) => [x.hold, x.sell]).sort());
  for (const [id, { points, reasons }] of Object.entries(p.students)) {
    expect(points).toEqual(summary.students.find((s) => s.id === id)!.points);
    points.forEach((n, m) => expect(Object.values(reasons).reduce((a, r) => a + r[m], 0)).toBe(n));
  }
});
it('places in the class ranking count who has more points', () => {
  summary.month_ends.forEach((_, m) => {
    for (const s of summary.students)
      expect(s.place[m]).toBe(summary.students.filter((x) => x.points[m] > s.points[m]).length + 1);
  });
});

it('the strategies table is each plan’s two final totals', () => {
  const { strategies } = readData<Results>('class-results.json');
  expect(strategies).toEqual(
    PLANS.map((p) => ({
      plan: p.id,
      held: home.students[p.hold].total.at(-1),
      sold: home.students[p.sell].total.at(-1),
    })),
  );
});

it('the first interest is what was paid, and adds up from each day’s balance', () => {
  type First = {
    rate: string;
    days_in_year: number;
    days: number;
    parts: { balance_cents: number; days: number; one_day: string; adds: string }[];
    total: string;
    paid_cents: number;
  };
  for (const [id, f] of Object.entries(readData<Record<string, First>>('first-interest.json'))) {
    const line = history(id).activity.find(([, , r]) => r.on_day === '2115-02-01')![2];
    expect(line.kind).toBe('interest');
    expect(f.paid_cents).toBe(line.amount_cents);
    // The engine's own note, in dollars: "added up to $0.0918".
    const noted = Number(/added up to \$([\d.]+)/.exec(String(line.note))![1]) * 100;
    expect(Number(f.total)).toBeCloseTo(noted, 1);
    const { savings } = readData<SeriesFile>(`students/${id}/series.json`);
    expect(f.parts.flatMap((p) => Array<number>(p.days).fill(p.balance_cents))).toEqual(
      savings.slice(0, 31),
    );
    expect([f.rate, f.days_in_year, f.days]).toEqual(['0.5', 365, 31]);
    for (const p of f.parts) {
      const day = (p.balance_cents * 0.005) / 365;
      expect(Number(p.one_day)).toBeCloseTo(day, 3);
      expect(Number(p.adds)).toBeCloseTo(day * p.days, 2);
    }
  }
});
