// The screen-size rule: the welcome screen, Home, Graphs and the rest work from 360 px phones to
// desktop, with normal and large text, in the normal font and a wide one. Nothing may spill
// sideways, be cut off or overlap, every button is at least 44 px, and no calendar month or year
// shows. Full-page screenshots go to test-results/layout/.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import type { DayTip } from '../src/demo/tips.ts';
import { check, SIZES, textFor } from './layoutCheck';

const DAY_TIPS = (JSON.parse(readFileSync('src/demo/tips.json', 'utf8')) as { tips: DayTip[] })
  .tips;

const at = (screen: string, day: number, plan = 'balanced') =>
  `./kid${screen}?plan=${plan}&day=${day}`;

/** Each text size, in each font. */
async function everyText(page: Page, name: string) {
  for (const wide of [false, true])
    for (const text of textFor(page.viewportSize()!.width))
      await check(page, `${name}-${text.name}${wide ? '-wide' : ''}`, text.scale, wide);
}

for (const size of SIZES) {
  test(`the picker and the student screens fit at ${size.name} (${size.width}×${size.height})`, async ({
    page,
  }) => {
    test.setTimeout(420_000);
    await page.setViewportSize({ width: size.width, height: size.height });

    await page.goto('./');
    await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
    await expect(page.getByText(DEMO_TEXT.welcomeBody)).toBeVisible();
    await everyText(page, `welcome-${size.name}`);
    await page.goto('./plans?quiz=212');
    await expect(page.locator('.plan')).toHaveCount(3);
    await everyText(page, `plans-${size.name}`);

    // The longest words in the clock bar: two-figure months and days, and the longest
    // moment on the Next button, and every button the drop has.
    for (const [day, words] of [
      [1, 'Year 1 · Month 1 day 1'],
      [36, 'Year 1 · Month 2'],
      [1878, 'Year 6 · Month 2'],
      [1908, 'Year 6 · Month 3'],
      [2619, 'Year 8 · Month 3'],
      [3642, 'Year 10 · Month 12'],
      [3654, 'End of Year 10'],
    ] as const) {
      await page.goto(at('', day));
      await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
      await expect(page.locator('.clock__time')).toContainText(words);
      await expect(page.locator('.demo-banner')).toBeVisible();
      await everyText(page, `home-day${day}-${size.name}`);
      // The phone's clock, opened.
      const toggle = page.locator('.clock__toggle');
      const phone = await toggle.isVisible();
      if (phone) await toggle.click();
      await expect(page.locator('.strip')).toBeVisible();
      // Whose clock it is, or what just happened.
      await expect(page.locator('.clock__label').first()).not.toBeEmpty();
      if (phone) {
        await everyText(page, `clock-day${day}-${size.name}`);
      }
    }
    await page.goto(at('/graphs', 1908));
    await expect(page.locator('.graph__figure svg').first()).toBeVisible();
    await everyText(page, `graphs-${size.name}`);

    await page.goto(at('/graphs', 3654) + '&g=funds');
    await page.getByRole('button', { name: 'Since you bought' }).click();
    await page.getByRole('button', { name: 'Show all' }).click();
    await everyText(page, `big-days-${size.name}`);

    await page.goto(at('/statements', 3654));
    await expect(page.getByText('Ending balance')).toBeVisible();
    await everyText(page, `statement-${size.name}`);
    await page.goto(at('/history', 2000));
    await expect(page.locator('.activity__row').first()).toBeVisible();
    await everyText(page, `history-${size.name}`);
  });
}

for (const size of SIZES) {
  test(`the quiz, the drop and the class cards fit at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('./quiz?quiz=111');
    await expect(page.getByText('Your answers sound like')).toBeVisible();
    await everyText(page, `quiz-${size.name}`);
    await page.goto(at('', 1907) + '&quiz=212');
    await expect(page.getByRole('heading', { name: DEMO_TEXT.dropTitle })).toBeVisible();
    await everyText(page, `drop-${size.name}`);
    await page.goto(at('', 1907) + '&choice=sell');
    await expect(page.getByRole('heading', { name: /Why did you sell/ })).toBeVisible();
    await everyText(page, `sold-${size.name}`);
    await page.goto(at('', 1907) + '&choice=hold');
    await expect(page.getByText(DEMO_TEXT.held)).toBeVisible();
    await everyText(page, `held-${size.name}`);
    await page.getByRole('link', { name: DEMO_TEXT.changePlan }).click();
    await expect(page.getByText(DEMO_TEXT.pickAgain)).toBeVisible();
    await everyText(page, `start-over-${size.name}`);
    await page.goto(at('', 3654, 'funds') + '&choice=hold');
    await expect(page.getByRole('heading', { name: DEMO_TEXT.pathsTitle })).toBeVisible();
    await page.getByText(DEMO_TEXT.boardHow).click();
    await everyText(page, `class-cards-${size.name}`);
    await page.getByRole('button', { name: /Simpler view/ }).click();
    await expect(page.locator('.home--basic .vs')).toBeVisible();
    await everyText(page, `class-cards-simple-${size.name}`);
  });

  test(`the reveal fits at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto(at('/reveal', 3654, 'funds') + '&choice=hold');
    await expect(page.getByRole('heading', { name: DEMO_TEXT.luckTitle })).toBeVisible();
    await everyText(page, `reveal-${size.name}`);
  });

  test(`the class graph's names and the teacher guide fit at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto('./teacher?day=3654');
    await expect(page.locator('.cg__box svg')).toHaveCount(2);
    // Somebody on the graph, on each side of it.
    for (const key of ['Home', 'End']) {
      await page.locator('[data-tour="class-graph"] [role="slider"]').first().focus();
      await page.keyboard.press(key);
      await expect(page.locator('.cg__tip')).toBeVisible();
      await everyText(page, `graph-${key}-${size.name}`);
    }
    await page.goto('./teacher/guide');
    await expect(page.locator('.guide table')).toHaveCount(3);
    await everyText(page, `guide-${size.name}`);
    await page.goto('./teacher/guide?resume=10');
    await expect(page.locator('.resume')).toBeVisible();
    await everyText(page, `guide-resume-${size.name}`);
  });

  test(`the teacher view fits at ${size.name}`, async ({ page }) => {
    test.setTimeout(420_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const day of [1, 1878, 1908, 3654]) {
      await page.goto(`./teacher?day=${day}`);
      await expect(page.locator('.roster__row')).toHaveCount(25);
      await everyText(page, `teacher-day${day}-${size.name}`);
    }
    await page.goto('./teacher/plan');
    await expect(page.locator('.unit__one')).toHaveCount(9);
    await everyText(page, `unit-plan-${size.name}`);
    // The longest dot's name, showing.
    await page.goto('./teacher?day=1');
    if (size.width < 600) await page.locator('.clock__toggle').click();
    for (const n of [1, 3, 4, 6, 7, 9]) {
      await page.locator(`li:nth-child(${n}) > .strip__dot`).focus();
      await page.keyboard.press('Shift');
      await everyText(page, `dot-${n}-${size.name}`);
    }
  });
}

for (const size of SIZES)
  test(`the tips, the menu and Coming soon fit at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto(at('', 736));
    await page.getByRole('button', { name: DEMO_TEXT.tipMore }).click();
    await everyText(page, `tip-${size.name}`);
    await page.goto(at('/tips', 3654));
    await expect(page.locator('.tips__one')).toHaveCount(12);
    await everyText(page, `tips-${size.name}`);
    await page.goto('./next');
    await expect(page.locator('.soon__card')).toHaveCount(3);
    await page.getByRole('button', { name: DEMO_TEXT.menu }).click();
    await expect(page.getByRole('link', { name: DEMO_TEXT.startAgain })).toBeVisible();
    await everyText(page, `coming-soon-${size.name}`);
  });

for (const size of SIZES)
  test(`every tip, told in full, fits at ${size.name}`, async ({ page }) => {
    test.setTimeout(240_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    for (const t of DAY_TIPS) {
      await page.goto(at('', t.day) + (t.day >= 1907 ? '&choice=hold' : ''));
      const tip = page.locator('.tip');
      await tip.getByRole('button', { name: DEMO_TEXT.tipMore }).click();
      await expect(tip).toContainText(t.tip);
      await expect(tip).toContainText(t.more!);
      await everyText(page, `tip-${t.id}-${size.name}`);
    }
  });

for (const size of SIZES)
  test(`Home: Savings and GICs stay the same distance apart, all ten years, at ${size.name}`, async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: size.width, height: size.height });
    const gaps: number[] = [];
    // Before, during and after the drop, with few GICs and many, held and sold.
    for (const [plan, day, choice] of [
      ['balanced', 1, ''],
      ['balanced', 8, ''],
      ['balanced', 372, ''],
      ['funds', 1002, ''],
      ['saver', 1870, ''],
      ['balanced', 1907, ''],
      ['funds', 1907, 'sell'],
      ['balanced', 2619, 'hold'],
      ['saver', 3290, 'sell'],
      ['balanced', 3654, 'hold'],
    ] as const) {
      await page.goto(at('', day, plan) + (choice && `&choice=${choice}`));
      await expect(page.locator('.home__funds')).toBeVisible();
      await page.waitForLoadState('networkidle');
      // All in one go, so nothing can move in between.
      const [savings, gics, funds] = await page.evaluate(() =>
        ['savings', 'gics', 'funds'].map((name) => {
          const r = document.querySelector(`.home__${name}`)!.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        }),
      );
      gaps.push(Math.round(gics.y - (savings.y + savings.height)));
      expect(gics.x).toBe(savings.x);
      if (size.width >= 840) {
        expect(funds.y).toBeCloseTo(savings.y, 0);
        expect(funds.x).toBeGreaterThan(savings.x + savings.width);
      } else expect(funds.y).toBeGreaterThan(gics.y + gics.height);
    }
    expect(gaps).toEqual(gaps.map(() => 16));
  });

test(`the money's-worth panel, opened, fits at every size`, async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto(at('', 3654, 'funds') + '&choice=hold');
  await page.locator('[data-tour="inflation-switch"]').click();
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await expect(page.locator('.infl__panel table')).toBeVisible();
    await everyText(page, `worth-${size.name}`);
  }
  // An iPhone: nothing scrolls, in the app's own font.
  await page.setViewportSize({ width: 375, height: 812 });
  await check(page, 'worth-iphone', 1, false);
  // Whatever the phone's own font is.
  await page.addStyleTag({
    content: ':root { --bb-font-body: Verdana, "DejaVu Sans", sans-serif; }',
  });
  const table = page.locator('.infl__panel .table');
  // The bold row and its tag are the widest it gets. 368 is the narrowest that's still a table.
  await expect(table.locator('.table__mark')).toHaveCount(1);
  for (const width of [375, 368]) {
    await page.setViewportSize({ width, height: 812 });
    await expect(table.locator('thead')).toBeVisible();
    expect(await table.evaluate((t) => t.scrollWidth - t.clientWidth)).toBe(0);
  }
});

test('the banner opens the welcome screen', async ({ page }) => {
  await page.goto(at('/graphs', 400));
  await page.getByRole('link', { name: new RegExp(DEMO_TEXT.banner) }).click();
  await expect(page.getByRole('heading', { name: DEMO_TEXT.welcomeTitle })).toBeVisible();
});
