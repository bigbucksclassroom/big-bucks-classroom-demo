# Milestone 7: teacher-ready polish (spec)

Approved by JD on Dec 29, 2026. Written by Moose for Buck.

Companion files in this folder:

- `docs/teacher-guide.md`: the approved teacher quick guide text (item 1).
- `docs/mockups/teacher-graph-mockup.html`: the class graph mockup (item 7). It is a design-tool file, so it won't open on its own: read it for layout, colours, labels and the SVG shapes. Its numbers are samples only.

## Ground rules (unchanged)

- Same discipline as always: plan first, tests first, known-answer tests, integer cents, small commits, CI must pass.
- **No money maths in the browser.** Any new number (inflation-adjusted totals, class graph band and medians, the strategy comparison, the interest check) is produced by the data generator in the private engine repo and written into the demo JSON. The browser only displays it. Each new number gets a known-answer test in the engine repo.
- The Big Bucks folder (`C:\dev\Big-Bucks`) stays read-only: file-reading tools only, no commands, nothing copied from `.env`, keys or backups.
- No real names anywhere. Run the names check before every commit.
- Grade 7–9 wording: short sentences, plain words.
- Never show the real years before the reveal.
- The demo still collects no student data. Any "seen it once" flag uses `localStorage`, wrapped in try/catch, and the app works if storage is unavailable.
- Do not deploy. JD deploys after he reviews.

## The items

### 1. Teacher guide page

- New page in the demo: **Teacher guide**, using the text in `docs/teacher-guide.md` exactly (fix only obvious formatting).
- Same look as the unit plan. Tables stay tables. The interest formula shows as a clear one-line formula.
- A **Print** button. Print styles hide the app's menus and buttons, keep tables from splitting across pages where possible, and use readable body text (11–12 pt). "Save as PDF" in the browser's print window should give a clean result.
- Links to it from: (a) the teacher view, as a "Teacher guide" button next to the unit plan; (b) tour step 10, one line: "New to investing? Read the 10-minute teacher guide."; (c) the top of the unit plan page.
- Not on the welcome screen.

### 2. End of tour: two clear choices

- The tour's last screen shows two large buttons: **Try it yourself** (starts the demo from the very beginning) and **Give feedback**.
- Any other options currently there become small text links underneath, or are removed if they add nothing. In your plan, tell JD what the current extra options are and what you propose for each.

### 3. Getting feedback without nagging

- **"Before you go" card:** after the reveal has been shown (not during it), show once: "2 minutes? Tell us if you'd use this." Buttons: **Give feedback** and **Maybe later**. Shown once per browser.
- **Feedback button** in the header on every screen, small and quiet.
- Both open the existing Google Form link in a new tab. Don't change the link.
- Anywhere the demo says the form takes "2 minutes", change it to "3 minutes" (the form now has more questions). The card text above becomes "3 minutes? Tell us if you'd use this."

### 4. "Tell me more" texts

- Replace every "Tell me more" text with the approved versions in the table at the end of this file. Short tips stay as they are.
- The inflation one shows its six rows as a small table (columns: Inflation per year, $100 buys after 1 year, $100 buys after 10 years). These six values are a known-answer test: $100 ÷ (1 + rate)^years, rounded to cents.

### 5. "What will it buy": one line, not one per investment

- Remove the "what will it buy" line under each investment.
- Add one line on the student's total: "Your $1,240 buys what $1,050 bought in Year 1." (example numbers).
- The inflation-adjusted figure comes from the generator (deflated by the demo's own price index since Year 1, Month 1), with a known-answer test.

### 6. Patience scores: personal, not a class board

- Students see only their own patience score and what earned it (a short list of the reasons and points).
- The ranking of patience scores appears only in the teacher view.
- Remove or hide the student-facing patience leaderboard. Keep the money top 5 at the reveal as it is.

### 7. Class graph in the teacher view

Build it as in the mockup, above the existing student table (which stays unchanged):

- **Four summary tiles:** Students; Held through the drop (e.g. 21 of 25); Middle of the class; Lowest to highest.
- **"The class over 10 years" chart:**
  - a shaded band from the lowest to the highest student at each point in time;
  - one line per plan (Saver, Balanced, All in funds) showing that plan's middle (median) student;
  - dashed markers with labels: "The drop" at Year 6, Month 3 ("Year 6, Month 3 · savings rates cut"), and "Rates rise, prices jump" at Year 8;
  - end labels with each plan's final middle value;
  - tap or hover any line or point to see the student's nickname, plan, hold/sell and value;
  - colours as in the mockup: All in funds orange `#C77D1A`, Balanced green `#1F7A4D`, Saver blue `#3B6EA8`, band `#DDE4DE`.
- **"Where everyone finished" dot strip:** one dot per student by final total, coloured by plan, hollow if they sold in the drop, with a dashed "Middle" marker.
- Band, medians, tiles and dot positions are generated data. Known-answer tests check that each plan's line is that plan's median, the band contains every student, and the tiles match the student table.
- Must work on a phone (scrolls or simplifies cleanly) and in Present mode.

### 8. Rate changes: one summary card

- When rates change, show one card with a small table: each product (Savings, each GIC term) with old rate → new rate and an up or down arrow, and one **Got it** button.
- Replaces clicking through the changes one at a time.

### 9. Sponsor placeholder

- Use the approved lockup: "Made free for schools by" followed by a dashed box reading "Sponsor logo".
- Show it small at the bottom of the welcome screen, in the unit plan and teacher guide footers (screen and print), and as a quiet footer in the teacher view.
- Never on student screens during play. No fake company name.

### 10. Market scan changes

- **Opening line** on the welcome screen and tour step 1: "A money simulation that rewards patience, not lucky stock picks."
- **"Compare the strategies" table** in the reveal: rows Saver, Balanced, All in funds; columns Held and Sold; each cell the final total for that path. Values from the generator, with a known-answer test that they match the six existing paths.
- **"Check the math" card** on the first interest day: shows the student's own numbers, "balance × yearly rate ÷ 365 (366 in a leap year) = interest for one day", then the month's total and a line explaining it's paid monthly and rounded up to the next cent. All numbers come from the data; the browser does no arithmetic.
- **Plan picker note**, one small line: "In this demo you pick one of three ready-made plans. In the full version, students build their own mix and can move money whenever they choose."

### 11. Badges (only if not already done from the last round)

- A legend explaining each badge icon, a fixed badge order, accessible names on every icon, and a neutral colour for the GIC badge instead of red.

## How to work

1. Read this file, `docs/teacher-guide.md` and the mockup. Reply to JD with your plan: the order you'll build in, which items need engine changes, the new data fields, the tests you'll add, and anything unclear. **Wait for JD's OK before writing code.**
2. Engine items first (items 5, 7, 10): add the generated fields and their known-answer tests in the private engine repo, regenerate the demo JSON, and confirm all existing checks still pass.
3. Then the demo items, one commit per item, with unit and browser tests.
4. Check every new screen at phone width, laptop width and in Present mode. Check printing for the teacher guide and unit plan.
5. Run the names check, the full test suite and CI.
6. Update `docs/` (tour script if steps changed, and a short Milestone 7 note) and report back to JD with: what changed, commit IDs, test counts, anything you skipped and why, and screenshots of the class graph, the reveal comparison table, the rate-change card and the teacher guide print preview.

## Approved "Tell me more" texts

| Tip | Tell me more |
| --- | --- |
| First deposit | Think of categories as separate buckets: your own savings, a joint account with a parent and a TFSA are each protected up to $100,000. You don't sign up or pay; it's automatic at member banks. Funds, stocks and crypto aren't covered. |
| First interest paid | Try it: multiply your savings by the rate, then divide by 365 (366 in a leap year). $300 at 0.5% earns about 0.4¢ a day, or about 12¢ a month. Banks can pay you because they lend your money to others at a higher rate. |
| First GIC | Longer terms usually pay a higher rate, because the bank gets to use your money for longer. The catch: in this demo, cashing a GIC early gives your money back with no interest. Real banks' rules vary, and some GICs can't be cashed early at all. |
| GIC renewed | $1,000 at 5% for 10 years: interest on the $1,000 alone adds up to $500. Renewing with the interest each year gives about $629 instead. The extra $129 is interest earned on interest, and the gap grows every year. |
| Rule of 72 | Try a few: at 3%, about 24 years; at 9%, about 8. It works for debt too: an unpaid credit card balance at 20% doubles in about 3.6 years. |
| First fund buy (diversification) | Picture a fund of 100 equal-sized companies: if one falls by half, the whole fund drops only about 0.5%. An index fund copies a whole market list instead of picking companies, which usually keeps fees low. |
| First fund buy (risk) | In the Year 6 drop, funds fell about 35% in a few weeks while savings and GICs didn't fall at all. Ask yourself: if this money dropped by a third tomorrow, would you need it soon? |
| Dividend arrives | In this demo, dividends arrive in Months 1, 4, 7 and 10. $500 in the Big Companies Fund at 1.8% a year earns about $9 a year, about $2.25 each time. Not every company pays them; some put all their profits back into growing. |
| Big drop (before the reveal) | Some recoveries took months, others took years, and nobody can tell in advance which kind it will be. One country's market took more than 30 years to get back to its old high. That's why money you'll need soon doesn't belong in funds. |
| Thinking of selling (after the choice) | Seven of the US market's 10 best days in three decades came within a week of one of its 10 worst. To come out ahead by selling, you have to be right twice: when to get out and when to get back in. |
| Inflation switch | Inflation means prices rise over time, so the same money buys a little less each year. Canada aims to keep it around 2%. Then the table: 0% → $100.00 / $100.00; 1% → $99.01 / $90.53; 2% → $98.04 / $82.03; 3% → $97.09 / $74.41; 4% → $96.15 / $67.56; 5% → $95.24 / $61.39 (after 1 year / after 10 years). |
| Rate change | Higher rates make borrowing cost more, so people and businesses spend less and prices cool down. Savers earn more; borrowers pay more. In Year 8 of this demo, the savings rate rose from 0.25% to 3.5%. |
| End of unit (TFSA) | You need to live in Canada and have a Social Insurance Number; in some provinces you open one at 19. It can hold savings, GICs and funds, and money you take out isn't taxed. |
| After the reveal: 2008 and 2020 | Same kind of drop, very different recoveries: after 2008 the market took more than five years to get back to its old high, and after the 2020 drop about six months. Your class lived through a drop shaped like the faster one. |
| After the reveal: 2022 inflation | The last year with higher inflation was 1982, at 10.9%. That spike is why the Bank of Canada raised rates so quickly, and why the savings rate in Year 8 jumped. |

If any demo figure above (the 35% drop, 1.8% dividend yield, or the Year 8 rates) doesn't match the generated data exactly, use the data's figure and tell JD.
