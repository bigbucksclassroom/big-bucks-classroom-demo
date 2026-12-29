// "Check the math": the first interest, worked out line by line with the student's own balances, so
// they can check it by hand. Every figure is the engine's; nothing is worked out here.

import type { FirstInterest } from '../../demo/classData';
import { DEMO_TEXT } from '../../demo/demoText';
import { formatRate } from '../../lib/format';
import { formatCents } from '../../lib/money';
import { useRead } from '../class/useRead';
import { useKidView } from '../kidView';

export function CheckMath() {
  const math = useRead<FirstInterest>('check_math', useKidView());
  if (!math) return null;
  const { rate, days_in_year, days, parts, total, paid_cents } = math;
  return (
    <section className="card math" aria-labelledby="h-math" data-tour="check-math">
      <h2 id="h-math" className="card__title">
        {DEMO_TEXT.mathTitle}
      </h2>
      <p>{DEMO_TEXT.mathIntro}</p>
      <p className="math__rule">{DEMO_TEXT.mathRule}</p>
      <ul className="math__parts">
        {parts.map((p) => (
          <li key={p.balance_cents}>
            <strong>
              {formatCents(p.balance_cents)} for {p.days === 1 ? '1 day' : `${p.days} days`}:
            </strong>{' '}
            {formatCents(p.balance_cents)} × {formatRate(rate)} ÷ {days_in_year} ={' '}
            {p.days === 1 ? `${p.adds}¢` : `${p.one_day}¢ a day, about ${p.adds}¢ in all`}
          </li>
        ))}
      </ul>
      <p className="math__total">{DEMO_TEXT.mathTotal(days, total, paid_cents)}</p>
      <p className="muted">{DEMO_TEXT.mathWhy}</p>
    </section>
  );
}
