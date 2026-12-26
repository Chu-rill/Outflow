import { useState } from 'react';
import { TransactionRow } from '../components/TransactionRow';
import { CATEGORIES, dayName, isSpending, money, total, type MonthView } from '../summary';

type Props = { view: MonthView; category: string; onCategory: (category: string) => void; onOpen: (id: string) => void };

export function Activity({ view, category, onCategory, onOpen }: Props) {
  const [search, setSearch] = useState('');
  const [account, setAccount] = useState('');
  const list = view.inMonth.filter((t) =>
    t.merchant.toLowerCase().includes(search.toLowerCase()) && (!account || t.account === account) && (!category || t.category === category));

  return (
    <section>
      <div className="filters">
        <input type="search" aria-label="Search transactions" placeholder="Search transactions" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Account" value={account} onChange={(e) => setAccount(e.target.value)}>
          <option value="">All accounts</option><option value="TD">TD</option><option value="NEO">Neo</option>
        </select>
        <select aria-label="Category" value={category} onChange={(e) => onCategory(e.target.value)}>
          <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <p className="muted">{list.length} transactions, {money(total(list.filter(isSpending)))} spent</p>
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
