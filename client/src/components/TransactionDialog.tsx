import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, type Card, type Tx } from '../lib/api';
import { parse, transactionSchema } from '../lib/schemas';
import { CATEGORIES, dayName, signed, today } from '../lib/summary';
import { cardName } from './TransactionRow';
import { useTask } from './useTask';

type Props = { tx?: Tx; cards: Card[]; onChange: () => Promise<void>; onClose: () => void };

const SOURCE_NOTE = {
  WALLET: 'From an Apple Wallet tap.',
  NOTIFICATION: 'From a bank notification.',
  CSV: 'From your bank, so only the category and note can change.',
  MANUAL: 'You added this.',
};

/** Adds a transaction, or edits one when `tx` is given. */
export function TransactionDialog({ tx, cards, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { busy, error, run } = useTask();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [wholeMerchant, setWholeMerchant] = useState(true);
  const [form, setForm] = useState({
    amount: tx ? (Math.abs(tx.amountCents) / 100).toFixed(2) : '',
    direction: tx && tx.amountCents < 0 ? 'in' : 'out',
    merchant: tx?.merchant ?? '',
    date: tx?.date ?? today(),
    cardId: tx?.card?.id ?? '',
    category: tx?.category ?? '',
    note: tx?.note ?? '',
  });
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value });
  const fromBank = tx?.source === 'CSV';
  const categoryChanged = Boolean(tx) && form.category !== tx?.category;

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const finish = async () => {
    await onChange();
    dialog.current?.close();
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    run(async () => {
      const { category, note, ...facts } = parse(transactionSchema, form);
      if (!tx) {
        await api.addTransaction({ ...facts, category, note });
      } else {
        const forMerchant = categoryChanged && wholeMerchant && category;
        if (forMerchant) await api.setMerchantCategory(facts.merchant, category);
        // An untouched category isn't sent, because it may have come from the merchant or the built-in rules.
        await api.editTransaction(tx.id, { ...(fromBank ? {} : facts), note, ...(categoryChanged ? { category: forMerchant ? null : category } : {}) });
      }
      await finish();
    });
  };

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby="tx-title">
      <h2 id="tx-title">{tx ? tx.merchant : 'Add a transaction'}</h2>
      {tx && <p className="muted">{fromBank && `${signed(tx.amountCents)} · ${dayName(tx.date)} · ${cardName(tx)}. `}{SOURCE_NOTE[tx.source]}{tx.pending && ' Not confirmed by a bank CSV yet.'}</p>}
      <form onSubmit={save}>
        {!fromBank && (
          <>
            <div className="choice" role="group" aria-label="Direction">
              <button type="button" aria-pressed={form.direction === 'out'} onClick={() => setForm({ ...form, direction: 'out' })}>Money out</button>
              <button type="button" aria-pressed={form.direction === 'in'} onClick={() => setForm({ ...form, direction: 'in' })}>Money in</button>
            </div>
            <label>Amount<input id="tx-amount" inputMode="decimal" autoComplete="off" placeholder="0.00" value={form.amount} onChange={set('amount')} /></label>
            <label>{form.direction === 'out' ? 'Paid to' : 'From'}<input id="tx-merchant" autoComplete="off" value={form.merchant} onChange={set('merchant')} /></label>
            <div className="pair">
              <label>Date<input id="tx-date" type="date" value={form.date} onChange={set('date')} /></label>
              <label>Card<select id="tx-card" value={form.cardId} onChange={set('cardId')}>
                <option value="">Cash</option>{cards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            </div>
          </>
        )}
        <label>Category<select id="tx-category" value={form.category} onChange={set('category')}>
          {!tx && <option value="">Choose for me</option>}{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select></label>
        {categoryChanged && (
          <label className="check"><input id="tx-whole" type="checkbox" checked={wholeMerchant} onChange={(e) => setWholeMerchant(e.target.checked)} />Use this for everything from {form.merchant || 'this merchant'}</label>
        )}
        <label>Note<input id="tx-note" autoComplete="off" value={form.note} onChange={set('note')} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="actions">
          <button className="btn" disabled={busy}>{tx ? 'Save' : 'Add'}</button>
          <button type="button" className="btn alt" onClick={() => dialog.current?.close()}>Cancel</button>
          {tx && !confirmDelete && <button type="button" className="btn alt" onClick={() => setConfirmDelete(true)}>Delete</button>}
          {tx && confirmDelete && <button type="button" className="btn" disabled={busy} onClick={() => run(async () => { await api.deleteTransaction(tx.id); await finish(); })}>Delete for good</button>}
        </div>
      </form>
    </dialog>
  );
}
