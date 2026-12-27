import type { Insight } from '../lib/insights';
import { dollars } from '../lib/insights';
import { monthName } from '../lib/summary';

/** One insight: the sentence, the figures behind it, and for trends a year of monthly totals. */
export function InsightNote({ insight, onOpen }: { insight: Insight; onOpen: (insight: Insight) => void }) {
  const { text, evidence, history, target } = insight;
  const max = history ? Math.max(1, ...history.map((h) => h.cents)) : 1;
  const body = (
    <>
      <span className="say">{text}</span>
      {evidence && <span className="muted num-run">{evidence}</span>}
      {history && (
        <span className="hist" role="img" aria-label={`Monthly totals: ${history.map((h) => `${monthName(h.month, 'short')} ${dollars(h.cents)}`).join(', ')}`}>
          <span className="hist-bars">
            {history.map((h) => <i key={h.month} style={{ height: `${Math.max(4, (h.cents / max) * 100)}%` }} />)}
          </span>
          <span className="hist-axis muted" aria-hidden="true">
            <span>{monthName(history[0].month, 'short')}</span>
            <span>{monthName(history.at(-1)!.month, 'short')}</span>
          </span>
        </span>
      )}
    </>
  );
  return target
    ? <button id={insight.id} className="note" onClick={() => onOpen(insight)}>{body}</button>
    : <div id={insight.id} className="note">{body}</div>;
}
