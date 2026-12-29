// Where a sponsor's logo will go. There's no sponsor yet, so it's an empty dashed box. On the
// welcome screen and the teacher's screens only, never on a student's.

import { DEMO_TEXT } from '../demo/demoText';
import './Sponsor.css';

export function Sponsor() {
  return (
    <footer className="sponsor">
      <span>{DEMO_TEXT.sponsorBy}</span>
      <span className="sponsor__box">{DEMO_TEXT.sponsorLogo}</span>
    </footer>
  );
}
