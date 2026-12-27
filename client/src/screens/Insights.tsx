import { useState } from 'react';
import type { Tx } from '../lib/api';
import { ClaudeAdvice } from '../components/ClaudeAdvice';
import { InsightNote } from '../components/InsightNote';
import { TransactionRow } from '../components/TransactionRow';
import type { Insight, Insights as InsightList } from '../lib/insights';
import { money, notes, repeating, total, type MonthView } from '../lib/summary';

const SHOWN = 3;

type Props = { view: MonthView; all: Tx[]; insights: InsightList; onOpen: (id: string) => void; onInsight: (insight: Insight) => void };

export function Insights({ view, all, insights, onOpen, onInsight }: Props) {
  const charges = repeating(all);
  const { pace, unusual, suggestions, trends } = insights;
  return (
    <div className="cols">
      <section>
        <h2>This month</h2>
        {pace.map((i) => <InsightNote key={i.id} insight={i} onOpen={onInsight} />)}
        <ul>{notes(view).map((n) => <li key={n}>{n}</li>)}</ul>
      </section>
      <ClaudeAdvice view={view} all={all} insights={insights} />
      <Group title="Out of the ordinary" list={unusual} empty="Nothing out of the ordinary this month." onOpen={onInsight} />
      <Group title="Worth trying" list={suggestions} empty="No suggestions this month." onOpen={onInsight} />
      <Group title="Over time" list={trends} empty="Every category is close to its usual level over the last year." onOpen={onInsight} />
      <section>
        <h2>Repeating charges</h2>
        {charges.map((t) => <TransactionRow key={t.id} tx={t} onOpen={onOpen} />)}
        {charges.length > 0
          ? <p><b className="num">{money(total(charges))}</b> a month in total</p>
          : <p className="muted">These appear once two months of data are in.</p>}
      </section>
    </div>
  );
}

function Group({ title, list, empty, onOpen }: { title: string; list: Insight[]; empty: string; onOpen: (insight: Insight) => void }) {
  const [all, setAll] = useState(false);
  const shown = all ? list : list.slice(0, SHOWN);
  return (
    <section>
      <h2>{title}</h2>
      {!list.length && <p className="muted">{empty}</p>}
      {shown.map((i) => <InsightNote key={i.id} insight={i} onOpen={onOpen} />)}
      {list.length > SHOWN && (
        <button className="link more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>
      )}
    </section>
  );
}
