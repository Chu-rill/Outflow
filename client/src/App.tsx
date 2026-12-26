import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type Tx } from './api';
import { Accounts } from './screens/Accounts';
import { Activity } from './screens/Activity';
import { Home } from './screens/Home';
import { Login } from './screens/Login';
import { Summary } from './screens/Summary';
import { TransactionDialog } from './components/TransactionDialog';
import { monthName, monthView, shiftMonth, today } from './summary';

const TABS = [
  ['Home', 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'],
  ['Activity', 'M4 6h16M4 12h16M4 18h10'],
  ['Summary', 'M5 20v-8M12 20V4M19 20v-5'],
  ['Accounts', 'M3 6h18v12H3zM3 10h18'],
] as const;
type Tab = (typeof TABS)[number][0];

export function App() {
  const [transactions, setTransactions] = useState<Tx[] | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<Tab>('Home');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [category, setCategory] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setTransactions(await api.transactions());
      setSignedOut(false);
      setError('');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setSignedOut(true);
      else setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    reload();
    // New purchases arrive while the app is in the background, so refresh when it comes back.
    const onVisible = () => document.visibilityState === 'visible' && reload();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  if (signedOut) return <Login onDone={reload} />;
  if (!transactions) {
    return <main className="page"><p>{error || 'Loading…'}</p>{error && <button className="btn" onClick={reload}>Try again</button>}</main>;
  }

  const thisMonth = today().slice(0, 7);
  const firstMonth = transactions.at(-1)?.date.slice(0, 7) ?? thisMonth;
  const view = monthView(transactions, month);
  const open = transactions.find((t) => t.id === openId);
  const go = (next: Tab) => {
    setTab(next);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <header>
        <div className="page">
          <div className="months">
            <button aria-label="Previous month" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
            <h1>{monthName(month)} {month.slice(0, 4)}</h1>
            <button aria-label="Next month" disabled={month >= thisMonth} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
          </div>
          {tab === 'Home' && <Home.Hero view={view} />}
        </div>
      </header>
      <main className="page">
        {error && <p className="error" role="alert">{error}</p>}
        {tab === 'Home' && (
          <Home view={view} empty={!transactions.length} onOpen={setOpenId} onImport={() => go('Accounts')}
            onCategory={(c) => { setCategory(c); go('Activity'); }} />
        )}
        {tab === 'Activity' && <Activity view={view} category={category} onCategory={setCategory} onOpen={setOpenId} />}
        {tab === 'Summary' && <Summary view={view} all={transactions} onOpen={setOpenId} />}
        {tab === 'Accounts' && <Accounts all={transactions} onChange={reload} onSignedOut={() => { setTransactions(null); setSignedOut(true); }} />}
      </main>
      <nav aria-label="Main">
        {TABS.map(([name, path]) => (
          <button key={name} aria-current={name === tab ? 'page' : undefined} onClick={() => { setCategory(''); go(name); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
            {name}
          </button>
        ))}
      </nav>
      {open && <TransactionDialog key={open.id} tx={open} onChange={reload} onClose={() => setOpenId(null)} />}
    </>
  );
}
