// The credit-card sample on Coming soon, worked out month by month.
import { describe, expect, it } from 'vitest';
import { FEEDBACK_URL } from './links';
import { SOON } from './soonTopics';

describe('Coming soon', () => {
  it('a $500 phone at 20.99%, paying the minimum: about 7 years and $395', () => {
    let owed = 50_000;
    let interest = 0;
    let months = 0;
    while (owed > 0) {
      const add = Math.round((owed * 0.2099) / 12);
      interest += add;
      owed += add;
      owed -= Math.min(owed, Math.max(1000, Math.round(owed * 0.03)));
      months++;
    }
    expect(Math.round(months / 12)).toBe(7);
    expect(Math.abs(interest - 39_500)).toBeLessThan(250);
    expect(SOON[1].sample).toMatch(/about 7 years to pay off and costs about \$395/);
  });
  it('says what the demo already shows about inflation', () => {
    expect(SOON.find((s) => s.name === 'Inflation, deeper')!.about).toBe(
      'The demo already shows what your money is really worth compared with Year 1. Next: why prices rise, and how interest rates respond.',
    );
  });
  it('has three topics, and one feedback form', () => {
    expect(SOON).toHaveLength(3);
    expect(FEEDBACK_URL).toMatch(/^https:\/\/forms\.gle\/\w+$/);
  });
});
