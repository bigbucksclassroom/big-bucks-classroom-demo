// A student's own patience score, and what earned it. Nobody else's is here: the class's ranking is
// in the teacher view.

import type { Patience } from '../../demo/classData';
import { DEMO_TEXT } from '../../demo/demoText';
import { SELL_DAY } from '../../demo/plans';
import { useKidView } from '../kidView';
import { useRead } from './useRead';

export function PatienceCard() {
  const view = useKidView();
  const mine = useRead<Patience>('my_patience', view);
  const later =
    view.choice === 'hold' &&
    view.day >= SELL_DAY &&
    mine &&
    !mine.reasons.some((r) => r.key === 'drops');
  return (
    <section className="card board" aria-labelledby="h-patience" data-tour="patience">
      <h2 id="h-patience" className="card__title">
        {DEMO_TEXT.patienceTitle}
      </h2>
      {!mine || mine.points === 0 ? (
        <p className="muted">
          {mine && `${DEMO_TEXT.patienceNone} `}
          {later ? DEMO_TEXT.patienceLater : DEMO_TEXT.boardEmpty}
        </p>
      ) : (
        <>
          <p className="board__points">{mine.points} points</p>
          {later && <p>{DEMO_TEXT.patienceLater}</p>}
          <dl className="board__why">
            {mine.reasons.map((r) => (
              <div key={r.key}>
                <dt>{DEMO_TEXT.patienceFor[r.key]}</dt>
                <dd>{r.points}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <PointsHelp />
    </section>
  );
}

/** How points work. The teacher view has it too. */
export function PointsHelp() {
  return (
    <details className="board__how">
      <summary>{DEMO_TEXT.boardHow}</summary>
      <ul>
        {DEMO_TEXT.boardRules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p>{DEMO_TEXT.boardMoney}</p>
    </details>
  );
}
