// "What is my money really worth?" on Home: a panel under the total, saying what inflation is and
// what the total buys in Year 1 money. Whether it's on is remembered on this device only, like a graph's range. Never in the
// simpler view.

import { useState } from 'react';
import { Explain } from '../../components/Glossary';
import { Icon } from '../../components/Icon';
import type { ClassHome } from '../../demo/classData';
import { useRead } from '../class/useRead';
import { useKid } from '../KidShell';
import { inflationRemembered, rememberInflation } from './inflationSwitch';
import { TEXT, yearOneLine } from './learnText';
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
        </div>
      )}
    </>
  );
}
