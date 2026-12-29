// "Before you go": at the end of the reveal, a card that asks for feedback. Once in each browser:
// that it was seen is remembered on this device only, and nothing is sent anywhere.

import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DEMO_TEXT } from './demoText';
import { FeedbackLink } from './FeedbackLink';
import { tourFrom } from './tour';

const KEY = 'bbc:before-you-go';

function seenBefore(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}
function rememberSeen(): void {
  try {
    localStorage.setItem(KEY, 'seen');
  } catch {
    // Nothing to remember it with: it asks again next time.
  }
}

export function BeforeYouGo() {
  const touring = tourFrom(useLocation().search) !== null;
  const [open, setOpen] = useState(() => !seenBefore());
  const card = useRef<HTMLElement>(null);
  const shown = open && !touring;
  // It counts as seen once it has been on screen, not when the reveal opens above it.
  useEffect(() => {
    if (!shown) return;
    const watch = new IntersectionObserver(([e]) => e.isIntersecting && rememberSeen(), {
      threshold: 0.5,
    });
    watch.observe(card.current!);
    return () => watch.disconnect();
  }, [shown]);
  if (!shown) return null;
  const close = () => {
    rememberSeen();
    // The keyboard goes on from the page, not from nowhere.
    card.current?.closest<HTMLElement>('main')?.focus({ preventScroll: true });
    setOpen(false);
  };
  return (
    <section className="card before-go" aria-labelledby="h-before-go" ref={card}>
      <h2 id="h-before-go" className="card__title">
        {DEMO_TEXT.beforeYouGo}
      </h2>
      <p>{DEMO_TEXT.beforeYouGoAsk}</p>
      <div className="before-go__go" onClick={close}>
        <FeedbackLink className="go" />
        <button type="button" className="go go--soft">
          {DEMO_TEXT.maybeLater}
        </button>
      </div>
    </section>
  );
}
