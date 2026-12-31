# Milestone 7: what changed

The plan is [milestone-7-spec.md](milestone-7-spec.md). The figures come from the private money engine;
[demo-data.md](demo-data.md) says which file holds what.

| Item | What it is now | Where |
| --- | --- | --- |
| 1. Teacher guide | [teacher-guide.md](teacher-guide.md) as a page, on screen and in print. The page reads that file: change the words there and nowhere else. | `src/teacher/TeacherGuide.tsx` |
| 2. End of the tour | Two large buttons, Try it yourself (the quiz, nothing carried over) and Give feedback. The rest are small links. | `src/demo/tour.ts` |
| 3. Feedback | A small link in the bar on the welcome screen and teacher view, and in the tour's bubble. "Before you go" once per browser, at the end of the reveal. | `DemoBanner.tsx`, `BeforeYouGo.tsx` |
| 4. Tell me more | The approved longer tips. | `src/demo/tips.json` |
| 5. Year 1 money | One line for the total, none on the cards. | `src/kid/learn/Inflation.tsx` |
| 6. Patience | Students see only their own points and why. The ranking is in the teacher view. | `src/kid/class/PatienceCard.tsx` |
| 7. Class graph | Four figures, the range, each plan's middle student, and a dot for everyone at the end. It never draws past the class clock. | `src/teacher/ClassGraph.tsx` |
| 8. Rate changes | One card with every rate, before and after. | `src/kid/home/rateChanges.ts` |
| 9. Sponsor | "Made free for schools by" and an empty dashed box, never on a student's screen. | `src/components/Sponsor.tsx` |
| 10. Market scan | The opening line, the plan picker's note, Check the math, and Compare the strategies. | `CheckMath.tsx`, `Reveal.tsx` |
| 11. Badges | What each badge is for, in a fixed order, with a name on every icon. | `src/kid/look/Badges.tsx` |

Good to know:

- The "First fund buy (risk)" text in the spec's table was replaced after review: it shows in Year 1, and
  named the Year 6 drop. A test now keeps every tip before Year 6, Month 3 from giving that away.
- A student's group on the class graph is their **closest plan**: the ready-made plan their own mix is
  most like (Saver 8, Balanced 12, All in funds 5).
- In a group with an even number of students, the middle student is the lower of the two in the middle.
- The rate card compares the rates before and after the clock's last move, and stays until the clock
  moves again or the student presses Got it.
- "Before you go" is remembered in the browser (`localStorage`) and nowhere else.

## 7.1: no spoilers, and small fixes

- Students, and anything projected, only see what has already happened. Until the clock reaches a moment,
  the timeline and the teacher view call it "Coming up", without its questions, and Next says "Next big
  moment". The moment itself is "Hold or sell?"; only the unit plan calls it the bottom of the drop.
  `nameOn` in `src/demo/lessonMap.ts` decides, and `e2e/spoilers.spec.ts` reads every screen to check.
- The tour's bubble stays at the bottom of the screen, with Skip, Back and Next in one place on every step.
- Points for holding are counted when the drop is over (the end of Year 6, Month 8). Until then a line
  under the score says so.

## 7.2: the way back to the tour, and the reveal

- The teacher guide and unit plan have a bar at the top, "You're on the tour (step 10 of 11)", when they
  were opened from the tour (`resume=10` in the address). `src/demo/ResumeTour.tsx` draws it.
- Present is a button with a screen on it, "Present on a projector". It shows on wide screens only.
- The reveal says why All in funds won this time, and shows the top 5 by patience next to the top 5 by
  money: nicknames and points. Everybody in a tie is listed, so there are six. The whole ranking is still
  only in the teacher view.

## 7.3: ties

- Students who share a place show "4 (tie)" in every ranking, and a screen reader hears "tied for 4th".
  `src/components/Place.tsx` draws it for the reveal's two top 5s and the teacher view's patience board.

## 7.4: the late drop, what money is worth, and two layout fixes

- "What if the drop had come in Year 10?" is one table: the real run, the late drop, and the difference.
  The differences come from the generator (`replay.difference` in `class-results.json`).
- "What is my money really worth?" opens a panel: what inflation is, then how far prices are up so far
  (`prices_up` in `class-home.json`) and what the total buys because of it.
- Under that, "Looking ahead" is a table of what today's total would buy in 1, 3 and 5 years at 1% to 5%
  inflation, if it didn't grow. The generator works out every figure (`students/<id>/later.json`, about
  68 KB each), and the file loads only when the panel opens.
- The teacher view's patience ranking comes right after Class at a glance, and says "No patience points
  yet" until somebody has some (the end of Year 1, Month 6).
- Home's cards are two separate columns on a wide screen, so the gap between Savings and GICs never
  changes. `e2e/layout.spec.ts` measures it at every size, from the first day to the last.

## 7.5: inflation the way people say it

- The "What is my money really worth?" panel now leads with "Inflation right now" (against 12 months
  ago), then the average per year since Year 1 and what the total buys because of it. The generator works
  out both rates (`inflation_now` and `inflation_average` in `class-home.json`).
- Year 1 has no 12 months to look back on, so it still says how far prices are up since Year 1.
- The table's row nearest today's rate is bold and tagged "≈ today"; a screen reader hears "closest to
  today's inflation". Over 5% no row is picked out, and a line under the table says why (from the last day of Year 8, Month 6
  to early in Year 9, Month 8).
- The table's heading says "stopped growing", which replaces "Looking ahead" and the line under the table.
