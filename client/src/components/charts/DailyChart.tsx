import { dayName, daysIn, money, monthName, total, type MonthView } from '../../lib/summary';
import { BAR, BASE, barPath, DataTable, GHOST, HEIGHT, HOT, INK_2, PAD, RULE, Tooltip, useActive, useWidth } from './frame';

/** What was spent each day, with last month's daily average as a reference line. */
export function DailyChart({ view }: { view: MonthView }) {
  const { ref, node, width } = useWidth<SVGSVGElement>();
  const days = daysIn(view.month);
  const perDay = Array.from({ length: view.lastDay }, (_, i) =>
    total(view.spending.filter((t) => Number(t.date.slice(8)) === i + 1)));
  const average = view.hasPrevious ? Math.round(total(view.previousSpending) / daysIn(view.previous)) : 0;
  // One huge day (rent, say) would flatten the rest, so the scale stops short of it and that bar is drawn broken.
  const sorted = [...perDay].sort((a, b) => b - a);
  const cap = Math.max(average * 3, (sorted[1] ?? 0) * 1.15, 1);
  const max = sorted[0] > cap * 1.3 ? cap : Math.max(1, sorted[0] ?? 0, average);
  const broken = (cents: number) => cents > max;
  const slot = (width - PAD * 2) / days;
  const bw = Math.max(2, Math.min(24, slot - 2));
  const x = (i: number) => PAD + i * slot + (slot - bw) / 2;
  const y = (cents: number) => BASE - (cents / max) * 116;
  const { active, setActive, onKeyDown, onBlur } = useActive(perDay.length);
  const date = (i: number) => `${view.month}-${String(i + 1).padStart(2, '0')}`;
  const pick = (clientX: number) => {
    const box = node!.getBoundingClientRect();
    const i = Math.floor((clientX - box.left - PAD) / slot);
    setActive(i >= 0 && i < perDay.length ? i : null);
  };

  return (
    <div className="viz">
      {active !== null && (
        <Tooltip x={x(active) + bw / 2} width={width}>
          <b className="num">{money(perDay[active])}</b>
          <span>{dayName(date(active))}</span>
        </Tooltip>
      )}
      <svg
        ref={ref} className="chart" height={HEIGHT} tabIndex={0} role="img"
        aria-label={`Spending each day in ${monthName(view.month)}${average ? `, against ${monthName(view.previous)}'s daily average of ${money(average)}` : ''}. Use the arrow keys to read each day.`}
        onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setActive(null)} onKeyDown={onKeyDown} onBlur={onBlur}
      >
        <line x1={PAD} x2={width - PAD} y1={BASE} y2={BASE} stroke={RULE} />
        {perDay.map((cents, i) => (
          <g key={i} opacity={active === null || active === i ? 1 : 0.55}>
            <path d={barPath(x(i), bw, y(Math.min(cents, max)))} fill={view.isCurrent && i === view.lastDay - 1 ? HOT : BAR} />
            {broken(cents) && (
              <>
                <path d={`M${x(i) - 1} ${y(max) + 14}l${bw + 2} -5M${x(i) - 1} ${y(max) + 19}l${bw + 2} -5`} stroke="#0b1f4b" strokeWidth="2" />
                <text x={Math.min(width - PAD, Math.max(PAD, x(i) + bw / 2))} y={y(max) - 6} textAnchor={i < 3 ? 'start' : i > days - 4 ? 'end' : 'middle'} fill="#fff" fontSize="12" fontWeight="600">
                  {money(cents).replace(/\.\d\d$/, '')}
                </text>
              </>
            )}
          </g>
        ))}
        {average > 0 && (
          <>
            <line x1={PAD} x2={width - PAD} y1={y(average)} y2={y(average)} stroke={GHOST} strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={width - PAD} y={y(average) - 7} textAnchor="end" fill={INK_2} fontSize="12">
              {monthName(view.previous, 'short')} avg {money(average).replace(/\.\d\d$/, '')}
            </text>
          </>
        )}
        {[1, 10, 20, 30].filter((d) => d <= days).map((d) => (
          <text key={d} x={x(d - 1) + bw / 2} y="162" textAnchor="middle" fill={INK_2}>{d}</text>
        ))}
      </svg>
      <DataTable caption={`Spending each day in ${monthName(view.month)}`} head={['Day', 'Spent']} rows={perDay.map((c, i) => [dayName(date(i)), money(c)])} />
    </div>
  );
}
