// The reveal, at End of Year 10: what the years were shaped like, both paths' totals, the top 5 by
// money and by patience, and the same class if the drop had come in Year 10 instead. Its files (the
// only one with real years in it, the results, and the class's points) load here and nowhere else.

import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { DataTable } from '../../components/DataTable';
import { Place } from '../../components/Place';
import { BeforeYouGo } from '../../demo/BeforeYouGo';
import { LAST, type Paths, type topPatience } from '../../demo/classData';
import {
  demoRead,
  demoResults,
  demoReveal,
  demoTopPatience,
  type ClassResult,
  type Results,
  type Reveal as RevealFile,
} from '../../demo/demoData';
import { DEMO_TEXT } from '../../demo/demoText';
import { dayFromAddress, PLANS } from '../../demo/plans';
import { formatCents } from '../../lib/money';
import { placesOf } from '../../lib/places';
import { useKidView } from '../kidView';
import { TipList } from '../tips/TipsScreen';
import '../home/Home.css';
import './Reveal.css';

interface Loaded {
  reveal: RevealFile;
  results: Results;
  paths: Paths;
  patience: ReturnType<typeof topPatience>;
}

export default function Reveal() {
  const view = useKidView();
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const { search } = useLocation();
  const ready = view.day === LAST;
  useEffect(() => {
    if (!ready) return;
    let live = true;
    Promise.all([
      demoReveal(),
      demoResults(),
      demoRead<Paths>('both_paths', view.who),
      demoTopPatience(),
    ]).then(
      ([reveal, results, paths, patience]) => {
        if (!live) return;
        if (paths.data) setData({ reveal, results, paths: paths.data, patience });
        else setFailed(true);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [ready, view, tries]);

  // Not before the end: the years stay a secret. (The clock may still be on its way there.)
  const asked = dayFromAddress(search) ?? 0;
  if (!ready && asked < LAST) return <Navigate to={view.to('')} replace />;
  if (!data)
    return failed ? (
      <section className="card">
        <p>{DEMO_TEXT.loadFailed}</p>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setFailed(false);
            setTries((t) => t + 1);
          }}
        >
          {DEMO_TEXT.tryAgain}
        </button>
      </section>
    ) : (
      <div aria-busy="true" aria-label={DEMO_TEXT.loading} />
    );

  const { reveal, results, paths, patience } = data;
  const byMoney = placesOf(results.top.map((r) => r.total));
  const sold = view.choice === 'sell';
  const me = sold ? view.plan.sell : view.plan.hold;
  return (
    <div className="reveal" data-tour="reveal">
      <section className="hero" aria-labelledby="h-reveal">
        <h1 id="h-reveal" className="hero__label">
          {DEMO_TEXT.revealTitle}
        </h1>
        <p className="reveal__shape">{DEMO_TEXT.revealShape}</p>
        <p className="reveal__story">{reveal.story}</p>
        <p className="reveal__small">{DEMO_TEXT.revealPrices}</p>
      </section>

      <section className="card" aria-labelledby="h-result">
        <h2 id="h-result" className="card__title">
          {DEMO_TEXT.resultTitle}
        </h2>
        <dl className="pairs">
          <div>
            <dt>{sold ? 'You sold in the drop' : 'You held through the drop'}</dt>
            <dd>{formatCents(sold ? paths.sell : paths.hold)}</dd>
          </div>
          <div>
            <dt>{sold ? 'If you had held' : 'If you had sold'}</dt>
            <dd>{formatCents(sold ? paths.hold : paths.sell)}</dd>
          </div>
        </dl>
        <p className="muted">{DEMO_TEXT.pathsNote}</p>
      </section>

      <section className="card" aria-labelledby="h-compare" data-tour="strategies">
        <h2 id="h-compare" className="card__title">
          {DEMO_TEXT.compareTitle}
        </h2>
        <p>{DEMO_TEXT.compareNote}</p>
        <DataTable
          name={DEMO_TEXT.compareTitle}
          heads={[DEMO_TEXT.comparePlan, DEMO_TEXT.compareHeld, DEMO_TEXT.compareSold]}
          rows={results.strategies.map((s) => ({
            key: s.plan,
            cells: [
              PLANS.find((p) => p.id === s.plan)!.name,
              formatCents(s.held),
              formatCents(s.sold),
            ],
          }))}
        />
        <p>{DEMO_TEXT.compareWhy}</p>
      </section>

      <div className="reveal__tops">
        <section className="card" aria-labelledby="h-top">
          <h2 id="h-top" className="card__title">
            {DEMO_TEXT.topTitle}
          </h2>
          <ol className="top5">
            {results.top.map((r, i) => (
              <li key={r.id} value={byMoney[i]}>
                <span className="top5__place">
                  <Place place={byMoney[i]} among={byMoney} />
                </span>
                <span className="top5__name">
                  {r.nickname}
                  {r.id === me && ' (you)'}
                </span>
                <strong>{formatCents(r.total)}</strong>
                <span className="top5__more">{formatCents(r.funds)} of it in funds</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card" aria-labelledby="h-top-patience">
          <h2 id="h-top-patience" className="card__title">
            {DEMO_TEXT.topPatienceTitle}
          </h2>
          <ol className="top5">
            {patience.map((r) => (
              // The list's own numbers would be wrong after a tie.
              <li key={r.id} value={r.place}>
                <span className="top5__place">
                  <Place place={r.place} among={patience.map((p) => p.place)} />
                </span>
                <span className="top5__name">
                  {r.nickname}
                  {r.id === me && ' (you)'}
                </span>
                <strong>{r.points} points</strong>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section className="card" aria-labelledby="h-replay">
        <h2 id="h-replay" className="card__title">
          {DEMO_TEXT.replayTitle}
        </h2>
        <p>{DEMO_TEXT.replayIntro}</p>
        <ul className="replay">
          {[...results.top, results.slow].map((r) => (
            <ReplayRow key={r.id} r={r} me={r.id === me} />
          ))}
        </ul>
        <p>{DEMO_TEXT.replayStays}</p>
        <p className="reveal__lesson">
          {DEMO_TEXT.replayDrop} {DEMO_TEXT.replayLesson}
        </p>
      </section>

      <section className="card reveal__real" aria-labelledby="h-real">
        <h2 id="h-real" className="card__title">
          {DEMO_TEXT.tipTitle}
        </h2>
        <TipList tips={reveal.tips} />
      </section>

      <section className="card reveal__luck" aria-labelledby="h-luck">
        <h2 id="h-luck" className="card__title">
          {DEMO_TEXT.luckTitle}
        </h2>
        <p className="reveal__ask">{DEMO_TEXT.luckAsk}</p>
      </section>

      <BeforeYouGo />
    </div>
  );
}

function ReplayRow({ r, me }: { r: ClassResult; me: boolean }) {
  return (
    <li>
      <span className="replay__name">
        {r.nickname}
        {me && ' (you)'}
      </span>
      <dl>
        {(
          [
            ['Just before the drop', r.replay.before],
            ['At the end', r.replay.total],
            ['With the Year 6 drop', r.total],
          ] as const
        ).map(([what, cents]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{formatCents(cents)}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}
