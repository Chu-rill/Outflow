import { useRef, useState } from 'react';
import { useTask } from '../components/useTask';
import { api, type Card, type Preview } from '../lib/api';
import { nameSchema, parse } from '../lib/schemas';
import { dayName, isSpending, money, monthName, total, type MonthView } from '../lib/summary';

type Props = { cards: Card[]; view: MonthView; onChange: () => Promise<void>; onShow: (cardId: string) => void };
type Pending = { card: Card; csv: string; flip: boolean; preview: Preview };

export function Cards({ cards, view, onChange, onShow }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const importInto = useRef<Card | null>(null);
  const importSection = useRef<HTMLElement>(null);
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState('');
  const { busy, error, run } = useTask();

  const showPreview = (card: Card, csv: string, flip: boolean) => run(async () => {
    setMessage('');
    setPending(null);
    setPending({ card, csv, flip, preview: await api.previewImport(csv, flip) });
    importSection.current?.scrollIntoView({ block: 'start' });
  });
  const save = () => run(async () => {
    if (!pending) return;
    const { added, confirmed, skipped } = await api.import(pending.card.id, pending.csv, pending.flip);
    setPending(null);
    setMessage(`Added ${added}, confirmed ${confirmed} you already had, skipped ${skipped} imported before.`);
    await onChange();
  });
  const addCard = () => run(async () => {
    await api.addCard(parse(nameSchema, newName));
    setNewName('');
    await onChange();
  });

  return (
    <div className="cols">
      <section>
        <h2>Cards</h2>
        {!cards.length && <p className="muted">Add one here, or tap with Apple Pay once your iPhone is connected and its card appears by itself.</p>}
        {cards.map((card) => (
          <div key={card.id} className="item">
            <h3>{card.name}</h3>
            <p className="muted">
              {money(total(view.spending.filter((t) => t.card?.id === card.id)))} in {monthName(view.month)}, {card.transactions} {card.transactions === 1 ? 'transaction' : 'transactions'} in all
            </p>
            <div className="actions">
              <button className="btn alt" onClick={() => onShow(card.id)}>View</button>
              <button className="btn alt" disabled={busy} onClick={() => { importInto.current = card; fileInput.current!.click(); }}>Import CSV</button>
              <button className="btn alt" aria-expanded={editing === card.id} onClick={() => setEditing(editing === card.id ? null : card.id)}>Edit</button>
            </div>
            {editing === card.id && <EditCard key={card.id} card={card} others={cards.filter((c) => c.id !== card.id)} onDone={async () => { setEditing(null); await onChange(); }} />}
          </div>
        ))}
        <form className="inline" onSubmit={(e) => { e.preventDefault(); addCard(); }}>
          <label>New card<input id="new-card" autoComplete="off" placeholder="TD Visa" value={newName} onChange={(e) => setNewName(e.target.value)} /></label>
          <button className="btn" disabled={busy}>Add card</button>
        </form>
        <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file && importInto.current) showPreview(importInto.current, await file.text(), false);
        }} />
      </section>
      <section ref={importSection}>
        <h2>Import</h2>
        {error && <p className="error" role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        {!pending && !message && <p className="muted">Pick a CSV for one of your cards and you can check it here before saving.</p>}
        {pending && (
          <>
            <p><b>{pending.preview.count} found for {pending.card.name}.</b> Purchases should say “out”.</p>
            {pending.preview.rows.map((r, i) => (
              <div key={i} className="tx">
                <span className="grow"><b>{r.merchant}</b><span className="muted">{dayName(r.date)}</span></span>
                <span className="num">{money(Math.abs(r.amountCents))} {r.amountCents < 0 ? 'in' : 'out'}</span>
              </div>
            ))}
            <div className="actions">
              <button className="btn" disabled={busy} onClick={save}>Save these</button>
              <button className="btn alt" disabled={busy} onClick={() => showPreview(pending.card, pending.csv, !pending.flip)}>Swap in and out</button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function EditCard({ card, others, onDone }: { card: Card; others: Card[]; onDone: () => Promise<void> }) {
  const [name, setName] = useState(card.name);
  const [into, setInto] = useState('');
  const { busy, error, run } = useTask();
  return (
    <div className="panel">
      <form className="inline" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.renameCard(card.id, parse(nameSchema, name)); await onDone(); }); }}>
        <label>Name<input id={`name-${card.id}`} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn alt" disabled={busy}>Rename</button>
      </form>
      {others.length > 0 && (
        <form className="inline" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.mergeCard(card.id, into); await onDone(); }); }}>
          <label>Same card as<select id={`merge-${card.id}`} value={into} onChange={(e) => setInto(e.target.value)}>
            <option value="">Choose a card</option>{others.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
          <button className="btn alt" disabled={busy || !into}>Combine</button>
        </form>
      )}
      <p className="muted">Phone names: {card.walletNames.join(', ')}</p>
      {card.transactions === 0 && <button className="btn alt" disabled={busy} onClick={() => run(async () => { await api.deleteCard(card.id); await onDone(); })}>Delete card</button>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
