import type { Tx } from '../api';
import { signed } from '../summary';

export const accountName = { TD: 'TD', NEO: 'Neo' } as const;

export function TransactionRow({ tx, onOpen }: { tx: Tx; onOpen: (id: string) => void }) {
  return (
    <button className="tx" onClick={() => onOpen(tx.id)}>
      <span className="grow">
        <b>{tx.merchant}</b>
        <span className="muted">{tx.category} · {accountName[tx.account]}{tx.pending && ' · Unconfirmed'}</span>
      </span>
      <span className="num">{signed(tx.amountCents)}</span>
    </button>
  );
}
