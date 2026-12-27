import { dollars, pace } from '../lib/insights';
import { dayName, daysIn, money, monthName, runningTotal, type MonthView } from '../lib/summary';
import { BASE, DataTable, GHOST, HEIGHT, HOT, INK_2, PAD, RULE, Tooltip, useActive, useWidth } from './charts/frame';

/** The month's running total against last month's, with the projected month end. */
export function SpendingChart({ view }: { view: MonthView }) {
  const { ref, node, width } = useWidth<SVGSVGElement>();
  const now = runningTotal(view.spending, view.lastDay);
  const before = view.hasPrevious ? runningTotal(view.previousSpending, daysIn(view.previous)) : [];
  const projection = pace(view);
  const max = Math.max(1, ...now, ...before, projection?.projected ?? 0);
  const x = (day: number) => PAD + (day / 31) * (width - PAD * 2);
  const y = (cents: number) => BASE - (cents / max) * 116;
  // Labels at the right edge: last month's and the projection's. Keep them apart when their lines end close together.
  const prevY = before.length ? y(before.at(-1)!) : null;
  const projY = projection ? y(projection.projected) : null;
  const clash = prevY !== null && projY !== null && Math.abs(prevY - projY) < 20;
  const prevLabelY = prevY === null ? 0 : clash && prevY >= projY! ? Math.min(prevY + 18, BASE - 6) : prevY - 9;
  const projLabelY = projY === null ? 0 : clash && projY > prevY! ? Math.min(projY + 18, BASE - 6) : projY - 9;
  const path = (totals: number[]) => totals.map((c, day) => `${day ? 'L' : 'M'}${x(day).toFixed(1)} ${y(c).toFixed(1)}`).join('');

  // The crosshair snaps to a day: 1 to the last day either line reaches.
  const lastDay = Math.max(now.length, before.length) - 1;
  const { active, setActive, onKeyDown, onBlur } = useActive(lastDay);
  const day = active === null ? null : active + 1;
  const pick = (clientX: number) => {
    const box = node!.getBoundingClientRect();
    const d = Math.round(((clientX - box.left - PAD) / (width - PAD * 2)) * 31);
    setActive(d >= 1 && d <= lastDay ? d - 1 : null);
  };
  const date = (d: number) => `${view.month}-${String(d).padStart(2, '0')}`;
  const shown = Math.min(lastDay, daysIn(view.month));

  return (
    <div className="viz">
      {day !== null && (
        <Tooltip x={x(day)} width={width}>
          {day < now.length
            ? <b className="num">{money(now[day])}</b>
            : <b>Not yet</b>}
          <span>by {day <= daysIn(view.month) ? dayName(date(day)) : `day ${day}`}</span>
          {day < before.length && <span className="viz-tip-sub"><i style={{ background: GHOST }} />{monthName(view.previous, 'short')} {money(before[day])}</span>}
        </Tooltip>
      )}
      <svg
        ref={ref} className="chart" height={HEIGHT} tabIndex={0} role="img"
        aria-label={`Running total for ${monthName(view.month)}${before.length ? `, compared with ${monthName(view.previous)}` : ''}${projection ? `, projected to about ${dollars(projection.projected)} by month end` : ''}. Use the arrow keys to read each day.`}
        onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setActive(null)} onKeyDown={onKeyDown} onBlur={onBlur}
      >
        <line x1={PAD} x2={width - PAD} y1={BASE} y2={BASE} stroke={RULE} />
        {before.length > 0 && (
          <>
            <path d={path(before)} fill="none" stroke={GHOST} strokeWidth="2" strokeDasharray="4 4" />
            <text x={width - PAD} y={prevLabelY} textAnchor="end" fill="#b9c9f5">{monthName(view.previous, 'short')}</text>
          </>
        )}
        {projection && (
          <>
            <path d={`M${x(now.length - 1).toFixed(1)} ${y(now.at(-1)!).toFixed(1)}L${x(projection.days).toFixed(1)} ${projY!.toFixed(1)}`} fill="none" stroke={HOT} strokeOpacity="0.6" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" />
            <text x={width - PAD} y={projLabelY} textAnchor="end" fill="#ffd1e1" fontWeight="600" style={{ fontVariantNumeric: 'tabular-nums' }}>≈ {dollars(projection.projected)}</text>
          </>
        )}
        {day !== null && <line x1={x(day)} x2={x(day)} y1="20" y2={BASE} stroke="#ffffff80" />}
        <path d={path(now)} fill="none" stroke={HOT} strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx={x(now.length - 1)} cy={y(now.at(-1)!)} r="5.5" fill={HOT} stroke="#0b1f4b" strokeWidth="2" />
        {day !== null && day < now.length && <circle cx={x(day)} cy={y(now[day])} r="4.5" fill={HOT} stroke="#0b1f4b" strokeWidth="2" />}
        {day !== null && day < before.length && <circle cx={x(day)} cy={y(before[day])} r="4" fill={GHOST} stroke="#0b1f4b" strokeWidth="2" />}
        {[1, 10, 20, 30].map((d) => <text key={d} x={x(d)} y="162" textAnchor="middle" fill={INK_2}>{d}</text>)}
      </svg>
      <DataTable
        caption={`Running total for ${monthName(view.month)}`}
        head={['Day', before.length ? `This month (${monthName(view.previous, 'short')})` : 'This month']}
        rows={Array.from({ length: shown }, (_, i) => i + 1).map((d) => [
          dayName(date(d)),
          `${d < now.length ? money(now[d]) : 'not yet'}${d < before.length ? ` (${money(before[d])})` : ''}`,
        ])}
      />
    </div>
  );
}
