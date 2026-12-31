// The learning features' wording and which graphs each view shows.
import { describe, expect, it } from 'vitest';
import { visibleTabs } from '../graphs/graphData';
import {
  gicsGrowing,
  interestNote,
  readyOn,
  startLine,
  statementName,
  TEXT,
  ifStopped,
  nearestRate,
  rightNow,
  sinceYearOne,
  yearOneLine,
} from './learnText';

describe('what-if wording teaches, never scolds', () => {
  const all = [
    TEXT.whatIfIntro,
    TEXT.whatIfClose,
    TEXT.whatIfYours,
    TEXT.whatIfSavings,
    TEXT.whatIfGics,
    TEXT.whatIfTech,
    ...TEXT.whatIfHowLines,
  ].join(' ');
  it.each(['lost', 'lose', 'could have', 'should have', 'wrong', 'mistake', 'better choice'])(
    'never says "%s"',
    (w) => {
      expect(all.toLowerCase()).not.toMatch(new RegExp(`\\b${w}\\b`));
      // (and the check itself works: it would catch the word in a sentence)
      expect(`you ${w} here`).toMatch(new RegExp(`\\b${w}\\b`));
    },
  );
  it('starts with what would have happened, and ends with nobody knowing ahead', () => {
    expect(TEXT.whatIfIntro).toBe(
      "Here's what would have happened if all the money you put in had gone into just one place.",
    );
    expect(TEXT.whatIfClose).toContain('Nobody can know ahead of time.');
  });
  it('says GICs still growing, so early GICs never look worse', () => {
    expect(gicsGrowing(1)).toBe('GIC interest is paid when each GIC matures. 1 is still growing.');
    expect(gicsGrowing(3)).toBe('GIC interest is paid when each GIC matures. 3 are still growing.');
    expect(gicsGrowing(0)).toBeNull();
  });
});

describe('the reflection box', () => {
  it('says the teacher can see it, and that it can be skipped', () => {
    expect(TEXT.reflectTitle).toBe('Why did you sell?');
    expect(TEXT.reflectNote).toBe(
      'In the full version, your teacher can see this. In this demo, nothing is saved.',
    );
    expect(TEXT.reflectSkipNote).toBe('You can skip this.');
  });
});

describe('statements', () => {
  it('names the year and the month', () => {
    expect(statementName('2117-10-01')).toBe('Year 3, Month 10 statement');
  });
  it('says when a month will be ready', () => {
    expect(readyOn('2117-10-01', '2117-11-01')).toBe(
      'Your Month 10 statement will be ready on Year 3, Month 11, day 1.',
    );
  });
  it("says where this month's interest shows (it is paid on the 1st of the next month)", () => {
    expect(interestNote('2117-10-01')).toBe(
      'Your Month 10 interest is paid on Year 3, Month 11, day 1, so it shows on your Month 11 statement.',
    );
    expect(interestNote('2117-12-01')).toBe(
      'Your Month 12 interest is paid on Year 4, Month 1, day 1, so it shows on your Month 1 statement.',
    );
    // The last month's is paid on the final snapshot; there's no statement after it.
    expect(interestNote('2124-12-01')).toBe(
      'Your Month 12 interest is paid at the end of Year 10.',
    );
  });
  it('marks a first, partial month', () => {
    expect(startLine('2117-10-10', true)).toBe(
      'Starting balance (Year 3, Month 10, day 10, when your account opened)',
    );
    expect(startLine('2117-11-01', false)).toBe('Starting balance');
  });
});

describe('what the money is really worth', () => {
  it('is one line, from the data’s three figures', () => {
    expect(yearOneLine(18.1, 124000, 105000)).toBe(
      'Prices are up 18.1% since Year 1, so your $1,240.00 buys what $1,050.00 did then.',
    );
    expect(yearOneLine(0, 100000, 100000)).toBe(
      'Prices are up 0% since Year 1, so your $1,000.00 buys what $1,000.00 did then.',
    );
  });
  it('in the first weeks, doesn’t say 0% when the two figures differ', () => {
    expect(yearOneLine(0, 100500, 100480)).toBe(
      'Prices are up less than 0.1% since Year 1, so your $1,005.00 buys what $1,004.80 did then.',
    );
  });
  it('after a year: inflation right now, then the average and what the total buys', () => {
    expect(rightNow(2.4)).toBe('Inflation right now: 2.4% per year');
    expect(rightNow(4)).toBe('Inflation right now: 4.0% per year');
    expect(TEXT.rightNowHow).toBe('(prices compared with 12 months ago)');
    expect(sinceYearOne(2.5, 220226, 171435)).toBe(
      'Since Year 1: prices have risen an average of 2.5% per year, so your $2,202.26 buys what $1,714.35 did in Year 1.',
    );
  });
  it('the table’s heading says it isn’t a forecast', () => {
    expect(ifStopped(220226)).toBe("If your $2,202.26 stopped growing, here's what it would buy:");
    expect(TEXT.aheadRate).toBe('Inflation per year');
  });
  it('the row nearest today’s rate: the nearest whole percent, from 0.5% to 5%', () => {
    const near = (now: number | null) => nearestRate(now, [1, 2, 3, 4, 5]);
    expect([0.5, 1.4, 1.5, 2.4, 2.5, 4.5, 5].map(near)).toEqual([1, 1, 2, 2, 3, 5, 5]);
    expect([null, 0, 0.4].map(near)).toEqual([null, null, null]);
    expect([5.1, 5.4, 6.8].map(near)).toEqual(['above', 'above', 'above']);
    expect(TEXT.aheadAbove).toBe('Prices are rising faster than anything in this table right now.');
  });
  it('explains inflation first', () => {
    expect(TEXT.worthWhy).toBe(
      'Inflation means prices rise over time, so the same money buys a little less each year.',
    );
  });
  it('the switch asks a question, and says what a tap does', () => {
    expect([TEXT.reallyWorth, TEXT.show, TEXT.hide]).toEqual([
      'What is my money really worth?',
      'Show',
      'Hide',
    ]);
  });
});

describe('graphs in each view', () => {
  it('detailed: one row of four tabs, plus What if? only when its switch is on', () => {
    expect(visibleTabs('detailed', {})).toEqual(['worth', 'mix', 'gics', 'funds']);
    expect(visibleTabs('detailed', { whatif: true, markets: true })).toEqual([
      'worth',
      'mix',
      'gics',
      'funds',
      'whatif',
    ]);
  });
  it('basic: two graphs, and the what-if when it is on', () => {
    expect(visibleTabs('basic', {})).toEqual(['worth', 'mix']);
    expect(visibleTabs('basic', { whatif: true })).toEqual(['worth', 'mix', 'whatif']);
  });
});
