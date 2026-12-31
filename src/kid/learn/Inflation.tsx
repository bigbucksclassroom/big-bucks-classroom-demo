// "What is my money really worth?" on Home: a panel under the total, saying what inflation is, how
// fast prices are rising now, and what the total buys, in Year 1 money and in the years ahead. Whether it's on is remembered on this
// device only, like a graph's range. Never in the simpler view.

import { useState } from 'react';
import { Explain } from '../../components/Glossary';
import { DataTable } from '../../components/DataTable';
import { Icon } from '../../components/Icon';
import type { ClassHome, LookAhead } from '../../demo/classData';
import { useRead } from '../class/useRead';
import { formatCents } from '../../lib/money';
import { useKid } from '../KidShell';
import { inflationRemembered, rememberInflation } from './inflationSwitch';
import {
  ifStopped,
  inYears,
  nearestRate,
  rightNow,
  sinceYearOne,
  TEXT,
  yearOneLine,
} from './learnText';
import './Learn.css';

export function YearOne() {
  const { view, summary, showInflationTip } = useKid();
  const [on, setOn] = useState(inflationRemembered);
  const now = useRead<ClassHome>('class_home', view);
  if (!summary.features.inflation) return null;
  const flip = () => {
    const next = !on;
    setOn(next);
    rememberInflation(next);
    if (next) showInflationTip();
  };
  // The tag says what a tap does. aria-pressed tells a screen reader the state, so the tag is
  // hidden from it and the button's name stays the question.
  return (
    <>
      <button
        type="button"
        data-tour="inflation-switch"
        className="infl__toggle"
        aria-pressed={on}
        onClick={flip}
      >
        <span>
          <Icon name="prices" size={1} /> {TEXT.reallyWorth}
        </span>{' '}
        <span className="infl__tag" aria-hidden="true">
          {on ? TEXT.hide : TEXT.show}
        </span>
      </button>
      {on && now && (
        <div className="infl__panel">
          <p>
            {TEXT.worthWhy} <Explain term="Inflation" />
          </p>
          {now.inflation ? (
            <>
              <p className="infl__total">
                {rightNow(now.inflation.now)} <span className="infl__how">{TEXT.rightNowHow}</span>
              </p>
              <p>{sinceYearOne(now.inflation.average, now.total, now.yearOne)}</p>
            </>
          ) : (
            <p className="infl__total">{yearOneLine(now.pricesUp, now.total, now.yearOne)}</p>
          )}
          <Ahead inflation={now.inflation?.now ?? null} />
        </div>
      )}
    </>
  );
}

/** Only drawn, and its file only loaded, while the panel is open. */
function Ahead({ inflation }: { inflation: number | null }) {
  const { view } = useKid();
  const ahead = useRead<LookAhead>('look_ahead', view);
  if (!ahead) return null;
  const near = nearestRate(
    inflation,
    ahead.rows.map((r) => r.rate),
  );
  return (
    <>
      <h2 className="infl__head">{ifStopped(ahead.total)}</h2>
      <DataTable
        name={ifStopped(ahead.total)}
        heads={[TEXT.aheadRate, ...ahead.years.map(inYears)]}
        rows={ahead.rows.map((r) => ({
          key: String(r.rate),
          mark: r.rate === near,
          cells: [
            <span key="rate">
              {r.rate}%<span className="infl__stacked"> {TEXT.aheadStacked}</span>
              {r.rate === near && (
                <>
                  {' '}
                  <span className="sr-only">{TEXT.todayHeard}</span>{' '}
                  <span className="infl__today" aria-hidden="true">
                    {TEXT.today}
                  </span>
                </>
              )}
            </span>,
            ...r.buys.map((c) => formatCents(c)),
          ],
        }))}
      />
      {near === 'above' && <p>{TEXT.aheadAbove}</p>}
    </>
  );
}
