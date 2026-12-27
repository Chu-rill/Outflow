import type { Tx } from '../lib/api';
import { TransactionRow } from '../components/TransactionRow';
import { money, notes, repeating, total, type MonthView } from '../lib/summary';

export function Summary({ view, all, onOpen }: { view: MonthView; all: Tx[]; onOpen: (id: string) => void }) {
  const charges = repeating(all);
  return (
    <div className="cols">
      <section>
        <h2>This month in short</h2>
        <ul>{notes(view).map((n) => <li key={n}>{n}</li>)}</ul>
      </section>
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
