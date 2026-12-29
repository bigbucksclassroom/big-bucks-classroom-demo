// The class on one graph, over the student table: four figures, the band from the lowest student to
// the highest with each plan's middle student, and (at the end) a dot for where everyone finished.
// It draws up to the class clock's day and no further. Pointing, tapping or the arrow keys say who
// a line or a dot is. Its sizes are in sixteenths of a rem, so it grows with the text and Present.

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { LAST } from '../demo/classData';
import { DEMO_TEXT } from '../demo/demoText';
import { PLANS, type PlanId } from '../demo/plans';
import { dateOf } from '../demo/rebuild';
import { FIRST_DATE, formatMonth } from '../lib/classTime';
import { PLAN_LINE, PLAN_TEXT } from '../lib/colours';
import { formatCents } from '../lib/money';
import {
  LINES,
  rowsFor,
  spread,
  ticks,
  tilesAt,
  whoAt,
  type GraphFile,
  type Line,
} from './graphData';
import './ClassGraph.css';

const TEXT = DEMO_TEXT.graph;
/** Highest line first, as in the key. */
const ORDER: PlanId[] = ['funds', 'balanced', 'saver'];
const planName = (id: PlanId) => PLANS.find((p) => p.id === id)!.name;
const monthOf = (day: number) => formatMonth(dateOf(FIRST_DATE, day));
/** "$1,500": the marks on an axis are whole dollars. */
const dollars = (cents: number) => formatCents(cents).replace(/\.00$/, '');

/** An element's width in sixteenths of a rem, kept up to date. */
function useUnits() {
  const ref = useRef<HTMLDivElement>(null);
  const [units, setUnits] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current!;
    const look = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      setUnits((el.clientWidth / rem) * 16);
    };
    look();
    const watch = new ResizeObserver(look);
    watch.observe(el);
    // The text can change size while the card keeps its width.
    const probe = el.querySelector('.cg__rem');
    if (probe) watch.observe(probe);
    return () => watch.disconnect();
  }, []);
  return [ref, units] as const;
}

export function ClassGraph({
  graph,
  day,
  nicknames,
}: {
  graph: GraphFile;
  day: number;
  nicknames: Record<string, string>;
}) {
  const t = tilesAt(graph, day);
  const tiles = [
    [TEXT.students, String(t.count)],
    ...(t.held === null ? [] : [[TEXT.held, `${t.held} of ${t.count}`]]),
    [TEXT.middle, formatCents(t.middle)],
    [TEXT.range, `${formatCents(t.low)} – ${formatCents(t.high)}`],
  ];
  return (
    <section className="card cg" aria-labelledby="h-graph" data-tour="class-graph">
      <h2 id="h-graph" className="card__title">
        {TEXT.title}
      </h2>
      <dl className="cg__tiles">
        {tiles.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Lines graph={graph} day={day} nicknames={nicknames} />
      {day === LAST && <Finish graph={graph} nicknames={nicknames} />}
    </section>
  );
}

interface Tip {
  x: number;
  y: number;
  title: string;
  more: string;
}
/** The dark box beside what's pointed at. It stays inside the drawing. */
function TipBox({ tip, width }: { tip: Tip; width: number }) {
  const side = tip.x > width / 2 ? 'cg__tip cg__tip--left' : 'cg__tip';
  return (
    <div className={side} style={{ left: `${tip.x / 16}rem`, top: `${tip.y / 16}rem` }}>
      <strong>{tip.title}</strong>
      <span>{tip.more}</span>
    </div>
  );
}

const choiceWords = { held: TEXT.didHold, sold: TEXT.didSell };

function Lines({
  graph,
  day,
  nicknames,
}: {
  graph: GraphFile;
  day: number;
  nicknames: Record<string, string>;
}) {
  const [box, w] = useUnits();
  const [at, setAt] = useState<{ line: Line; i: number } | null>(null);
  const end = graph.days.indexOf(day);
  const shown = at && at.i <= end ? at : null;

  const narrow = w < 640;
  const height = narrow ? 300 : 350;
  const plot = {
    left: 58,
    right: w - (narrow ? 10 : 118),
    top: narrow ? 30 : 48,
    bottom: height - 30,
  };
  const upTo = <T,>(all: T[]) => all.slice(0, end + 1);
  const marks = ticks(Math.min(...upTo(graph.low)), Math.max(...upTo(graph.high)), 5);
  const [least, most] = [marks[0], marks[marks.length - 1]];
  const x = (d: number) => plot.left + ((d - 1) / (LAST - 1)) * (plot.right - plot.left);
  const y = (cents: number) =>
    plot.bottom - ((cents - least) / (most - least)) * (plot.bottom - plot.top);
  const points = (values: number[]) =>
    upTo(values).map((v, i) => `${x(graph.days[i]).toFixed(1)},${y(v).toFixed(1)}`);
  const lineOf = (l: Line) =>
    l === 'high' ? graph.high : l === 'low' ? graph.low : graph.plans[l].middle;

  const markers = [
    { key: 'A', day: graph.markers.drop, name: TEXT.drop },
    { key: 'B', day: graph.markers.rates_rise, name: TEXT.ratesRise },
  ].filter((m) => m.day <= day);
  const labels = spread(
    ORDER.map((id) => y(graph.plans[id].middle[end])),
    36,
    plot.bottom - 8,
  );

  const look = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * w;
    const py = ((e.clientY - r.top) / r.width) * w;
    let i = 0;
    for (let n = 1; n <= end; n++)
      if (Math.abs(x(graph.days[n]) - px) < Math.abs(x(graph.days[i]) - px)) i = n;
    const off = (l: Line) => Math.abs(y(lineOf(l)[i]) - py);
    setAt({ i, line: LINES.reduce((a, b) => (off(b) < off(a) ? b : a)) });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const now = shown ?? { line: 'funds' as Line, i: end };
    const inOrder = [...LINES].sort((a, b) => lineOf(b)[now.i] - lineOf(a)[now.i]);
    const line = (by: number) =>
      inOrder[Math.min(Math.max(inOrder.indexOf(now.line) + by, 0), inOrder.length - 1)];
    // About a month at a time.
    const go: Record<string, { line: Line; i: number }> = {
      ArrowLeft: { ...now, i: Math.max(now.i - 4, 0) },
      ArrowRight: { ...now, i: Math.min(now.i + 4, end) },
      Home: { ...now, i: 0 },
      End: { ...now, i: end },
      ArrowUp: { ...now, line: line(-1) },
      ArrowDown: { ...now, line: line(1) },
    };
    if (!go[e.key]) return;
    e.preventDefault();
    setAt(go[e.key]);
  };

  const pointed = shown && whoAt(graph, shown.line, shown.i);
  const tip: Tip | null = shown &&
    pointed && {
      x: x(pointed.day),
      y: y(pointed.total),
      title: `${nicknames[pointed.id]} · ${planName(pointed.plan)}`,
      more: [
        shown.line === 'high' ? TEXT.highest : shown.line === 'low' ? TEXT.lowest : null,
        pointed.day === LAST ? 'End of Year 10' : monthOf(pointed.day),
        pointed.choice && choiceWords[pointed.choice],
        formatCents(pointed.total),
      ]
        .filter(Boolean)
        .join(' · '),
    };
  const now = whoAt(graph, 'funds', end);

  return (
    <div className="cg__part">
      <div className="cg__head">
        <h3>{TEXT.over}</h3>
        <span>{TEXT.started}</span>
      </div>
      <ul className="cg__key">
        {ORDER.map((id) => (
          <li key={id}>
            <span className="cg__swatch" style={{ background: PLAN_LINE[id] }} aria-hidden="true" />
            <span>
              {planName(id)} ({TEXT.middleStudent})
              {narrow && (
                <>
                  : <strong>{formatCents(graph.plans[id].middle[end])}</strong>
                </>
              )}
            </span>
          </li>
        ))}
        <li>
          <span className="cg__swatch cg__swatch--band" aria-hidden="true" />
          <span>{TEXT.band}</span>
        </li>
      </ul>
      <div
        ref={box}
        className="cg__box"
        role="slider"
        tabIndex={0}
        aria-label={TEXT.slider}
        aria-valuemin={1}
        aria-valuemax={day}
        aria-valuenow={pointed?.day ?? day}
        aria-valuetext={
          tip
            ? `${tip.title}, ${tip.more}`
            : `${nicknames[now.id]} · ${planName('funds')}, ${formatCents(now.total)}`
        }
        onPointerMove={look}
        onPointerDown={look}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={onKeyDown}
      >
        <span className="cg__rem" aria-hidden="true" />
        {w > 0 && (
          <svg viewBox={`0 0 ${w} ${height}`} aria-hidden="true" focusable="false">
            {marks.map((m) => (
              <g key={m}>
                <line className="cg__grid" x1={plot.left} x2={plot.right} y1={y(m)} y2={y(m)} />
                <text className="cg__mark" x={plot.left - 8} y={y(m) + 4} textAnchor="end">
                  {dollars(m)}
                </text>
              </g>
            ))}
            {[1, 3, 5, 7, 9].map((year) => (
              <text
                key={year}
                className="cg__mark"
                x={plot.left + ((year - 1) / 10) * (plot.right - plot.left)}
                y={height - 8}
                textAnchor="middle"
              >
                {narrow ? `Y${year}` : `Year ${year}`}
              </text>
            ))}
            <text className="cg__mark" x={plot.right} y={height - 8} textAnchor="end">
              End
            </text>
            <polygon
              className="cg__band"
              points={[...points(graph.high), ...points(graph.low).reverse()].join(' ')}
            />
            {markers.map((m) => (
              <g key={m.key}>
                <line
                  className={`cg__marker cg__marker--${m.key}`}
                  x1={x(m.day)}
                  x2={x(m.day)}
                  y1={narrow ? 22 : 8}
                  y2={plot.bottom}
                />
                {narrow ? (
                  <text className="cg__name" x={x(m.day)} y={16} textAnchor="middle">
                    {m.key}
                  </text>
                ) : (
                  <>
                    <text
                      className="cg__name"
                      x={x(m.day) + (m.key === 'A' ? -8 : 8)}
                      y={18}
                      textAnchor={m.key === 'A' ? 'end' : 'start'}
                    >
                      {m.name}
                    </text>
                    <text
                      className="cg__mark"
                      x={x(m.day) + (m.key === 'A' ? -8 : 8)}
                      y={34}
                      textAnchor={m.key === 'A' ? 'end' : 'start'}
                    >
                      {monthOf(m.day)}
                    </text>
                  </>
                )}
              </g>
            ))}
            {[...ORDER].reverse().map((id) => (
              <g key={id} data-line={id}>
                <polyline className="cg__halo" points={points(graph.plans[id].middle).join(' ')} />
                <polyline
                  className="cg__line"
                  stroke={PLAN_LINE[id]}
                  points={points(graph.plans[id].middle).join(' ')}
                />
                <circle
                  cx={x(day)}
                  cy={y(graph.plans[id].middle[end])}
                  r={4.5}
                  fill={PLAN_LINE[id]}
                />
              </g>
            ))}
            {!narrow &&
              ORDER.map((id, n) => (
                <g key={id} className="cg__end">
                  <text x={x(day) + 12} y={labels[n] - 3} fill={PLAN_TEXT[id]} fontWeight={700}>
                    {planName(id)}
                  </text>
                  <text x={x(day) + 12} y={labels[n] + 13}>
                    {formatCents(graph.plans[id].middle[end])}
                  </text>
                </g>
              ))}
            {tip && <circle className="cg__ring" cx={tip.x} cy={tip.y} r={8} />}
          </svg>
        )}
        {tip && <TipBox tip={tip} width={w} />}
      </div>
      {narrow && markers.length > 0 && (
        <ul className="cg__notes">
          {markers.map((m) => (
            <li key={m.key}>
              <strong>{m.key}</strong> {m.name} · {monthOf(m.day)}
            </li>
          ))}
        </ul>
      )}
      <p className="muted">{TEXT.how}</p>
    </div>
  );
}

function Finish({ graph, nicknames }: { graph: GraphFile; nicknames: Record<string, string> }) {
  const [box, w] = useUnits();
  const [at, setAt] = useState<number | null>(null);
  const dots = [...graph.dots].sort((a, b) => a.total - b.total);
  const middle = graph.middle[graph.middle.length - 1];
  const narrow = w < 640;
  const marks = ticks(dots[0].total, dots[dots.length - 1].total, narrow ? 4 : 8);
  const [least, most] = [marks[0], marks[marks.length - 1]];
  const [left, right] = [26, w - 26];
  const x = (cents: number) => left + ((cents - least) / (most - least)) * (right - left);
  const rows = rowsFor(
    dots.map((d) => x(d.total)),
    17,
  );
  const line = 40 + Math.max(...rows) * 17;
  const y = (row: number) => line - 12 - row * 17;
  const height = line + 26;

  const look = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * w;
    const py = ((e.clientY - r.top) / r.width) * w;
    const off = (n: number) => Math.hypot(x(dots[n].total) - px, y(rows[n]) - py);
    setAt(dots.reduce((a, _, n) => (off(n) < off(a) ? n : a), 0));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const now = at ?? -1;
    const go: Record<string, number> = {
      ArrowLeft: Math.max(now - 1, 0),
      ArrowDown: Math.max(now - 1, 0),
      ArrowRight: Math.min(now + 1, dots.length - 1),
      ArrowUp: Math.min(now + 1, dots.length - 1),
      Home: 0,
      End: dots.length - 1,
    };
    if (go[e.key] === undefined) return;
    e.preventDefault();
    setAt(go[e.key]);
  };
  const words = (n: number) => ({
    title: `${nicknames[dots[n].id]} · ${planName(dots[n].plan)}`,
    more: `${choiceWords[dots[n].sold_on ? 'sold' : 'held']} · ${formatCents(dots[n].total)}`,
  });
  const said = words(at ?? 0);

  return (
    <div className="cg__part" data-tour="class-finish">
      <div className="cg__head">
        <h3>{TEXT.finish}</h3>
        <ul className="cg__key">
          <li>
            <span className="cg__dot" aria-hidden="true" />
            <span>{TEXT.keyHeld}</span>
          </li>
          <li>
            <span className="cg__dot cg__dot--sold" aria-hidden="true" />
            <span>{TEXT.keySold}</span>
          </li>
        </ul>
      </div>
      <div
        ref={box}
        className="cg__box"
        role="slider"
        tabIndex={0}
        aria-label={TEXT.finishSlider}
        aria-valuemin={1}
        aria-valuemax={dots.length}
        aria-valuenow={(at ?? 0) + 1}
        aria-valuetext={`${said.title}, ${said.more}`}
        onPointerMove={look}
        onPointerDown={look}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(null)}
        onBlur={() => setAt(null)}
        onKeyDown={onKeyDown}
      >
        <span className="cg__rem" aria-hidden="true" />
        {w > 0 && (
          <svg viewBox={`0 0 ${w} ${height}`} aria-hidden="true" focusable="false">
            <line className="cg__grid" x1={left} x2={right} y1={line} y2={line} />
            {marks.map((m) => (
              <text key={m} className="cg__mark" x={x(m)} y={line + 18} textAnchor="middle">
                {dollars(m)}
              </text>
            ))}
            <line className="cg__middle" x1={x(middle)} x2={x(middle)} y1={6} y2={line} />
            <text className="cg__name" x={x(middle) + 6} y={16}>
              Middle: {formatCents(middle)}
            </text>
            {dots.map((d, n) => (
              <circle
                key={d.id}
                cx={x(d.total)}
                cy={y(rows[n])}
                r={d.sold_on ? 6 : 7}
                fill={d.sold_on ? '#ffffff' : PLAN_LINE[d.plan]}
                stroke={d.sold_on ? PLAN_LINE[d.plan] : undefined}
                strokeWidth={2.5}
              />
            ))}
            {at !== null && (
              <circle className="cg__ring" cx={x(dots[at].total)} cy={y(rows[at])} r={10} />
            )}
          </svg>
        )}
        {at !== null && (
          <TipBox tip={{ x: x(dots[at].total), y: y(rows[at]), ...words(at) }} width={w} />
        )}
      </div>
      <p className="muted">{TEXT.finishHow}</p>
    </div>
  );
}
