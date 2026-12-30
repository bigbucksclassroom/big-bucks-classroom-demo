// The teacher guide: docs/teacher-guide.md as a page, made to be printed like the unit plan.

import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DataTable } from '../components/DataTable';
import { Sponsor } from '../components/Sponsor';
import { DEMO_TEXT } from '../demo/demoText';
import { ResumeTour } from '../demo/ResumeTour';
import { GUIDE, type Block } from './guideText';
import { useStartAtTop } from './useStartAtTop';
import './UnitPlan.css';
import './TeacherGuide.css';

/** "**Reveal:** show…" with its bold part bold. */
const rich = (text: string) =>
  text.split('**').map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t));

function Part({ b, under }: { b: Block; under: string }) {
  switch (b.kind) {
    case 'h1':
      return <h1>{b.text}</h1>;
    case 'h2':
      return <h2>{b.text}</h2>;
    case 'h3':
      return <h3>{b.text}</h3>;
    case 'p':
      return <p>{rich(b.text)}</p>;
    case 'formula':
      return <p className="guide__formula">{b.text}</p>;
    case 'table':
      return (
        <DataTable
          wordy
          name={under}
          heads={b.heads}
          rows={b.rows.map((cells) => ({ key: cells[0], cells }))}
        />
      );
    default: {
      const List = b.kind;
      return (
        <List>
          {b.items.map((t) => (
            <li key={t}>{rich(t)}</li>
          ))}
        </List>
      );
    }
  }
}

export default function TeacherGuide() {
  const { search } = useLocation();
  useStartAtTop();
  // What each table is called: the heading it's under.
  const heading = (i: number) =>
    GUIDE.slice(0, i).reduce(
      (h, b) => (b.kind === 'h1' || b.kind === 'h2' || b.kind === 'h3' ? b.text : h),
      '',
    );
  return (
    <>
      <ResumeTour />
      <main className="unit guide">
        <div className="unit__bar">
          <Link to={`/teacher${search}`} className="btn btn--soft">
            {DEMO_TEXT.unitBack}
          </Link>
          <button type="button" className="btn" onClick={() => window.print()}>
            {DEMO_TEXT.unitPrint}
          </button>
        </div>
        <article className="guide__text" data-tour="teacher-guide">
          {GUIDE.map((b, i) => (
            <Fragment key={i}>
              <Part b={b} under={heading(i)} />
            </Fragment>
          ))}
        </article>
        <Sponsor />
      </main>
    </>
  );
}
