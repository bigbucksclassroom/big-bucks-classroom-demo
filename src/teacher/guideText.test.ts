// The guide page says what docs/teacher-guide.md says, word for word.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { HomeFile, SummaryFile } from '../demo/classData';
import { PLANS } from '../demo/plans';
import { readData } from '../test/data';
import { blocks, GUIDE } from './guideText';

const words = (s: string) => s.match(/[\p{L}\p{N}$%.’']+/gu) ?? [];
const said = GUIDE.map((b) =>
  'items' in b ? b.items.join(' ') : 'rows' in b ? [b.heads, ...b.rows].flat().join(' ') : b.text,
).join(' ');

describe('the teacher guide', () => {
  it('has every word of the approved text, in order, and no leftover Markdown', () => {
    const file = readFileSync('docs/teacher-guide.md', 'utf8')
      .replace(/^```.*$/gm, '')
      .replace(/^\d+\. /gm, '');
    expect(words(said)).toEqual(words(file));
    expect(said.replace(/\*\*/g, '')).not.toMatch(/[|#`*\\]/);
  });
  it('has its three tables, its formula and its headings', () => {
    const count = (kind: string) => GUIDE.filter((b) => b.kind === kind).length;
    expect([count('h1'), count('h2'), count('table'), count('formula')]).toEqual([1, 6, 3, 1]);
    for (const b of GUIDE)
      if (b.kind === 'table') for (const r of b.rows) expect(r).toHaveLength(b.heads.length);
  });
  it('never names a real year', () => {
    expect(said).not.toMatch(/\b(19|20)\d\d\b/);
  });
  it('what it says about the sample class is true', () => {
    expect(said).toContain('The four students who sold in the class run');
    const { students } = readData<SummaryFile>('class-summary.json');
    const sold = (s: (typeof students)[number]) =>
      s.events.some((e) => e.event === 'sold' && e.during === 'year6_drop');
    expect(students.filter(sold)).toHaveLength(4);
    // "The Saver who sold": more dollars than they started with, that buy less.
    const saver = readData<HomeFile>('class-home.json').students[PLANS[0].sell];
    expect(saver.total.at(-1)).toBeGreaterThan(100_000);
    expect(saver.year_one.at(-1)).toBeLessThan(100_000);
    // Checking interest by hand: $300 at 2%.
    expect(((300 * 0.02) / 365).toFixed(4)).toBe('0.0164');
    expect(Math.round(((300 * 0.02) / 365) * 30 * 100)).toBe(49);
  });
  it('reads each kind of block', () => {
    expect(
      blocks('## A\n\none\ntwo\n\n- x\n- y\n\n1. z\n\n| a | b |\n| - | - |\n| c | d |'),
    ).toEqual([
      { kind: 'h2', text: 'A' },
      { kind: 'p', text: 'one two' },
      { kind: 'ul', items: ['x', 'y'] },
      { kind: 'ol', items: ['z'] },
      { kind: 'table', heads: ['a', 'b'], rows: [['c', 'd']] },
    ]);
  });
});
