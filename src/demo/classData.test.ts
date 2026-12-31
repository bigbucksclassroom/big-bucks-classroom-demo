// The class's figures, worked out a second way from the students' own files.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { linesWithNames, NAMES_FILES, parseNames } from '../../scripts/ci/check-names';
import { history, market, prices, readData } from '../test/data';
import { dropWords } from '../kid/class/ClassCards';
import {
  bothPaths,
  classBadges,
  classHome,
  classRows,
  LAST,
  myPatience,
  patienceRanking,
  topPatience,
  type PatienceFile,
  PATHS_DAY,
  spotlight,
  type DaysFile,
  type HomeFile,
  type SummaryFile,
} from './classData';
import { findMoments } from './moments';
import { PLANS, SELL_DAY } from './plans';
import type { ClassResult, Results } from './demoData';
import { dateOf, type SeriesFile } from './rebuild';
import { formatCents } from '../lib/money';

const home = readData<HomeFile>('class-home.json');
const list = readData<DaysFile>('class-days.json');
const summary = readData<SummaryFile>('class-summary.json');
const days = market().days;
const moments = findMoments({
  market: market(),
  prices: prices(),
  history: history(PLANS[1].hold),
});
const balance = (id: string, day: number) => {
  const s = readData<SeriesFile>(`students/${id}/series.json`);
  const funds = Object.values(s.funds).reduce((n, f) => n + (f[day - 1] ?? 0), 0);
  return s.savings[day - 1] + s.gic[day - 1] + funds;
};

describe('the class average', () => {
  it('is every student’s total, shared out evenly, on every day', () => {
    expect([home.days, list.days]).toEqual([days, days]);
    expect([home.count, list.students.length]).toEqual([25, 25]);
    days.forEach((_, i) => {
      const sum = list.students.reduce((n, s) => n + s.total[i], 0);
      expect(home.average.total[i]).toBe(Math.round(sum / 25));
    });
    expect(home.average.total[0]).toBe(100_000);
  });
  it('mixes are whole percents that add up to 100', () => {
    const mixes = [
      ...home.average.mix,
      ...Object.values(home.students).flatMap((s) => s.mix),
      ...list.students.flatMap((s) => s.mix),
    ];
    expect(mixes.every((m) => m[0] + m[1] + m[2] === 100 && m.every(Number.isInteger))).toBe(true);
  });
});

describe('you vs the class', () => {
  it('your total is your own balance', () => {
    for (const p of PLANS)
      for (const id of [p.hold, p.sell])
        for (const day of [1, 400, SELL_DAY, 1908, 2997, LAST])
          expect(classHome(home, id, day).total).toBe(balance(id, day));
  });
  it('nobody else’s balance is in what the card is given', () => {
    const keys = Object.keys(classHome(home, 's01', LAST));
    expect(keys.sort()).toEqual([
      'average',
      'averageMix',
      'drop',
      'inflation',
      'line',
      'mix',
      'pricesUp',
      'total',
      'yearOne',
    ]);
  });
  it('counts the others who sold, once their sales are in', () => {
    expect(classHome(home, 's01', SELL_DAY).drop).toBeNull();
    expect(classHome(home, 's01', 1908).drop).toEqual({ others: 4, count: 25 });
    expect(classHome(home, 's04', 1908).drop).toEqual({ others: 3, count: 25 });
    expect(dropWords(false, { others: 4, count: 25 })).toBe(
      'You held. 4 of your 24 classmates sold in the Year 6 drop.',
    );
    expect(dropWords(true, { others: 3, count: 25 })).toBe(
      'You sold. So did 3 of your 24 classmates.',
    );
  });
});

describe('both paths', () => {
  it('start in Year 7, Month 6, and are the two students’ own totals', () => {
    expect(dateOf(market().first_day, PATHS_DAY)).toBe('2121-06-01');
    const first = days.find((d) => d >= PATHS_DAY)!;
    for (const p of PLANS) {
      expect(bothPaths(home, p, days[days.indexOf(first) - 1])).toBeNull();
      for (const day of [first, 2997, LAST]) {
        const got = bothPaths(home, p, day)!;
        expect(got).toEqual({ hold: balance(p.hold, day), sell: balance(p.sell, day) });
        expect(got.hold).toBeGreaterThan(got.sell);
      }
    }
  });
});

describe('patience points', () => {
  const patience = readData<PatienceFile>('class-patience.json');
  const end = summary.students.map((s) => ({ ...s, final: s.points.at(-1)! }));
  const soldOnce = (s: (typeof end)[number]) => s.events.some((e) => e.event === 'sold');
  it('puts everyone who held ahead of everyone who sold', () => {
    const held = end.filter((s) => !soldOnce(s)).map((s) => s.final);
    const sold = end.filter(soldOnce).map((s) => s.final);
    expect([held.length, sold.length]).toEqual([18, 7]);
    expect(Math.min(...held)).toBeGreaterThan(Math.max(...sold));
  });
  it('every month: the class in order, with everybody in it and a tie sharing a place', () => {
    summary.month_ends.forEach((day, m) => {
      const all = patienceRanking(list, summary, day)!;
      expect(all).toHaveLength(25);
      const points = all.map((r) => r.points);
      expect(points).toEqual([...points].sort((a, b) => b - a));
      for (const r of all) {
        expect(points.indexOf(r.points) + 1).toBe(r.place);
        expect(r.points).toBe(summary.students.find((s) => s.id === r.id)!.points[m]);
      }
    });
    expect(patienceRanking(list, summary, 30)).toBeNull();
  });
  it('a student gets their own points and reasons, which add up, and nobody else’s', () => {
    expect(myPatience(patience, 's03', LAST)).toEqual({
      points: 597,
      reasons: [
        { key: 'drops', points: 350 },
        { key: 'years', points: 200 },
        { key: 'gics', points: 27 },
        { key: 'mix', points: 20 },
      ],
    });
    // Nothing for GICs without any.
    expect(myPatience(patience, 's02', LAST)!.reasons.map((r) => r.key)).toEqual([
      'drops',
      'years',
    ]);
    for (const id of Object.keys(patience.students))
      for (const day of [31, 400, 2003, LAST]) {
        const mine = myPatience(patience, id, day)!;
        expect(mine.reasons.reduce((n, r) => n + r.points, 0)).toBe(mine.points);
      }
  });
  it('never goes down, has no money in it, and waits for the first month’s end', () => {
    for (const s of summary.students)
      expect(s.points.every((p, i) => i === 0 || p >= s.points[i - 1])).toBe(true);
    expect(JSON.stringify(patience)).not.toMatch(/cents|total|\$/);
    expect(myPatience(patience, 's01', 30)).toBeNull();
    expect(myPatience(patience, 's01', 31)).not.toBeNull();
  });
  it('nicknames: one each, nobody’s real name, and none on the private list when it’s here', () => {
    const nicknames = list.students.map((s) => s.nickname);
    expect(new Set(nicknames).size).toBe(25);
    const names = list.students.map((s) => s.name);
    expect(linesWithNames(nicknames.join('\n'), names)).toEqual([]);
    const file = NAMES_FILES.find((f) => existsSync(f));
    // Lines only: a failure never prints a name.
    if (file)
      expect(linesWithNames(nicknames.join('\n'), parseNames(readFileSync(file, 'utf8')))).toEqual(
        [],
      );
  });
});

describe('the teacher’s class list', () => {
  const on = (day: number) => classRows(list, summary, day, moments);
  it('has every student, with totals that match their own files', () => {
    for (const p of PLANS)
      expect(on(LAST).find((r) => r.id === p.hold)!.total).toBe(balance(p.hold, LAST));
    expect(on(LAST)).toHaveLength(25);
    expect(on(1).every((r) => r.total === 100_000 && r.sold.length === 0)).toBe(true);
    expect(
      on(LAST)
        .flatMap((r) => r.badges)
        .every((b) => b.name && b.key),
    ).toBe(true);
  });
  it('shows badges in one order for everybody, and says what each one means', () => {
    const key = classBadges(summary);
    expect(key.map((b) => b.name)).toEqual([
      'First GIC',
      'Kept to maturity',
      'Steady in a drop',
      'GIC ladder',
      'First dollar of interest',
    ]);
    for (const b of key) expect(b.about).toMatch(/\.$/);
    const order = key.map((b) => b.key);
    for (const day of [400, 1908, LAST])
      for (const { badges } of on(day))
        expect(badges.map((b) => b.key)).toEqual(
          order.filter((k) => badges.some((b) => b.key === k)),
        );
  });
  it('says who sold, and only once they have', () => {
    const sold = (day: number) => on(day).filter((r) => r.sold.length).length;
    expect([sold(1890), sold(SELL_DAY), sold(1908), sold(LAST)]).toEqual([0, 1, 4, 7]);
    expect(on(1908).find((r) => r.id === 's19')!.sold).toEqual(['Sold some in the Year 6 drop']);
  });
  it('has a line about the class on any day', () => {
    const line = (day: number) => spotlight(summary, on(day), day, moments);
    expect(line(1)).toBe('Everyone starts with $1,000.');
    expect(line(400)).toMatch(/^\d+ of 25 have money in savings, GICs and funds\.$/);
    // A drop has no name until the clock reaches its moment.
    expect(line(1877)).toBe('Funds are falling. Nobody has sold so far.');
    expect(line(2899)).toBe('3 students sold as prices fell. 22 held on.');
    expect(on(2899).flatMap((r) => r.sold)).toContain('Sold some as prices fell');
    expect(line(1878)).toBe('Funds are falling in the Year 6 drop. Nobody has sold so far.');
    expect(line(1908)).toBe('4 students sold during the Year 6 drop. 21 held on.');
    expect(line(LAST)).toBe('3 students sold during the Year 8 slide. 22 held on.');
  });
});

describe('the results for the reveal', () => {
  const results = readData<Results>('class-results.json');
  const all = [...results.top, results.slow];
  const end = classRows(list, summary, LAST, moments);
  it('lists the real top 5 by money, in order, with the class’s own totals', () => {
    const byMoney = [...end].sort((a, b) => b.total - a.total).slice(0, 5);
    expect(results.top.map(({ id, nickname, total }) => ({ id, nickname, total }))).toEqual(
      byMoney.map(({ id, nickname, total }) => ({ id, nickname, total })),
    );
    expect(results.slow.total).toBe(end.find((s) => s.id === results.slow.id)!.total);
    for (const r of all) expect(r.funds).toBeLessThanOrEqual(r.total);
  });
  it('the top 5 by patience: the teacher’s ranking at the end, with nobody in a tie left out', () => {
    const top = topPatience(summary);
    const ranking = patienceRanking(list, summary, LAST)!.filter((r) => r.place <= 5);
    const by = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id);
    expect([...top].sort(by)).toEqual(
      ranking.map(({ id, nickname, points, place }) => ({ id, nickname, points, place })).sort(by),
    );
    expect(top.map((r) => r.place)).toEqual([1, 2, 3, 4, 4, 4]);
    // Nothing else goes with it: no names, and no money.
    for (const r of top)
      expect(Object.keys(r).sort()).toEqual(['id', 'nickname', 'place', 'points']);
  });
  it('the note under the strategies is true: All in funds came out on top', () => {
    const held = results.strategies.map((s) => s.held);
    expect(results.strategies.find((s) => s.held === Math.max(...held))!.plan).toBe('funds');
  });
  it('the replay: totals only, and what the reveal says about them is true', () => {
    for (const r of all)
      expect(Object.keys(r.replay).sort()).toEqual(['before', 'difference', 'total']);
    const lost = (r: ClassResult) => 1 - r.replay.total / r.replay.before;
    // "The leaders lost more than a quarter of their money."
    for (const r of results.top) {
      expect(lost(r)).toBeGreaterThan(0.25);
      expect(lost(r)).toBeLessThan(1 / 3);
    }
    // "Slow & Steady lost almost nothing."
    expect(Math.abs(lost(results.slow))).toBeLessThan(0.01);
    // "Investing still came out ahead, but when the drop came changed the result a lot."
    for (const r of results.top) {
      expect(r.replay.total).toBeGreaterThan(results.slow.replay.total);
      expect(r.replay.total).toBeLessThan(r.total * 0.7);
    }
  });
  it('the replay’s differences: known answers, and each the late drop less the real run', () => {
    expect(all.map((r) => [r.nickname, formatCents(r.replay.difference)])).toEqual([
      ['Pixel Falcon', '−$1,714.57'],
      ['Rocket Otter', '−$1,224.60'],
      ['Triple Scoop', '−$1,276.80'],
      ['Robo Raccoon', '−$1,040.98'],
      ['Boomerang', '−$1,085.88'],
      ['Slow & Steady', '−$17.32'],
    ]);
    for (const r of all) expect(r.replay.difference).toBe(r.replay.total - r.total);
  });
});
