// The DEMO banner: on every screen, with no way to close it. Tapping it opens the welcome screen.
// Beside it, a small feedback link on the teacher's screens, and the menu.

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { SmallLogo } from '../components/Logo';
import { DEMO_TEXT } from './demoText';
import { FeedbackLink } from './FeedbackLink';
import { tourAt, tourFrom } from './tour';
import './demo.css';

export function DemoBanner() {
  const { pathname, search } = useLocation();
  // The tour has its own, in the bubble: this one is under it.
  const feedback = !tourFrom(search) && FEEDBACK_AT.includes(pathname.replace(/(.)\/$/, '$1'));
  return (
    <div className="demo-bar">
      <Link
        to="/"
        className="demo-banner"
        aria-label={`${DEMO_TEXT.name}. ${DEMO_TEXT.banner}. ${DEMO_TEXT.bannerHint}`}
      >
        <SmallLogo />
        <span className="demo-banner__long">{DEMO_TEXT.banner}</span>
        <span className="demo-banner__short">
          {feedback ? DEMO_TEXT.bannerTiny : DEMO_TEXT.bannerShort}
        </span>
      </Link>
      {feedback && <FeedbackLink className="demo-feedback">{DEMO_TEXT.feedbackShort}</FeedbackLink>}
      <DemoMenu />
    </div>
  );
}

/** Where the bar has "Feedback": for teachers, never on a student's screen. */
const FEEDBACK_AT = ['/', '/teacher'];

function DemoMenu() {
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <nav className="demo-menu" aria-label="Demo" ref={box}>
      <button
        type="button"
        ref={button}
        className="demo-menu__btn"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="menu" /> {DEMO_TEXT.menu}
      </button>
      {open && (
        <ul className="demo-menu__list">
          <li>
            <Link to={tourAt('1')} onClick={close}>
              {DEMO_TEXT.replayTour}
            </Link>
          </li>
          <li>
            {/* Coming soon remembers the screen it was opened from. */}
            <Link to="/next" state={{ from: `${pathname}${search}` }} onClick={close}>
              {DEMO_TEXT.soon}
            </Link>
          </li>
          <li>
            <Link to="/" onClick={close}>
              {DEMO_TEXT.startAgain}
            </Link>
          </li>
        </ul>
      )}
    </nav>
  );
}
