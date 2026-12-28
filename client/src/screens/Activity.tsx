import { useState } from 'react';
import type { Card, Tx } from '../lib/api';
import { TransactionRow } from '../components/TransactionRow';
import { CATEGORIES, dayName, isSpending, money, monthName, total, type MonthView } from '../lib/summary';

export type Filters = { category: string; cardId: string; search: string };
type Props = { view: MonthView; all: Tx[]; cards: Card[]; filters: Filters; onFilters: (filters: Filters) => void; onOpen: (id: string) => void };

export function Activity({ view, all, cards, filters, onFilters, onOpen }: Props) {
  const [search, setSearch] = useState(filters.search);
  const [allMonths, setAllMonths] = useState(false);
  const { category, cardId } = filters;
  const matches = (t: Tx) =>
    t.merchant.toLowerCase().includes(search.trim().toLowerCase()) && (!cardId || (t.card?.id ?? 'cash') === cardId) && (!category || t.category === category);
  const inMonth = view.inMonth.filter(matches);
  const everywhere = all.filter(matches);
  const list = allMonths ? everywhere : inMonth;
  const month = monthName(view.month);
  const filtering = Boolean(search.trim() || cardId || category);
  // Day headings name the year once the list reaches beyond the year in view.
  const heading = (date: string) => (date.startsWith(view.month.slice(0, 4)) ? dayName(date) : `${dayName(date)}, ${date.slice(0, 4)}`);

  return (
    <section>
      <div className="filters">
        <input type="search" aria-label="Search transactions" placeholder="Search transactions" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Card" value={cardId} onChange={(e) => onFilters({ ...filters, cardId: e.target.value })}>
          <option value="">All cards</option>{cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="cash">Cash</option>
        </select>
        <select aria-label="Category" value={category} onChange={(e) => onFilters({ ...filters, category: e.target.value })}>
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <div className="choice scope" role="group" aria-label="Which months">
          <button type="button" aria-pressed={!allMonths} onClick={() => setAllMonths(false)}>{month}</button>
          <button type="button" aria-pressed={allMonths} onClick={() => setAllMonths(true)}>All months</button>
        </div>
      </div>
      <p className="muted">
        {list.length} {list.length === 1 ? 'transaction' : 'transactions'}, {money(total(list.filter(isSpending)))} spent{allMonths ? ' across all months' : ` in ${month}`}
      </p>
      {list.map((t, i) => (
        <div key={t.id}>
          {t.date !== list[i - 1]?.date && <h3 className="day">{heading(t.date)}</h3>}
          <TransactionRow tx={t} onOpen={onOpen} />
        </div>
      ))}
      {!list.length && (!allMonths && everywhere.length ? (
        <div className="empty">
          <p>{filtering
            ? `Nothing matches in ${month}. ${everywhere.length} ${everywhere.length === 1 ? 'transaction matches' : 'transactions match'} in other months.`
            : `Nothing recorded in ${month} yet. ${everywhere.length} ${everywhere.length === 1 ? 'transaction is' : 'transactions are'} in other months.`}</p>
          <button type="button" className="btn alt" onClick={() => setAllMonths(true)}>Show all months</button>
        </div>
      ) : (
        <p>Nothing matches. Try a different search or filter.</p>
      ))}
    </section>
  );
}
