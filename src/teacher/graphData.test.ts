// The class graph's figures on a day, and where things go. The figures themselves are checked
// against the student table in src/demo/teacherReady.test.ts.
import { describe, expect, it } from 'vitest';
import { LAST, type DaysFile } from '../demo/classData';
import { formatDay } from '../lib/classTime';
import { dateOf } from '../demo/rebuild';
import { FIRST_DATE } from '../lib/classTime';
import { readData } from '../test/data';
import { LINES, rowsFor, spread, ticks, tilesAt, whoAt, type GraphFile } from './graphData';

const g = readData<GraphFile>('class-graph.json');
const list = readData<DaysFile>('class-days.json');

describe('the class graph on a day', () => {
  it('the tiles match the student table, on every day', () => {
    g.days.forEach((day, i) => {
      const totals = list.students.map((s) => s.total[i]).sort((a, b) => a - b);
      const { count, low, middle, high } = tilesAt(g, day);
      expect([count, low, middle, high]).toEqual([25, totals[0], totals[12], totals[24]]);
    });
  });
  it('says 21 of 25 held, but not before the drop has happened', () => {
    expect(tilesAt(g, 1907).held).toBeNull();
    expect([tilesAt(g, 1908).held, tilesAt(g, LAST).held]).toEqual([21, 21]);
  });
  it('ends on the class’s known totals', () => {
    expect(tilesAt(g, LAST)).toEqual({
      count: 25,
      held: 21,
      low: 117971,
      middle: 197853,
      high: 437926,
    });
    const end = g.days.length - 1;
    expect(LINES.map((l) => whoAt(g, l, end).total)).toEqual([
      327833, 220757, 134292, 437926, 117971,
    ]);
  });
  it('says who a line is, and hold or sell only once it’s happened', () => {
    const at = (day: number) => whoAt(g, 'funds', g.days.indexOf(day));
    expect(at(1900 - 22).choice).toBeNull();
    expect(at(LAST).choice).toBe('held');
    g.days.forEach((_, i) => {
      for (const line of ['funds', 'balanced', 'saver'] as const)
        expect(whoAt(g, line, i).plan).toBe(line);
    });
    const sellers = new Set(g.dots.filter((d) => d.sold_on).map((d) => d.id));
    for (const line of LINES) {
      const w = whoAt(g, line, g.days.length - 1);
      expect(w.choice).toBe(sellers.has(w.id) ? 'sold' : 'held');
    }
  });
  it('the second marker is Year 8, Month 3', () => {
    const at = (day: number) => formatDay(dateOf(FIRST_DATE, day));
    expect(at(g.markers.drop)).toMatch(/^Year 6, Month 3,/);
    expect(at(g.markers.rates_rise)).toMatch(/^Year 8, Month 3,/);
  });
});

describe('where things go', () => {
  it('round marks that cover the range', () => {
    expect(ticks(100_000, 100_000, 4)).toEqual([100_000, 110_000]);
    expect(ticks(117_971, 437_926, 4)).toEqual([100_000, 200_000, 300_000, 400_000, 500_000]);
    expect(ticks(98_000, 131_000, 4)).toEqual([
      90_000, 100_000, 110_000, 120_000, 130_000, 140_000,
    ]);
  });
  it('labels keep apart, in order, and above the bottom', () => {
    expect(spread([10, 100, 200], 30, 300)).toEqual([10, 100, 200]);
    expect(spread([100, 105, 98], 30, 300)).toEqual([128, 158, 98]);
    expect(spread([290, 295, 299], 30, 300)).toEqual([240, 270, 300]);
  });
  it('dots in a row never touch', () => {
    const xs = [0, 5, 9, 16, 40, 41];
    const rows = rowsFor(xs, 15);
    expect(rows).toEqual([0, 1, 2, 0, 0, 1]);
  });
});
