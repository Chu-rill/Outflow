import { InsightNote } from '../components/InsightNote';
import { SpendingChart } from '../components/SpendingChart';
import { dollars, pace, type Insight } from '../lib/insights';
import { TransactionRow } from '../components/TransactionRow';
import { byCategory, money, monthName, total, type MonthView } from '../lib/summary';

type Props = { view: MonthView; empty: boolean; lead: Insight | null; onLead: (insight: Insight) => void; onOpen: (id: string) => void; onAdd: () => void; onImport: () => void; onCategory: (category: string) => void };

export function Home({ view, empty, lead, onLead, onOpen, onAdd, onImport, onCategory }: Props) {
  if (empty) {
    return (
      <section>
        <h2>No transactions yet</h2>
        <p>Add one yourself, import a CSV from your bank, or connect your iPhone in Settings.</p>
        <div className="actions">
          <button className="btn" onClick={onAdd}>Add a transaction</button>
          <button className="btn alt" onClick={onImport}>Import a CSV</button>
        </div>
      </section>
    );
  }
  const categories = byCategory(view.spending);
  return (
    <>
      {lead && (
        <section className="lead-note">
          <h2>Worth a look</h2>
          <InsightNote insight={{ ...lead, target: lead.target ?? {} }} onOpen={onLead} />
        </section>
      )}
      <div className="cols">
      <section>
        <h2>Where it went</h2>
        {!categories.length && <p className="muted">No spending recorded this month.</p>}
        {categories.map(([name, cents]) => (
          <button key={name} className="cat" onClick={() => onCategory(name)}>
            <span><b>{name}</b><span className="num">{money(cents)}</span></span>
            <i style={{ width: `${(cents / categories[0][1]) * 100}%` }} />
          </button>
        ))}
      </section>
      <section>
        <h2>Latest</h2>
        {view.inMonth.slice(0, 7).map((t) => <TransactionRow key={t.id} tx={t} onOpen={onOpen} />)}
      </section>
      </div>
    </>
  );
}

Home.Hero = function Hero({ view }: { view: MonthView }) {
  const spent = total(view.spending);
  const change = spent - total(view.previousToDate);
  const projection = pace(view);
  return (
    <>
      <div className="big num">{money(spent)}</div>
      <p className="lead">
        spent{view.hasPrevious && `, ${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than ${view.isCurrent ? 'by this point in' : 'in'} ${monthName(view.previous)}`}
        {projection && <> · on pace for about <span className="num">{dollars(projection.projected)}</span></>}
      </p>
      <SpendingChart view={view} />
    </>
  );
};
