// The walkthrough on screen: everything but one part of the page is dimmed, with a speech bubble
// at the bottom of the screen. It stays there on every step, and so do its buttons: Next is never
// where Skip just was. The page underneath can be scrolled but not pressed (App.tsx makes it inert), so the
// keyboard stays in the bubble; a step marked `live` is the exception. The words and the steps are in tour.ts.

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { rememberInflation } from '../kid/learn/inflationSwitch';
import { DEMO_TEXT } from './demoText';
import { FeedbackLink } from './FeedbackLink';
import { afterTour, DONE, ENDING, resumeAt, STEPS, TOUR_TEXT, tourAt, tourFrom } from './tour';
import './TourGuide.css';

const GAP = 12;

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}
/** Sticky bars at the top that would cover the part being shown. */
function coveredAbove(anchor: Element): number {
  return Math.max(
    0,
    ...[...document.querySelectorAll('.kid__head, .kid__top')]
      .filter((e) => !e.contains(anchor) && getComputedStyle(e).position === 'sticky')
      .map((e) => e.getBoundingClientRect().height),
  );
}

/** The part being shown, cut to the screen; null while its screen loads. */
function measure(anchor: Element | null): Box | null {
  if (!anchor) return null;
  const r = anchor.getBoundingClientRect();
  const top = Math.max(r.top - 6, 4);
  const bottom = Math.min(r.bottom + 6, window.innerHeight - 4);
  const left = Math.max(r.left - 6, 4);
  const right = Math.min(r.right + 6, document.documentElement.clientWidth - 4);
  return bottom - top > 8 ? { top, left, width: right - left, height: bottom - top } : null;
}

export function TourGuide() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const id = tourFrom(search);
  const i = STEPS.findIndex((s) => s.id === id);
  const step = STEPS[i];
  const done = id === DONE;
  const bubble = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [hole, setHole] = useState<Box | null>(null);
  const anchorName = step?.anchor;

  // Follows the part being shown as its screen loads, moves or is scrolled.
  useLayoutEffect(() => {
    if (!id) return;
    let frame = 0;
    let last = '';
    let at: number | null = null;
    let wide = window.innerWidth;
    const look = () => {
      const anchor = anchorName ? document.querySelector(`[data-tour="${anchorName}"]`) : null;
      if (anchor) {
        // Where it is in the page. When that changes (or at first), bring it into view.
        // So does turning a phone sideways.
        if (window.innerWidth !== wide) {
          wide = window.innerWidth;
          at = null;
        }
        const y = Math.round(anchor.getBoundingClientRect().top + window.scrollY);
        if (y !== at) {
          at = y;
          window.scrollTo({ top: y - coveredAbove(anchor) - GAP, behavior: 'instant' });
          // A bar that sticks to the top is somewhere else once the page has moved.
          at = Math.round(anchor.getBoundingClientRect().top + window.scrollY);
        }
      }
      const next = measure(anchor);
      const key = JSON.stringify(next);
      if (key !== last) {
        last = key;
        setHole(next);
      }
      frame = requestAnimationFrame(look);
    };
    look();
    return () => cancelAnimationFrame(frame);
  }, [id, anchorName]);

  useEffect(() => {
    if (id) title.current?.focus({ preventScroll: true });
  }, [id]);

  const go = (to: string) => void navigate(to);
  const close = () => go(afterTour(pathname, search));
  // From anywhere: on the last step the focus can be on the page itself.
  useEffect(() => {
    if (!id) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  });
  if (!id) return null;

  const onKeyDown = (e: KeyboardEvent) => {
    // Where the part shown can be pressed, Tab goes on to it.
    if (e.key !== 'Tab' || step?.live) return;
    // Round and round inside the bubble.
    const all = [...bubble.current!.querySelectorAll<HTMLElement>('button, a')];
    const now = document.activeElement;
    const first = all[0];
    const end = all.at(-1)!;
    if (e.shiftKey ? now === first || now === title.current : now === end) {
      e.preventDefault();
      (e.shiftKey ? end : first).focus();
    }
  };

  return (
    <div className="tour" onKeyDown={onKeyDown}>
      {hole ? (
        <div className="tour__hole" style={{ ...hole }} />
      ) : (
        <div className="tour__dim" aria-hidden="true" />
      )}
      <div
        ref={bubble}
        className="tour__bubble"
        role="dialog"
        aria-modal={!step?.live}
        aria-labelledby="h-tour"
        aria-describedby={step ? 'p-tour' : undefined}
      >
        <div className="tour__words" key={id}>
          {step && (
            <div className="tour__top">
              <p className="tour__count">{TOUR_TEXT.count(step.n)}</p>
              <FeedbackLink className="tour__feedback">{DEMO_TEXT.feedbackShort}</FeedbackLink>
            </div>
          )}
          <h2 id="h-tour" className="tour__title" tabIndex={-1} ref={title}>
            {step ? step.title : ENDING.title}
          </h2>
          {step && (
            <>
              <p id="p-tour">{step.words}</p>
              {step.link && (
                <p>
                  {step.link.lead}{' '}
                  <Link className="tour__link" to={resumeAt(step.link.to, step.id)}>
                    {step.link.words}
                  </Link>
                </p>
              )}
              <p className="tour__tag">
                <span className="sr-only">{TOUR_TEXT.tag}: </span>
                {step.tag}
              </p>
            </>
          )}
          {done && (
            <div className="tour__tries">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  // As it was before anybody pressed anything.
                  rememberInflation(false);
                  go(ENDING.start.to);
                }}
              >
                {ENDING.start.words}
              </button>
              <FeedbackLink className="btn">{ENDING.feedback}</FeedbackLink>
              <button type="button" className="tour__skip" onClick={() => go(ENDING.jump.to)}>
                {ENDING.jump.words}
              </button>
            </div>
          )}
        </div>
        <div className="tour__go">
          <button type="button" className="tour__skip" onClick={close}>
            {done ? TOUR_TEXT.finish : TOUR_TEXT.skip}
          </button>
          {i === 0 ? (
            <Gap like="btn btn--soft btn--small">{TOUR_TEXT.back}</Gap>
          ) : (
            <button
              type="button"
              className={done ? 'tour__skip tour__skip--end' : 'btn btn--soft btn--small'}
              onClick={() => go(tourAt(STEPS.at(done ? -1 : i - 1)!.id))}
            >
              {TOUR_TEXT.back}
            </button>
          )}
          {done ? (
            <Gap like="btn btn--small">{TOUR_TEXT.next}</Gap>
          ) : (
            <button
              type="button"
              className="btn btn--small"
              onClick={() => go(tourAt(STEPS[i + 1]?.id ?? DONE))}
            >
              {TOUR_TEXT.next}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Keeps a button's place where there isn't one, so the others don't move into it. */
function Gap({ like, children }: { like: string; children: string }) {
  return (
    <span className={`${like} tour__gap`} aria-hidden="true">
      {children}
    </span>
  );
}
