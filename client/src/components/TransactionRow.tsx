import type { Tx } from '../lib/api';
import { signed } from '../lib/summary';

export const cardName = (tx: Tx) => tx.card?.name ?? 'Cash';

export function TransactionRow({ tx, onOpen }: { tx: Tx; onOpen: (id: string) => void }) {
  return (
    <button className="tx" onClick={() => onOpen(tx.id)}>
      <span className="grow">
        <b>{tx.merchant}</b>
        <span className="muted">{tx.category} · {cardName(tx)}{tx.pending && ' · Unconfirmed'}</span>
      </span>
      <span className="num">{signed(tx.amountCents)}</span>
    </button>
  );
}
