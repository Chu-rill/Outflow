import { useState } from 'react';
import type { Card } from '../lib/api';
import { TransactionRow } from '../components/TransactionRow';
import { CATEGORIES, dayName, isSpending, money, total, type MonthView } from '../lib/summary';

export type Filters = { category: string; cardId: string; search: string };
type Props = { view: MonthView; cards: Card[]; filters: Filters; onFilters: (filters: Filters) => void; onOpen: (id: string) => void };

export function Activity({ view, cards, filters, onFilters, onOpen }: Props) {
  const [search, setSearch] = useState(filters.search);
  const { category, cardId } = filters;
  const list = view.inMonth.filter((t) =>
    t.merchant.toLowerCase().includes(search.toLowerCase()) && (!cardId || (t.card?.id ?? 'cash') === cardId) && (!category || t.category === category));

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
      </div>
      <p className="muted">{list.length} {list.length === 1 ? 'transaction' : 'transactions'}, {money(total(list.filter(isSpending)))} spent</p>
      {list.map((t, i) => (
        <div key={t.id}>
          {t.date !== list[i - 1]?.date && <h3 className="day">{dayName(t.date)}</h3>}
          <TransactionRow tx={t} onOpen={onOpen} />
        </div>
      ))}
      {!list.length && <p>Nothing matches. Try a different search or month.</p>}
    </section>
  );
}
