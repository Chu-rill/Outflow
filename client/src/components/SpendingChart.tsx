import { useEffect, useRef, useState } from 'react';
import { dollars, pace } from '../lib/insights';
import { daysIn, monthName, runningTotal, type MonthView } from '../lib/summary';

const HEIGHT = 170;
const BASE = 142;

export function SpendingChart({ view }: { view: MonthView }) {
  const svg = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(350);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(svg.current!);
    return () => observer.disconnect();
  }, []);

  const now = runningTotal(view.spending, view.lastDay);
  const before = view.hasPrevious ? runningTotal(view.previousSpending, daysIn(view.previous)) : [];
  const projection = pace(view);
  const max = Math.max(1, ...now, ...before, projection?.projected ?? 0);
  const x = (day: number) => 6 + (day / 31) * (width - 12);
  const y = (cents: number) => BASE - (cents / max) * 116;
  // Labels at the right edge: last month's and the projection's. Keep them apart when their lines end close together.
  const prevY = before.length ? y(before.at(-1)!) : null;
  const projY = projection ? y(projection.projected) : null;
  const clash = prevY !== null && projY !== null && Math.abs(prevY - projY) < 20;
  const prevLabelY = prevY === null ? 0 : clash && prevY >= projY! ? Math.min(prevY + 18, BASE - 6) : prevY - 9;
  const projLabelY = projY === null ? 0 : clash && projY > prevY! ? Math.min(projY + 18, BASE - 6) : projY - 9;
  const path = (totals: number[]) => totals.map((c, day) => `${day ? 'L' : 'M'}${x(day).toFixed(1)} ${y(c).toFixed(1)}`).join('');

  return (
    <svg ref={svg} className="chart" height={HEIGHT} role="img" aria-label={`Running total for ${monthName(view.month)}${before.length ? `, compared with ${monthName(view.previous)}` : ''}${projection ? `, projected to about ${dollars(projection.projected)} by month end` : ''}`}>
      <line x1="6" x2={width - 6} y1={BASE} y2={BASE} stroke="#ffffff40" />
      {before.length > 0 && (
        <>
          <path d={path(before)} fill="none" stroke="#8fa8e6" strokeWidth="2" strokeDasharray="4 4" />
          <text x={width - 6} y={prevLabelY} textAnchor="end" fill="#b9c9f5">{monthName(view.previous, 'short')}</text>
        </>
      )}
      {projection && (
        <>
          <path d={`M${x(now.length - 1).toFixed(1)} ${y(now.at(-1)!).toFixed(1)}L${x(projection.days).toFixed(1)} ${projY!.toFixed(1)}`} fill="none" stroke="#ff5b95" strokeOpacity="0.6" strokeWidth="2.5" strokeDasharray="2 5" strokeLinecap="round" />
          <text x={width - 6} y={projLabelY} textAnchor="end" fill="#ffd1e1" fontWeight="600" style={{ fontVariantNumeric: 'tabular-nums' }}>≈ {dollars(projection.projected)}</text>
        </>
      )}
      <path d={path(now)} fill="none" stroke="#ff5b95" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx={x(now.length - 1)} cy={y(now.at(-1)!)} r="5.5" fill="#ff5b95" />
      {[1, 10, 20, 30].map((day) => <text key={day} x={x(day)} y="162" textAnchor="middle" fill="#cfdaf8">{day}</text>)}
    </svg>
  );
}
