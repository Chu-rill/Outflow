import type { Tx } from '../../lib/api';
import { pace } from '../../lib/insights';
import { isSpending, money, monthName, shiftMonth, total, type MonthView } from '../../lib/summary';
import { BAR, BASE, barPath, DataTable, HEIGHT, HOT, INK_2, PAD, RULE, Tooltip, useActive, useWidth } from './frame';

const COUNT = 12;

/** The last twelve months' totals, ending with the month in view; a month still running shows its projection. */
export function MonthsChart({ view, all }: { view: MonthView; all: Tx[] }) {
  const { ref, node, width } = useWidth<SVGSVGElement>();
  const first = all.at(-1)?.date.slice(0, 7) ?? view.month;
  const months: string[] = [];
  for (let m = view.month; months.length < COUNT && m >= first; m = shiftMonth(m, -1)) months.unshift(m);
  const spending = all.filter(isSpending);
  const totals = months.map((m) => total(spending.filter((t) => t.date.startsWith(m))));
  const projected = pace(view)?.projected ?? 0;
  const max = Math.max(1, ...totals, projected);
  const slot = (width - PAD * 2) / COUNT;
  const bw = Math.min(24, slot - 2);
  const offset = COUNT - months.length; // fewer months of history sit at the right end
  const x = (i: number) => PAD + (i + offset) * slot + (slot - bw) / 2;
  const y = (cents: number) => BASE - (cents / max) * 116;
  const last = months.length - 1;
  const { active, setActive, onKeyDown, onBlur } = useActive(months.length);
  const label = (m: string) => `${monthName(m)} ${m.slice(0, 4)}`;
  const pick = (clientX: number) => {
    const box = node!.getBoundingClientRect();
    const i = Math.floor((clientX - box.left - PAD) / slot) - offset;
    setActive(i >= 0 && i < months.length ? i : null);
  };
  const every = slot < 30 ? 3 : 1;

  return (
    <div className="viz">
      {active !== null && (
        <Tooltip x={x(active) + bw / 2} width={width}>
          <b className="num">{money(totals[active])}</b>
          <span>{label(months[active])}{active === last && projected ? ` · on pace for about $${Math.round(projected / 100).toLocaleString('en-CA')}` : ''}</span>
        </Tooltip>
      )}
      <svg
        ref={ref} className="chart" height={HEIGHT} tabIndex={0} role="img"
        aria-label={`Total spending for the last ${months.length} months, ending ${label(view.month)}. Use the arrow keys to read each month.`}
        onPointerMove={(e) => pick(e.clientX)} onPointerLeave={() => setActive(null)} onKeyDown={onKeyDown} onBlur={onBlur}
      >
        <line x1={PAD} x2={width - PAD} y1={BASE} y2={BASE} stroke={RULE} />
        {projected > totals[last] && (
          <path d={barPath(x(last) + 0.75, bw - 1.5, y(projected))} fill="none" stroke={HOT} strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="3 3" />
        )}
        {totals.map((cents, i) => (
          <path
            key={months[i]} d={barPath(x(i), bw, y(cents))}
            fill={i === last ? HOT : BAR}
            opacity={active === null || active === i ? 1 : 0.55}
          />
        ))}
        {projected > totals[last] && (
          <text x={Math.min(width - PAD, x(last) + bw)} y={y(projected) - 7} textAnchor="end" fill="#ffd1e1" fontWeight="600" fontSize="12">
            ≈ ${Math.round(projected / 100).toLocaleString('en-CA')}
          </text>
        )}
        {months.map((m, i) => (i % every === (last % every) ? (
          <text key={m} x={x(i) + bw / 2} y="162" textAnchor="middle" fill={i === last ? '#fff' : INK_2} fontSize="12">{monthName(m, 'short')}</text>
        ) : null))}
      </svg>
      <DataTable caption="Total spending by month" head={['Month', 'Spent']} rows={months.map((m, i) => [label(m), money(totals[i])])} />
    </div>
  );
}
