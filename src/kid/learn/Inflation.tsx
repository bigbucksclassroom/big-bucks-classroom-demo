// "What is my money really worth?" on Home: a panel under the total, saying what inflation is and
// what the total buys, in Year 1 money and in the years ahead. Whether it's on is remembered on this
// device only, like a graph's range. Never in the simpler view.

import { Fragment, useState } from 'react';
import { Explain } from '../../components/Glossary';
import { DataTable } from '../../components/DataTable';
import { Icon } from '../../components/Icon';
import type { ClassHome, LookAhead } from '../../demo/classData';
import { useRead } from '../class/useRead';
import { formatCents } from '../../lib/money';
import { useKid } from '../KidShell';
import { inflationRemembered, rememberInflation } from './inflationSwitch';
import { inYears, notGrowing, TEXT, yearOneLine } from './learnText';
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
          <h2 className="infl__head">{TEXT.soFar}</h2>
          <p className="infl__total">{yearOneLine(now.pricesUp, now.total, now.yearOne)}</p>
          <Ahead />
        </div>
      )}
    </>
  );
}

/** Only drawn, and its file only loaded, while the panel is open. */
function Ahead() {
  const { view } = useKid();
  const ahead = useRead<LookAhead>('look_ahead', view);
  if (!ahead) return null;
  return (
    <>
      <h2 className="infl__head">{TEXT.ahead}</h2>
      <DataTable
        name={TEXT.ahead}
        heads={[TEXT.aheadRate, ...ahead.years.map(inYears)]}
        rows={ahead.rows.map((r) => ({
          key: String(r.rate),
          cells: [
            <Fragment key="rate">
              {r.rate}%<span className="infl__stacked"> {TEXT.aheadStacked}</span>
            </Fragment>,
            ...r.buys.map((c) => formatCents(c)),
          ],
        }))}
      />
      <p>{notGrowing(ahead.total)}</p>
    </>
  );
}
