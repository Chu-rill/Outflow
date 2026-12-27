import { useState } from 'react';
import { byCategory, money, monthName, type MonthView } from '../../lib/summary';
import { BAR, DataTable, GHOST, HEIGHT, useWidth } from './frame';

const ROWS = 5;

/** This month's biggest categories, each with a tick at last month's amount by the same day. */
export function CategoryChart({ view }: { view: MonthView }) {
  const { ref, width } = useWidth<HTMLDivElement>();
  const all = byCategory(view.spending);
  const rows = all.length > ROWS + 1
    ? [...all.slice(0, ROWS), ['Everything else', all.slice(ROWS).reduce((s, [, c]) => s + c, 0)] as [string, number]]
    : all;
  const before = Object.fromEntries(byCategory(view.previousToDate));
  const beforeOf = (name: string) =>
    name === 'Everything else' ? all.slice(ROWS).reduce((s, [c]) => s + (before[c] ?? 0), 0) : before[name] ?? 0;
  const max = Math.max(1, ...rows.map(([n, c]) => Math.max(c, beforeOf(n))));
  const track = Math.max(60, width - 210);
  const [hover, setHover] = useState<string | null>(null);
  const when = view.isCurrent ? `by this point in ${monthName(view.previous)}` : `in ${monthName(view.previous)}`;

  if (!rows.length) return <p className="viz-empty" style={{ height: HEIGHT }}>No spending recorded this month.</p>;
  return (
    <div className="viz viz-cats" ref={ref} style={{ height: HEIGHT }}>
      <ul aria-label={`Spending by category in ${monthName(view.month)}`}>
        {rows.map(([name, cents]) => {
          const prev = view.hasPrevious ? beforeOf(name) : 0;
          return (
            <li key={name} className={hover && hover !== name ? 'dim' : undefined} onPointerEnter={() => setHover(name)} onPointerLeave={() => setHover(null)}>
              <span className="viz-cat-name">{name}</span>
              <svg width={track} height="14" aria-hidden="true">
                <rect x="0" y="2" width={Math.max(2, (cents / max) * track)} height="10" rx="4" fill={BAR} />
                {prev > 0 && <rect x={Math.min(track - 2, (prev / max) * track)} y="0" width="2" height="14" fill={GHOST} />}
              </svg>
              <span className="num">{money(cents).replace(/\.\d\d$/, '')}</span>
            </li>
          );
        })}
      </ul>
      {hover ? (
        <p className="viz-key" aria-hidden="true">
          <b className="num">{money(rows.find(([n]) => n === hover)![1])}</b> {hover}
          {view.hasPrevious && <> · {money(beforeOf(hover))} {when}</>}
        </p>
      ) : view.hasPrevious && (
        <p className="viz-key" aria-hidden="true">
          <i className="viz-key-bar" style={{ background: BAR }} /> {monthName(view.month, 'short')}
          <i className="viz-key-tick" style={{ background: GHOST }} /> {monthName(view.previous, 'short')} {view.isCurrent ? 'by this point' : ''}
        </p>
      )}
      <DataTable
        caption={`Spending by category in ${monthName(view.month)}`}
        head={['Category', view.hasPrevious ? `This month, and ${when}` : 'This month']}
        rows={rows.map(([n, c]) => [n, view.hasPrevious ? `${money(c)}, ${money(beforeOf(n))}` : money(c)])}
      />
    </div>
  );
}
