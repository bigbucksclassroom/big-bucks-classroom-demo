// The teacher view: the whole made-up class on one clock, the lesson moments with questions to
// talk over, and the switches. The day and the switches live in the address, along with the plan
// of whoever came from a student screen, so the way back keeps their place.

import { useEffect, useLayoutEffect, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BadgeIcon, Icon } from '../components/Icon';
import { Place } from '../components/Place';
import {
  classBadges,
  classRows,
  patienceRanking,
  spotlight,
  type ClassRow,
} from '../demo/classData';
import { openClass, type ClassView } from '../demo/demoData';
import { Sponsor } from '../components/Sponsor';
import { DEMO_TEXT } from '../demo/demoText';
import {
  clockStop,
  dayFromAddress,
  kidPath,
  placeFrom,
  SELL_DAY,
  settingsFrom,
  START_DAY,
  withSettings,
} from '../demo/plans';
import { dayOfMoment, nameOn } from '../demo/lessonMap';
import type { Moment } from '../demo/moments';
import { snapshotDay } from '../demo/rebuild';
import { classTips, INFLATION_TIP } from '../demo/tips';
import { ClockBar, type Step } from '../kid/ClockBar';
import { MixBar } from '../kid/class/MixBar';
import { PointsHelp } from '../kid/class/PatienceCard';
import '../kid/home/Home.css';
import '../kid/tips/Tips.css';
import { formatCents } from '../lib/money';
import { ClassGraph } from './ClassGraph';
import { QUESTIONS } from './questions';
import './Teacher.css';

const QUESTIONS_AT = {
  /** By its day: the address shows in the browser's corner, and a moment's id can say too much. */
  id: (m: Moment) => `questions-${m.day}`,
  /** Brings them into view below the clock, which can stick to the top, and moves the focus there. */
  open: (e: MouseEvent<HTMLAnchorElement>) => {
    const at = document.getElementById(e.currentTarget.hash.slice(1));
    const head = document.querySelector('.kid__head');
    if (!at || !head) return;
    e.preventDefault();
    const stuck = [head, ...head.children]
      .filter((x) => getComputedStyle(x).position === 'sticky')
      .map((x) => x.getBoundingClientRect().height);
    const top = at.getBoundingClientRect().top + window.scrollY - Math.max(0, ...stuck) - 12;
    window.scrollTo({ top });
    at.focus({ preventScroll: true });
  },
};

/** For a projector: everything is in rem, so a bigger root makes it all bigger (Teacher.css). */
const isPresenting = (search: string) => new URLSearchParams(search).get('present') === 'on';

export default function Teacher() {
  const { search } = useLocation();
  const big = isPresenting(search);
  useLayoutEffect(() => {
    if (!big) return;
    const root = document.documentElement;
    root.classList.add('presenting');
    return () => root.classList.remove('presenting');
  }, [big]);
  const navigate = useNavigate();
  const asked = dayFromAddress(search) ?? START_DAY;
  const [shown, setShown] = useState<ClassView | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let live = true;
    openClass(asked).then(
      (v) => {
        if (!live) return;
        setShown(v);
        setFailed(false);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [asked, tries]);
  const retry = () => setTries((t) => t + 1);

  const change = (key: string, value: string | null) => {
    const q = new URLSearchParams(window.location.search);
    if (value === null) q.delete(key);
    else q.set(key, value);
    void navigate(`/teacher?${q}`, { replace: true });
  };
  // A step on from the address's day, not the one on show: a quick second press counts too.
  const go = (step: Step) => {
    if (!shown) return;
    const latest = dayFromAddress(window.location.search) ?? START_DAY;
    const from = failed ? shown.day : snapshotDay(shown.days, latest);
    if (failed) {
      setFailed(false);
      retry();
    }
    change('day', String(step(from)));
  };

  if (!shown)
    return failed ? (
      <main className="splash splash--msg">
        <p>{DEMO_TEXT.loadFailed}</p>
        <button type="button" onClick={retry}>
          {DEMO_TEXT.tryAgain}
        </button>
      </main>
    ) : (
      <main className="splash" aria-busy="true" aria-label={DEMO_TEXT.loading} />
    );

  const { day, moments, list, summary, graph } = shown;
  const rows = classRows(list, summary, day, moments);
  const settings = settingsFrom(search);
  const ranking = patienceRanking(list, summary, day);
  const presenting = isPresenting(search);
  // The student's own clock still can't pass the drop without a choice.
  const place = placeFrom(search);
  const choice = day < SELL_DAY ? null : (place?.choice ?? null);
  const back = place
    ? kidPath({ ...place, choice, day: clockStop(START_DAY, day, choice) })
    : withSettings('/plans', settings);

  return (
    <div className="kid teacher">
      <div className="kid__head">
        <ClockBar
          shown={shown}
          failed={failed}
          retry={retry}
          go={go}
          teacher
          questions={QUESTIONS_AT}
        />
        <header className="kid__top">
          <h1 className="kid__hi">{DEMO_TEXT.teacherView}</h1>
          <button
            type="button"
            className="teacher__present"
            onClick={() => change('present', presenting ? null : 'on')}
          >
            <Icon name="projector" />
            {presenting ? DEMO_TEXT.stopPresenting : DEMO_TEXT.present}
          </button>
          <Link to={`/teacher/plan${search}`} className="kid__switch">
            {DEMO_TEXT.unitPlan}
          </Link>
          <Link to={`/teacher/guide${search}`} className="kid__switch">
            {DEMO_TEXT.guide}
          </Link>
          <Link to={back} className="kid__switch">
            {DEMO_TEXT.teacherBack}
          </Link>
        </header>
      </div>
      <main className="teacher__main">
        <p className="teacher__sample">{DEMO_TEXT.teacherSample}</p>
        <ClassGraph
          graph={graph}
          day={day}
          nicknames={Object.fromEntries(list.students.map((s) => [s.id, s.nickname]))}
        />
        <section className="card" aria-labelledby="h-glance" data-tour="teacher-class">
          <h2 id="h-glance" className="card__title">
            {DEMO_TEXT.glance}
          </h2>
          <p className="teacher__spot">{spotlight(summary, rows, day, moments)}</p>
          <ul className="roster">
            {rows.map((r) => (
              <RosterRow key={r.id} r={r} />
            ))}
          </ul>
          <h3 className="key__title">{DEMO_TEXT.badgeKey}</h3>
          <ul className="key">
            {classBadges(summary).map((b) => (
              <li key={b.key}>
                <BadgeIcon badge={b.key} />
                <span>
                  <strong>{b.name}:</strong> {b.about}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="card board" aria-labelledby="h-board" data-tour="patience-board">
          <h2 id="h-board" className="card__title">
            {DEMO_TEXT.boardTitle}
          </h2>
          <p className="muted">{DEMO_TEXT.boardNote}</p>
          {!ranking?.some((r) => r.points > 0) ? (
            <p className="muted">{DEMO_TEXT.boardNone}</p>
          ) : (
            <ol className="board__list">
              {ranking.map((r) => (
                // The list's own numbers would be wrong after a tie.
                <li key={r.id} className="board__row" value={r.place}>
                  <span className="board__place">
                    <Place place={r.place} among={ranking.map((x) => x.place)} />
                  </span>
                  <span className="board__name">
                    {r.name} <span className="roster__nick">{r.nickname}</span>
                  </span>
                  <strong>{r.points}</strong>
                </li>
              ))}
            </ol>
          )}
          <PointsHelp />
        </section>
        <section className="card" aria-labelledby="h-moments" data-tour="teacher-moments">
          <h2 id="h-moments" className="card__title">
            {DEMO_TEXT.moments}
          </h2>
          <p className="muted">{DEMO_TEXT.momentsNote}</p>
          <ol className="lessons">
            {moments.map((m) => (
              <li
                key={m.id}
                id={QUESTIONS_AT.id(m)}
                tabIndex={-1}
                className={m.day === day ? 'lesson lesson--now' : 'lesson'}
                aria-current={m.day === day ? 'step' : undefined}
              >
                <div className="lesson__top">
                  <h3 className="lesson__name">{nameOn(m, day)}</h3>
                  <button
                    type="button"
                    className="btn btn--soft btn--small"
                    aria-label={`${dayOfMoment(m, day)}: ${DEMO_TEXT.goToMoment}`}
                    onClick={() => go(() => m.day)}
                  >
                    {dayOfMoment(m, day)}
                  </button>
                </div>
                {m.day <= day && (
                  <ul className="lesson__asks">
                    {QUESTIONS[m.id].map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </section>
        <section className="card" aria-labelledby="h-tips">
          <h2 id="h-tips" className="card__title">
            {DEMO_TEXT.tipsSeen}
          </h2>
          {settings.noTips && <p className="muted">{DEMO_TEXT.tipsOff}</p>}
          <ul className="tips">
            {[...classTips(day).reverse(), INFLATION_TIP].map((t) => (
              <li key={t.id} className="tips__one">
                <p className="muted">
                  {t.moment}
                  {'needs' in t && t.needs === 'gic' && `. ${DEMO_TEXT.tipsGic}`}
                </p>
                <p>{t.tip}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="card" aria-labelledby="h-switches">
          <h2 id="h-switches" className="card__title">
            {DEMO_TEXT.switches}
          </h2>
          <Switch
            on={!settings.noTips}
            flip={() => change('tips', settings.noTips ? null : 'off')}
            name={DEMO_TEXT.tipsSwitch}
            note={DEMO_TEXT.tipsNote}
          />
          <p className="muted">{DEMO_TEXT.moneyNote}</p>
        </section>
        <Sponsor />
      </main>
    </div>
  );
}

function Switch({
  on,
  flip,
  name,
  note,
}: {
  on: boolean;
  flip: () => void;
  name: string;
  note: string;
}) {
  return (
    <div className="switch">
      <button type="button" role="switch" aria-checked={on} className="switch__btn" onClick={flip}>
        <span className="switch__track" aria-hidden="true" />
        <span>{name}</span>
        <span className="switch__state" aria-hidden="true">
          {on ? 'On' : 'Off'}
        </span>
      </button>
      <p className="muted">{note}</p>
    </div>
  );
}

function RosterRow({ r }: { r: ClassRow }) {
  return (
    <li className="roster__row">
      <p className="roster__name">
        {r.name} <span className="roster__nick">{r.nickname}</span>
      </p>
      <p className="roster__total">{formatCents(r.total)}</p>
      <div className="roster__mix">
        <MixBar mix={r.mix} />
      </div>
      <div className="roster__more">
        {r.badges.length > 0 && (
          <span className="roster__badges">
            {r.badges.map((b) => (
              <span key={b.key} role="img" aria-label={`Badge: ${b.name}`} title={b.name}>
                <BadgeIcon badge={b.key} />
              </span>
            ))}
          </span>
        )}
        {r.sold.map((s) => (
          <span key={s} className="roster__sold">
            {s}
          </span>
        ))}
      </div>
    </li>
  );
}
