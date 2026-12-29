// The one card for a rate change, from the class's own rates.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearDemoCache, demoRead } from '../../demo/demoData';
import { readData } from '../../test/data';
import type { RateChange } from './rateChanges';

beforeEach(() => {
  clearDemoCache();
  vi.stubGlobal('fetch', (url: string) =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve(readData(url.split('demo-data/')[1])),
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());
const between = async (from: number | null, day: number) =>
  (await demoRead<RateChange[]>('rate_changes', { p_account_id: 's01', p_from: from, p_day: day }))
    .data!;

describe('rate changes', () => {
  it('every product once, savings first, with the old rate and the new one', async () => {
    expect(await between(2612, 2619)).toEqual([
      { name: 'Savings', was: '0.25', now: '0.5', way: 'up' },
      { name: '1-month GIC', was: '0.5', now: '0.75', way: 'up' },
      { name: '3-month GIC', was: '0.6', now: '0.85', way: 'up' },
      { name: '6-month GIC', was: '0.7', now: '0.95', way: 'up' },
      { name: '9-month GIC', was: '0.85', now: '1.1', way: 'up' },
      { name: '1-year GIC', was: '1', now: '1.25', way: 'up' },
      { name: '2-year GIC', was: '1.25', now: '1.5', way: 'up' },
    ]);
  });
  it('a year’s jump over six changes is still one card, first rate to last', async () => {
    const all = await between(2557, 2922);
    expect(all).toHaveLength(7);
    expect(all[0]).toEqual({ name: 'Savings', was: '0.25', now: '3.5', way: 'up' });
  });
  it('says down when they fall, and nothing when they haven’t moved or the clock went back', async () => {
    expect((await between(3438, 3445)).every((r) => r.way === 'down')).toBe(true);
    expect(await between(400, 407)).toEqual([]);
    expect(await between(3654, 400)).toEqual([]);
  });
  it('a page opened on the day of a change shows it, and one opened later doesn’t', async () => {
    expect(await between(null, 2619)).toHaveLength(7);
    expect(await between(null, 2626)).toEqual([]);
    expect(await between(null, 1)).toEqual([]);
  });
});
