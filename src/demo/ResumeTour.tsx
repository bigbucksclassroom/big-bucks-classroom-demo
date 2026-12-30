// The bar over the teacher guide and the unit plan when they were opened from the tour: which step
// it's on, and the way back to it. Opened any other way, they don't have it.

import { Link, useLocation } from 'react-router-dom';
import { RESUME, resumeFrom, tourAt } from './tour';
import './ResumeTour.css';

export function ResumeTour() {
  const step = resumeFrom(useLocation().search);
  if (!step) return null;
  return (
    <aside className="resume" aria-label={RESUME.label}>
      <p>{RESUME.words(step.n)}</p>
      <Link to={tourAt(step.id)} className="btn btn--gold btn--small">
        {RESUME.button}
      </Link>
    </aside>
  );
}
