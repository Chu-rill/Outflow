import { useEffect, useRef, useState } from 'react';
import { api, type Account, type Notice, type Preview, type Tx } from '../api';
import { dayName, money } from '../summary';

const ACCOUNTS: { id: Account; name: string; hint: string }[] = [
  { id: 'TD', name: 'TD bank account', hint: 'CSV for now. Plaid sync is the next thing to build.' },
  { id: 'NEO', name: 'Neo Mastercard', hint: 'Purchases arrive from your iPhone. A CSV confirms them.' },
];

type Pending = { account: Account; csv: string; flip: boolean; preview: Preview };

export function Accounts({ all, onChange, onSignedOut }: { all: Tx[]; onChange: () => Promise<void>; onSignedOut: () => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const account = useRef<Account>('TD');
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [notices, setNotices] = useState<Notice[]>([]);
  const loadNotices = () => api.notices().then(setNotices, () => undefined);
  useEffect(() => { loadNotices(); }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (e) {
      setMessage((e as Error).message);
    }
    setBusy(false);
  };
  const showPreview = (id: Account, csv: string, flip: boolean) => run(async () => {
    setPending(null);
    setPending({ account: id, csv, flip, preview: await api.preview({ account: id, csv, flip }) });
  });
  const save = () => run(async () => {
    if (!pending) return;
    const { added, confirmed, skipped } = await api.import({ account: pending.account, csv: pending.csv, flip: pending.flip });
    setPending(null);
    setMessage(`Added ${added}, confirmed ${confirmed} from your phone, skipped ${skipped} already here.`);
    await onChange();
  });

  return (
    <div className="cols">
      <section>
        <h2>Accounts</h2>
        {ACCOUNTS.map(({ id, name, hint }) => {
          const list = all.filter((t) => t.account === id);
          return (
            <div key={id} className="account">
              <h3>{name}</h3>
              <p className="muted">{hint}</p>
              <p className="muted">{list.length ? `${list.length} transactions, latest ${dayName(list[0].date)}` : 'Nothing here yet'}</p>
              <button className="btn" disabled={busy} onClick={() => { account.current = id; fileInput.current!.click(); }}>Import {id === 'TD' ? 'TD' : 'Neo'} CSV</button>
            </div>
          );
        })}
        <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) showPreview(account.current, await file.text(), false);
        }} />
      </section>
      <section>
        <h2>Import</h2>
        {message && <p role="status">{message}</p>}
        {!pending && !message && <p className="muted">Choose a CSV and you can check it here before saving.</p>}
        {pending && (
          <>
            <p><b>{pending.preview.count} transactions found for {pending.account === 'TD' ? 'TD' : 'Neo'}.</b> Purchases should say “out”.</p>
            {pending.preview.rows.map((r, i) => (
              <div key={i} className="tx">
                <span className="grow"><b>{r.merchant}</b><span className="muted">{dayName(r.date)}</span></span>
                <span className="num">{money(Math.abs(r.amountCents))} {r.amountCents < 0 ? 'in' : 'out'}</span>
              </div>
            ))}
            <div className="actions">
              <button className="btn" disabled={busy} onClick={save}>Save these</button>
              <button className="btn alt" disabled={busy} onClick={() => showPreview(pending.account, pending.csv, !pending.flip)}>Swap in and out</button>
            </div>
          </>
        )}
        {notices.length > 0 && (
          <>
            <h2 className="gap">Notifications to check</h2>
            <p className="muted">These mentioned money but couldn't be read as a purchase.</p>
            {notices.map((n) => (
              <div key={n.id} className="tx">
                <span className="grow wrap">{n.text}</span>
                <button className="btn alt" onClick={() => run(async () => { await api.dismissNotice(n.id); await loadNotices(); })}>Dismiss</button>
              </div>
            ))}
          </>
        )}
        <button className="btn alt gap" onClick={() => run(async () => { await api.logout(); onSignedOut(); })}>Sign out</button>
      </section>
    </div>
  );
}
