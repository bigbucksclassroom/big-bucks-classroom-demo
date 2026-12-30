import { useLayoutEffect, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { tourFrom } from '../demo/tour';

/** A long page opened from a link starts at its top, not as far down as the page before it was.
 *  Back and refresh keep their place, and the tour does its own scrolling. */
export function useStartAtTop() {
  const type = useNavigationType();
  const { search } = useLocation();
  // Only as it opens: closing the tour on it stays put.
  const [start] = useState(type !== 'POP' && !tourFrom(search));
  useLayoutEffect(() => {
    if (start) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [start]);
}
