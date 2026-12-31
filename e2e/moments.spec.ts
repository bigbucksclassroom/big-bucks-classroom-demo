// The big moments: the quiz, the drop's choice both ways, the reveal, and the teacher view.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { DEMO_TEXT } from '../src/demo/demoText.ts';
import { setText } from './layoutCheck';

const time = (page: Page) => page.locator('.clock__time');
const press = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Move the class clock' }).getByRole('button', { name }).click();
const card = (page: Page, name: string) => page.locator(`[data-tour="${name}"]`);

async function quizToDrop(page: Page) {
  await page.goto('./');
  await page.getByRole('link', { name: DEMO_TEXT.explore }).click();
  for (const answer of ['Wait and see', 'In about five years', "I'm fine with some ups and downs"])
    await page.getByText(answer).click();
  await expect(page.getByText('Your answers sound like')).toContainText('Balanced (medium risk)');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Wait and see' })).toBeChecked();
  await page.getByRole('link', { name: DEMO_TEXT.seePlans }).click();
  await expect(page.locator('.plan--suggested')).toContainText('Balanced');
  await page.locator('.plan--suggested').click();
  await expect(page).toHaveURL(/\/kid\?plan=balanced&day=1&quiz=111$/);
  for (let y = 2; y <= 6; y++) {
    await press(page, '+1 year');
    await expect(time(page)).toContainText(`Year ${y} · Month 1`);
  }
  // A year on would be Year 7, but the clock stops at the drop.
  await press(page, '+1 year');
  await expect(time(page)).toContainText('Year 6 · Month 3');
  await expect(time(page)).toContainText('day 21');
  await expect(card(page, 'drop-choice')).toContainText(DEMO_TEXT.dropBody);
  await expect(card(page, 'drop-choice')).toContainText("You said you'd wait. What will you do?");
  for (const name of ['Play', DEMO_TEXT.watchDaily, '+1 month', '+1 year', DEMO_TEXT.nextUp])
    await expect(page.getByRole('button', { name })).toBeDisabled();
}

test('quiz, plan, the drop, then hold', async ({ page }) => {
  await quizToDrop(page);
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await expect(page).toHaveURL(/choice=hold/);
  await expect(page.getByText(DEMO_TEXT.held)).toBeVisible();
  await expect(page.getByText('Why did you sell?')).toHaveCount(0);
  await press(page, DEMO_TEXT.nextUp);
  await expect(card(page, 'you-vs-class')).toContainText(
    'You held. 4 of your 24 classmates sold in the Year 6 drop.',
  );
  await expect(page.getByText(/^Yours: \$/)).toHaveCount(3);
  await expect(card(page, 'both-paths')).toHaveCount(0);
  await press(page, '+1 year');
  await press(page, '+1 year');
  await expect(card(page, 'both-paths')).toContainText(/You held\$1,\d{3}\.\d\d/);
  await expect(card(page, 'both-paths')).toContainText(/If you had sold\$1,\d{3}\.\d\d/);
});

test('quiz, plan, the drop, then sell', async ({ page }) => {
  await quizToDrop(page);
  await page.getByRole('button', { name: DEMO_TEXT.sell }).click();
  await expect(page).toHaveURL(/choice=sell/);
  await expect(page.getByRole('heading', { name: /Why did you sell/ })).toBeVisible();
  await expect(page.getByText(/In this demo, nothing is saved/)).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText(DEMO_TEXT.notSaved)).toBeVisible();
  await press(page, DEMO_TEXT.nextUp);
  await expect(card(page, 'you-vs-class')).toContainText(
    'You sold. So did 3 of your 24 classmates.',
  );
  await expect(
    page.getByText('You sold all your units on Year 6, Month 3, day 22').first(),
  ).toBeVisible();
  // A refresh keeps the choice.
  await page.reload();
  await expect(card(page, 'you-vs-class')).toContainText('You sold.');
  await press(page, '+1 year');
  await press(page, '+1 year');
  await expect(card(page, 'both-paths')).toContainText('If you had held');
  // Starting over asks again.
  await press(page, 'Back to Year 1');
  await expect(page).not.toHaveURL(/choice=/);
});

test('someone who said they’d buy more is told there’s only hold or sell here', async ({
  page,
}) => {
  await page.goto('./kid?plan=funds&day=1907&quiz=222');
  await expect(card(page, 'drop-choice')).toContainText(
    "You said you'd buy more. In the full version you could. Here, will you hold or sell?",
  );
});

test('Play stops at the drop, and the choice holds on every screen and on Back', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('./kid?plan=balanced&day=1906');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.clock.runFor(1000);
  await expect(card(page, 'drop-choice')).toBeVisible();
  await page.clock.runFor(5000);
  await expect(time(page)).toContainText('day 21');
  // Off to Graphs, choose there, and Back doesn't ask again.
  await page.getByRole('link', { name: 'Graphs', exact: true }).click();
  await page.getByRole('button', { name: DEMO_TEXT.sell }).click();
  await expect(page).toHaveURL(/graphs.*choice=sell/);
  await expect(page.getByText(DEMO_TEXT.sold('Year 7, Month 3'))).toBeVisible();
  // Stopped, not paused: it doesn't set off again by itself.
  await page.clock.runFor(5000);
  await expect(time(page)).toContainText('day 21');
  await expect(page.getByRole('button', { name: 'Play' })).toBeEnabled();
  await page.goBack();
  await expect(page).toHaveURL(/\/kid\?.*choice=sell/);
  await expect(card(page, 'drop-choice')).toHaveCount(0);
});

test('the reveal: only at the end, and only then are its files asked for', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  const secret = () =>
    asked.filter((u) => /reveal\.json|class-results\.json|class-summary\.json/.test(u));
  await page.goto('./kid/reveal?plan=funds&day=3000&choice=hold');
  await expect(page).toHaveURL(/\/kid\?plan=funds/);
  await expect(page.getByRole('link', { name: DEMO_TEXT.seeReveal })).toHaveCount(0);
  for (let i = 0; i < 2; i++) await press(page, '+1 year');
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(card(page, 'you-vs-class')).toBeVisible();
  expect(secret()).toEqual([]);
  expect(await page.locator('body').innerText()).not.toContain('2015');

  await page.getByRole('link', { name: DEMO_TEXT.seeReveal }).click();
  const reveal = card(page, 'reveal');
  for (const words of [
    DEMO_TEXT.revealShape,
    'The ups and downs you just lived through followed real market history from 2015 to 2024. The Year 4 dip was the late-2018 sell-off. The Year 6 drop was the 2020 pandemic crash. The Year 8 slide was 2022, when inflation and interest rates jumped.',
    DEMO_TEXT.revealPrices,
    DEMO_TEXT.replayTitle,
    DEMO_TEXT.replayStays,
    DEMO_TEXT.replayLesson,
    DEMO_TEXT.luckTitle,
    DEMO_TEXT.luckAsk,
  ])
    await expect(reveal).toContainText(words);
  await expect(reveal).not.toContainText('Year 1 was really');
  // Six final totals, the two for this plan the same as on "Your result".
  const table = card(page, 'strategies').getByRole('table', { name: DEMO_TEXT.compareTitle });
  for (const row of [
    /^Saver \$1,392\.27 \$1,231\.37$/,
    /^Balanced \$2,202\.26 \$1,497\.12$/,
    /^All in funds \$3,327\.10 \$1,857\.83$/,
  ])
    await expect(table.getByRole('row', { name: row })).toBeVisible();
  // Why the fastest plan won, directly under the table.
  await expect(card(page, 'strategies').locator('.table + p')).toHaveText(DEMO_TEXT.compareWhy);
  const money = page.getByRole('region', { name: DEMO_TEXT.topTitle });
  await expect(money.locator('li')).toHaveCount(5);
  await expect(money.locator('li').nth(0)).toContainText('Pixel Falcon');
  await expect(money.locator('li').nth(1)).toContainText('Rocket Otter (you)');
  // Next to it, the same class by patience: nicknames and points, never money.
  const patience = page.getByRole('region', { name: DEMO_TEXT.topPatienceTitle });
  await expect(patience.locator('.top5__name')).toHaveText([
    'Sunny Compass',
    'Robo Raccoon',
    'Northern Pine',
    'Pixel Falcon',
    'Rocket Otter (you)',
    'Triple Scoop',
  ]);
  await expect(patience.locator('strong')).toHaveText(
    [698, 697, 684, 680, 680, 680].map((n) => `${n} points`),
  );
  // The three on 680 points share a place, and say so to a screen reader too.
  await expect(patience.locator('.top5__place')).toHaveText([
    '1',
    '2',
    '3',
    TIED_4,
    TIED_4,
    TIED_4,
  ]);
  await expect(patience.locator('.place__tie')).toHaveText(['4 (tie)', '4 (tie)', '4 (tie)']);
  await expect(patience).not.toContainText('Ties share a place');
  await expect(money.locator('.top5__place')).toHaveText(['1', '2', '3', '4', '5']);
  await expect(patience).not.toContainText('$');
  // The late drop: everybody's real total, the replay's, and what the timing cost them.
  const late = page.getByRole('region', { name: DEMO_TEXT.replayTitle });
  await expect(late.locator('h2 + p')).toHaveText(
    'Same drop, different timing. We replayed the ten years with the drop moved to Year 10. When it came late, the leaders had no time to recover.',
  );
  await expect(late.getByRole('columnheader')).toHaveText([
    'Student',
    'Real run (drop in Year 6)',
    'Drop in Year 10 instead',
    'Difference',
  ]);
  await expect(late.getByRole('rowheader')).toHaveText([
    'Pixel Falcon',
    'Rocket Otter (you)',
    'Triple Scoop',
    'Robo Raccoon',
    'Boomerang',
    'Slow & Steady',
  ]);
  await expect(late.locator('td:last-child .table__cell')).toHaveText([
    '−$1,714.57',
    '−$1,224.60',
    '−$1,276.80',
    '−$1,040.98',
    '−$1,085.88',
    '−$17.32',
  ]);
  await expect(
    late.getByRole('row', { name: 'Pixel Falcon $4,379.26 $2,664.69 −$1,714.57' }),
  ).toBeVisible();
  await expect(late.locator('.table + p')).toHaveText(DEMO_TEXT.replayStays);
  expect(secret()).toHaveLength(3);
});

/** How a shared 4th place reads in the page: what's seen (hidden from a screen reader), then what's heard. */
const TIED_4 = '4 (tie)tied for 4th';

test('the reveal: a tie by money would say so too', async ({ page }) => {
  await page.route('**/class-results.json', async (route) => {
    const response = await route.fetch();
    const results = await response.json();
    results.top[4].total = results.top[3].total;
    await route.fulfill({ response, json: results });
  });
  await page.goto('./kid/reveal?plan=balanced&day=3654&choice=hold');
  const money = page.getByRole('region', { name: DEMO_TEXT.topTitle });
  await expect(money.locator('.top5__place')).toHaveText(['1', '2', '3', TIED_4, TIED_4]);
});

test('the teacher view: ties in the patience ranking say so', async ({ page }) => {
  await page.goto('./teacher?day=3654');
  const places = card(page, 'patience-board').locator('.board__place');
  await expect(places).toHaveCount(25);
  expect((await places.allTextContents()).slice(0, 7)).toEqual([
    '1',
    '2',
    '3',
    TIED_4,
    TIED_4,
    TIED_4,
    '7',
  ]);
});

/** The font that comes with the app, so names are as wide on every computer. */
const ownFont = (page: Page) =>
  page.evaluate(() => document.documentElement.style.setProperty('--bb-font-body', 'Figtree'));

for (const width of [360, 390, 412, 1280])
  test(`a tie fits on one line with its nickname, ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    /** How many lines each one's words are on. */
    const lines = (l: Locator) =>
      l.evaluateAll((all) =>
        all.map((e) => {
          const range = document.createRange();
          range.selectNodeContents(e);
          const tops = [...range.getClientRects()].map((r) => r.top).sort((a, b) => a - b);
          return 1 + tops.filter((t, i) => i && t - tops[i - 1] > 8).length;
        }),
      );
    for (const wide of [false, true]) {
      await page.goto('./kid/reveal?plan=funds&day=3654&choice=hold');
      const patience = page.getByRole('region', { name: DEMO_TEXT.topPatienceTitle });
      await expect(patience.locator('.place__tie')).toHaveCount(3);
      await setText(page, 1, wide);
      expect(await lines(patience.locator('.place__tie'))).toEqual([1, 1, 1]);
      // Nicknames in the app's own font, and on a phone in a wide one too.
      if (!wide) await ownFont(page);
      if (!wide || width < 480)
        expect(await lines(patience.locator('.top5__name'))).toEqual([1, 1, 1, 1, 1, 1]);
      // The nickname is beside its place, not under it.
      for (const li of await patience.locator('li').all()) {
        const place = (await li.locator('.top5__place').boundingBox())!;
        const name = (await li.locator('.top5__name').boundingBox())!;
        expect(name.x).toBeGreaterThanOrEqual(place.x + place.width);
        expect(name.y).toBeLessThan(place.y + place.height);
      }
      // On the teacher view, the widest: two figures and a tie.
      for (const day of [400, 3654]) {
        await page.goto(`./teacher?day=${day}`);
        const board = card(page, 'patience-board');
        await expect(board.locator('.place__tie').first()).toBeVisible();
        await setText(page, 1, wide);
        const ties = await lines(board.locator('.place__tie'));
        expect(ties).toEqual(ties.map(() => 1));
        // Name and nickname together: a phone has no room for those in a wide font.
        if (wide) continue;
        await ownFont(page);
        const names = await lines(board.locator('.board__name'));
        expect(names, `day ${day}`).toEqual(names.map(() => 1));
      }
    }
  });

test('the reveal: both top 5s side by side, and one above the other on a phone', async ({
  page,
}) => {
  await page.goto('./kid/reveal?plan=balanced&day=3654&choice=hold');
  const at = async (name: string) =>
    (await page.getByRole('region', { name, exact: true }).boundingBox())!;
  for (const [width, beside] of [
    [1280, true],
    [768, true],
    [390, false],
    [320, false],
  ] as const) {
    await page.setViewportSize({ width, height: 800 });
    const money = await at(DEMO_TEXT.topTitle);
    const patience = await at(DEMO_TEXT.topPatienceTitle);
    if (beside) {
      expect(patience.y, `${width}`).toBe(money.y);
      expect(patience.x).toBeGreaterThan(money.x + money.width);
    } else {
      expect(patience.y, `${width}`).toBeGreaterThan(money.y + money.height);
      expect(patience.x).toBe(money.x);
    }
  }
});

test('the teacher view: the class clock, the list, the moments and the ranking', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('link', { name: DEMO_TEXT.teacherView }).click();
  await expect(page.getByText(DEMO_TEXT.teacherSample)).toBeVisible();
  await expect(page.locator('.roster__row')).toHaveCount(25);
  // The key names every badge, and each icon says its own.
  await expect(page.locator('.key li')).toHaveCount(5);
  await expect(page.getByRole('img', { name: 'Badge: First GIC', exact: true })).not.toHaveCount(0);
  await expect(page.locator('.teacher__spot')).toHaveText('Everyone starts with $1,000.');
  await press(page, '+1 month');
  await expect(time(page)).toContainText('Year 1 · Month 2');
  // What's still to come has a date, and no name or questions yet.
  const lesson = (n: number) => page.locator('.lesson').nth(n);
  await expect(lesson(6).locator('h3')).toHaveText(DEMO_TEXT.comingUp);
  await expect(page.locator('.lesson__asks')).toHaveCount(2);
  await lesson(6).getByRole('button').click();
  await expect(time(page)).toContainText('Year 6 · Month 3');
  await expect(page.locator('.teacher__spot')).toHaveText(
    '4 students sold during the Year 6 drop. 21 held on.',
  );
  await expect(page.locator('.lesson--now')).toContainText(
    'Could anyone know what prices would do next?',
  );
  await expect(lesson(6).locator('h3')).toHaveText('Hold or sell?');
  await expect(page.locator('.lesson')).toHaveCount(9);
  await expect(page.locator('.lesson__asks')).toHaveCount(7);
  for (const n of await page.locator('.lesson__asks').all()) {
    const asks = await n.locator('li').count();
    expect(asks === 2 || asks === 3).toBe(true);
  }
  await expect(page.getByText(DEMO_TEXT.moneyNote)).toBeVisible();
  // The whole class's ranking is here. Students see only the top 5, at the reveal.
  const board = card(page, 'patience-board');
  await expect(board.locator('.board__row')).toHaveCount(25);
  await expect(board).not.toContainText('$');
  await expect(page.getByRole('switch')).toHaveCount(1);
});

test('teacher view: patience comes right after the class, and says when nobody has points', async ({
  page,
}) => {
  for (const day of [1, 36, 176]) {
    await page.goto(`./teacher?day=${day}`);
    const board = card(page, 'patience-board');
    await expect(board.getByText('No patience points yet', { exact: true })).toBeVisible();
    await expect(board.locator('.board__row')).toHaveCount(0);
    await expect(board).not.toContainText('(tie)');
  }
  // The first day anybody has some, everybody is listed again.
  await page.goto('./teacher?day=183');
  await expect(card(page, 'patience-board').locator('.board__row')).toHaveCount(25);
  await expect(page.getByText('No patience points yet')).toHaveCount(0);
  const order = await page
    .locator('.teacher__main > section')
    .evaluateAll((all) => all.map((s) => s.getAttribute('data-tour')));
  const at = order.indexOf('teacher-class');
  expect(order.slice(at, at + 3)).toEqual(['teacher-class', 'patience-board', 'teacher-moments']);
});

test('patience: students see their own score and what earned it, and no ranking', async ({
  page,
}) => {
  await page.goto('./kid?plan=saver&day=1');
  await expect(card(page, 'patience')).toContainText(DEMO_TEXT.boardEmpty);
  // An old link with the board switched on is no different.
  await page.goto('./kid?plan=saver&day=3654&choice=hold&board=on');
  const mine = card(page, 'patience');
  await expect(mine).toContainText('597 points');
  await expect(mine.locator('dt')).toHaveText(Object.values(DEMO_TEXT.patienceFor));
  await expect(mine.locator('dd')).toHaveText(['350', '200', '27', '20']);
  await expect(mine).not.toContainText('$');
  await expect(card(page, 'patience-board')).toHaveCount(0);
  await expect(page.getByText('Sunny Compass')).toHaveCount(0);
  await mine.getByText(DEMO_TEXT.boardHow).click();
  await expect(mine).toContainText(DEMO_TEXT.boardMoney);
  await page.getByRole('link', { name: DEMO_TEXT.teacherView }).click();
  await expect(card(page, 'patience-board').locator('.board__row').first()).toContainText(
    'Sunny Compass',
  );
});

test('patience: after holding, a line says when those points arrive, until they do', async ({
  page,
}) => {
  const line = card(page, 'patience').getByText(DEMO_TEXT.patienceLater);
  await page.goto('./kid?plan=balanced&day=1907');
  await expect(card(page, 'patience')).toBeVisible();
  await expect(line).toHaveCount(0);
  await page.getByRole('button', { name: DEMO_TEXT.hold, exact: true }).click();
  await expect(line).toBeVisible();
  for (const plan of ['saver', 'balanced', 'funds']) {
    for (const day of [2003, 2066]) {
      await page.goto(`./kid?plan=${plan}&day=${day}&choice=hold`);
      await expect(line).toBeVisible();
      await expect(card(page, 'patience')).not.toContainText(DEMO_TEXT.patienceFor.drops);
    }
    await page.goto(`./kid?plan=${plan}&day=2073&choice=hold`);
    await expect(card(page, 'patience')).toContainText(DEMO_TEXT.patienceFor.drops);
    await expect(line).toHaveCount(0);
    // Whoever sold has none on the way.
    await page.goto(`./kid?plan=${plan}&day=2003&choice=sell`);
    await expect(card(page, 'patience')).toContainText('points');
    await expect(line).toHaveCount(0);
  }
});

test('to the teacher view and back keeps the plan, and can’t skip the drop’s choice', async ({
  page,
}) => {
  await page.goto('./kid?plan=saver&day=400&quiz=000');
  await page.getByRole('link', { name: DEMO_TEXT.teacherView }).click();
  await expect(time(page)).toContainText('Year 2 · Month 2');
  await page.locator('.lesson').nth(7).getByRole('button').click();
  await page.getByRole('link', { name: DEMO_TEXT.teacherBack }).click();
  await expect(page).toHaveURL(/\/kid\?plan=saver&day=1907&quiz=000$/);
  await expect(card(page, 'drop-choice')).toBeVisible();
});

test('rates change: one card with every rate, and one Got it', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=2557&choice=hold');
  await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
  const rates = page.locator('[data-tour="rate-card"]');
  await expect(rates).toHaveCount(0);
  // A year with six changes in it: still one card, from the first rate to the last.
  await press(page, '+1 year');
  await expect(rates).toContainText('Interest rates went up');
  await expect(rates.getByRole('row')).toHaveCount(8);
  await expect(rates.getByRole('row', { name: /^Savings 0\.25% 3\.5%/ })).toBeVisible();
  // None of the old notices, one for each rate, and it stays closed on another screen and back.
  await expect(page.locator('.banner')).not.toContainText('rate is now');
  await rates.getByRole('button', { name: 'Got it' }).click();
  await expect(rates).toHaveCount(0);
  await page.getByRole('link', { name: 'Graphs', exact: true }).click();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
  await expect(rates).toHaveCount(0);
});

const RATES = ['1%', '2%', '3%', '4%', '5%'];
/** The highlighted row, as a screen reader hears its name. */
const NEAR = "closest to today's inflation";

test('money’s worth, first year: prices since Year 1, and no row picked out', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => r.url().includes('later.json') && asked.push(r.url()));
  await page.goto('./kid?plan=balanced&day=1');
  await expect(card(page, 'you-vs-class')).toBeVisible();
  await page.waitForLoadState('networkidle');
  // The table's file loads only when the panel opens.
  expect(asked).toEqual([]);
  await card(page, 'inflation-switch').click();
  const panel = page.locator('.infl__panel');
  await expect(panel.locator('h2')).toHaveText([
    "If your $1,000.00 stopped growing, here's what it would buy:",
  ]);
  await expect(panel.getByRole('columnheader')).toHaveText([
    'Inflation per year',
    'In 1 year',
    'In 3 years',
    'In 5 years',
  ]);
  await expect(panel.getByRole('rowheader')).toHaveText(RATES, { useInnerText: true });
  await expect(panel.getByRole('row', { name: '3% $970.87 $915.14 $862.61' })).toBeVisible();
  expect(asked).toHaveLength(1);
  // The last day of Year 1 is still the first-year version.
  for (const day of [1, 365]) {
    await page.goto(`./kid?plan=balanced&day=${day}`);
    await expect(panel.locator('.infl__total')).toHaveText(
      day === 1
        ? 'Prices are up 0% since Year 1, so your $1,000.00 buys what $1,000.00 did then.'
        : 'Prices are up 1.1% since Year 1, so your $1,001.52 buys what $990.65 did then.',
    );
    await expect(panel.getByRole('row')).toHaveCount(6);
    await expect(panel.locator('.table__mark')).toHaveCount(0);
    for (const later of ['right now', 'an average of', 'closest to'])
      await expect(panel).not.toContainText(later);
  }
});

test('money’s worth, after that: today’s rate, the average, and the nearest row', async ({
  page,
}) => {
  await page.goto('./kid?plan=balanced&day=3654&choice=hold');
  await card(page, 'inflation-switch').click();
  const panel = page.locator('.infl__panel');
  await expect(panel.getByRole('row')).toHaveCount(6);
  // In this order, and nothing else.
  await expect(panel).toHaveText(
    new RegExp(
      [
        'Inflation means prices rise over time, so the same money buys a little less each year\\.',
        'Inflation right now: 2\\.4% per year \\(prices compared with 12 months ago\\)',
        'Since Year 1: prices have risen an average of 2\\.5% per year, so your \\$2,202\\.26 buys what \\$1,714\\.35 did in Year 1\\.',
        "If your \\$2,202\\.26 stopped growing, here's what it would buy:",
        'Inflation per year',
      ].join('.*'),
    ),
  );
  for (const gone of ['So far', 'Looking ahead', "didn't grow at all", 'faster than anything'])
    await expect(panel).not.toContainText(gone);
  // 2.4% is nearest 2%: bold, tagged, and announced.
  const near = panel.locator('.table__mark');
  await expect(near).toHaveCount(1);
  await expect(near.getByRole('rowheader', { name: `2% ${NEAR}`, exact: true })).toBeVisible();
  await expect(near.getByText('≈ today')).toBeVisible();
  await expect(near.getByRole('cell').first()).toHaveCSS('font-weight', '700');
  await expect(panel.getByRole('row', { name: '3% $2,138.12 $2,015.38 $1,899.69' })).toBeVisible();
  // On a narrow phone each row is a list, and the nearest still stands out.
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(panel.locator('thead')).toBeHidden();
  await expect(near).toContainText('2% inflation per year');
  await expect(near.getByText('≈ today')).toBeVisible();
  await expect(near.getByRole('rowheader', { name: NEAR })).toBeVisible();
  await expect(near.getByRole('cell').first()).toHaveCSS('font-weight', '700');
});

test('money’s worth over 5%: no row picked out, and the table says why', async ({ page }) => {
  const above = 'Prices are rising faster than anything in this table right now.';
  await page.goto('./kid?plan=balanced&day=2731&choice=hold');
  await card(page, 'inflation-switch').click();
  const panel = page.locator('.infl__panel');
  // Exactly 5% still has a row.
  await expect(panel).toContainText('Inflation right now: 5.0% per year');
  await expect(panel.getByRole('rowheader', { name: `5% ${NEAR}`, exact: true })).toBeVisible();
  await expect(panel).not.toContainText(above);
  await page.goto('./kid?plan=balanced&day=2780&choice=hold');
  await expect(panel).toContainText('Inflation right now: 5.5% per year');
  await expect(panel.locator('.table + p')).toHaveText(above);
  await expect(panel.locator('.table__mark')).toHaveCount(0);
  await expect(panel).not.toContainText('≈ today');
});

test('check the math: the first interest with the student’s own numbers', async ({ page }) => {
  await page.goto('./kid?plan=balanced&day=8');
  await expect(page.getByRole('heading', { name: /Total worth/ })).toBeVisible();
  const math = card(page, 'check-math');
  await expect(math).toHaveCount(0);
  await press(page, DEMO_TEXT.nextUp);
  await expect(math).toContainText(
    'balance × yearly rate ÷ 365 (366 in a leap year) = interest for one day',
  );
  await expect(math.locator('li')).toHaveText([
    '$700.00 for 1 day: $700.00 × 0.5% ÷ 365 = 0.96¢',
    '$200.00 for 30 days: $200.00 × 0.5% ÷ 365 = 0.274¢ a day, about 8.22¢ in all',
  ]);
  await expect(math).toContainText('Total for 31 days: 9.18¢, paid as 10¢');
  // The same 10¢ as the history line.
  await expect(page.locator('.activity__row', { hasText: 'Interest' }).first()).toContainText(
    '$0.10',
  );
  await press(page, DEMO_TEXT.nextUp);
  await expect(math).toHaveCount(0);
});

test('the class graph: it grows with the clock, and says who a line is', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('./teacher?day=1902');
  const graph = card(page, 'class-graph');
  await expect(graph.getByText('Students', { exact: true })).toBeVisible();
  // Nothing that hasn't happened yet.
  await expect(graph).not.toContainText('Held through the drop');
  await expect(graph.locator('.cg__marker')).toHaveCount(0);
  await expect(card(page, 'class-finish')).toHaveCount(0);
  await press(page, DEMO_TEXT.nextUp);
  await expect(graph.locator('dl')).toContainText('Held through the drop21 of 25');
  await expect(graph.locator('.cg__marker')).toHaveCount(1);
  await expect(graph).toContainText('Year 6, Month 3');
  await expect(graph).not.toContainText('Rates rise, prices jump');
  for (let i = 0; i < 2; i++) await press(page, DEMO_TEXT.nextUp);
  await expect(time(page)).toHaveText('End of Year 10');
  await expect(graph.locator('dl')).toContainText('$1,978.53');
  await expect(graph.locator('dl')).toContainText('$1,179.71 – $4,379.26');
  await expect(graph).toContainText('Rates rise, prices jump');
  await expect(graph).toContainText('Year 8, Month 3');
  for (const total of ['$3,278.33', '$2,207.57', '$1,342.92'])
    await expect(graph).toContainText(total);

  // By pointing: the end of the Balanced line.
  const tip = graph.locator('.cg__tip');
  const dot = (await graph.locator('[data-line="balanced"] circle').boundingBox())!;
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
  await expect(tip).toHaveText('Two Wheels · BalancedEnd of Year 10 · held · $2,207.57');
  await page.mouse.move(5, 5);
  await expect(tip).toHaveCount(0);
  // By keyboard: up from All in funds is the top of the band.
  const lines = graph.getByRole('slider').first();
  await lines.focus();
  await page.keyboard.press('ArrowUp');
  await expect(lines).toHaveAttribute('aria-valuetext', /^Pixel Falcon · .*Highest.*\$4,379\.26$/);
  // And everyone's finish.
  await expect(card(page, 'class-finish').locator('circle')).toHaveCount(25);
  const finish = card(page, 'class-finish').getByRole('slider');
  await finish.focus();
  await page.keyboard.press('Home');
  await expect(finish).toHaveAttribute('aria-valuetext', /\$1,179\.71$/);
});

test('on a phone, tapping the class graph says who it is', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto('./teacher?day=3654');
  const graph = card(page, 'class-graph');
  await expect(graph).toContainText('A The drop · Year 6, Month 3');
  await expect(graph).toContainText('B Rates rise, prices jump · Year 8, Month 3');
  await graph.locator('[data-line="saver"] circle').click({ force: true });
  await expect(graph.locator('.cg__tip')).toContainText('Penny Puffin · Saver');
});
