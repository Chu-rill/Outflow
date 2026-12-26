import { useEffect, useRef, useState } from 'react';
import { api, type Tx } from '../api';
import { CATEGORIES, dayName, signed } from '../summary';
import { accountName } from './TransactionRow';

export function TransactionDialog({ tx, onChange, onClose }: { tx: Tx; onChange: () => Promise<void>; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      await onChange();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="tx-name">
      <h2 id="tx-name">{tx.merchant}</h2>
      <p className="muted">{signed(tx.amountCents)} · {dayName(tx.date)} · {accountName[tx.account]}</p>
      <p>Category for everything from this merchant:</p>
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button key={c} aria-pressed={c === tx.category} onClick={() => run(() => api.setCategory(tx.merchant, c))}>{c}</button>
        ))}
      </div>
      {tx.pending && <p className="muted">Unconfirmed: it came from a phone notification and hasn't appeared in a Neo CSV yet.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="btn alt" onClick={() => dialog.current?.close()}>Close</button>
        {tx.pending && <button className="btn alt" onClick={() => run(() => api.removePending(tx.id))}>Remove</button>}
      </div>
    </dialog>
  );
}
