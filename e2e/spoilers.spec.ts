// No spoilers: students, and anything on a projector, only see what has already happened. Read as a
// class would: everything on the page, and everything a screen reader or a tooltip would say.
import { expect, test, type Page } from '@playwright/test';
import { MOMENTS } from '../src/demo/moments.ts';
import { DEMO_TEXT } from '../src/demo/demoText.ts';

const DAYS = [8, 36, 92, 372, 1429, 1878, 1908, 2906, 3654];
/** The day before each moment, its day, and a few others. The choice is made on 1907. */
const LOOK = [
  ...new Set([1, ...DAYS.flatMap((d) => [d - 1, d]), 1900, 2003, 2346, 2600, 2800]),
].sort((a, b) => a - b);
/** The class graph's words for students' totals: nothing to do with the drop. */
const TOTALS = [DEMO_TEXT.graph.band, DEMO_TEXT.graph.range];

const words = (page: Page) =>
  page.evaluate(() => {
    const said = ['aria-label', 'title', 'alt', 'aria-valuetext', 'href'];
    return [
      document.body.innerText,
      ...[...document.querySelectorAll('body *')].flatMap((e) => [
        // (textContent has what's folded away and what's only for a screen reader.)
        e.childElementCount ? '' : (e.textContent ?? ''),
        ...said.map((a) => e.getAttribute(a) ?? ''),
      ]),
    ].join('\n');
  });

const SCREENS: Record<string, (day: number) => string> = {
  'the teacher view': (d) => `./teacher?plan=balanced&day=${d}`,
  'Present mode': (d) => `./teacher?plan=balanced&day=${d}&present=on`,
  'a student’s Home': (d) => `./kid?plan=balanced&day=${d}${d > 1907 ? '&choice=hold' : ''}`,
  'a student’s Graphs': (d) =>
    `./kid/graphs?plan=balanced&day=${d}&g=funds${d > 1907 ? '&choice=sell' : ''}`,
  ...Object.fromEntries(
    ['history', 'badges', 'statements', 'tips'].map((s) => [
      `a student’s ${s} page`,
      (d: number) => `./kid/${s}?plan=balanced&day=${d}${d > 1907 ? '&choice=hold' : ''}`,
    ]),
  ),
};
for (const [name, at] of Object.entries(SCREENS))
  for (const width of [1280, 375])
    test(`${name} never gives away what’s coming, ${width} px wide`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize({ width, height: 900 });
      for (const day of LOOK) {
        await page.goto(at(day));
        await expect(
          page.locator('main:not([aria-busy]) :is(h1, h2, h3, p)').first(),
        ).toBeAttached();
        await page.waitForLoadState('networkidle');
        if (width < 600) await page.locator('.clock__toggle').click();
        await expect(page.locator('.strip__dot')).toHaveCount(9);
        let text = (await words(page)).replace(/\s+/g, ' ');
        for (const t of TOTALS) text = text.replaceAll(t, '');
        const where = `day ${day}`;
        for (const [i, m] of MOMENTS.entries()) {
          if (DAYS[i] <= day) continue;
          for (const told of [m.label, m.happened, m.full])
            // The choice asks "Hold or sell?" itself, the day before its moment.
            if (told && !(told === DEMO_TEXT.dropTitle && day === 1907))
              expect(text.toLowerCase(), `${where}: ${told}`).not.toContain(told.toLowerCase());
        }
        expect(text, where).not.toMatch(/\bbottom\b|\blowest\b/i);
        const ahead = DAYS.filter((d) => d > day).length;
        await expect(
          page.locator('.strip__label').filter({ hasText: DEMO_TEXT.comingUp }),
          where,
        ).toHaveCount(ahead);
        await expect(page.getByRole('button', { name: DEMO_TEXT.nextUp }), where).toHaveCount(
          ahead ? 1 : 0,
        );
      }
    });
