import type { Row } from './csv.js';

export type Existing = { id: string; date: string; merchant: string; amountCents: number; fromBank: boolean };

const DAY = 86_400_000;
const daysApart = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY;
const same = (r: Row) => `${r.date}|${r.merchant}|${r.amountCents}`;

/**
 * Decides what to do with each CSV row for one card:
 * skip it if an earlier CSV had it, confirm the matching phone or manual entry, or add it.
 * Two identical rows in one file are two real purchases, so matches are counted, not just looked up.
 */
export function reconcile(rows: Row[], existing: Existing[]) {
  const settled = new Map<string, number>();
  for (const t of existing) {
    if (t.fromBank) settled.set(same(t), (settled.get(same(t)) ?? 0) + 1);
  }
  const waiting = existing.filter((t) => !t.fromBank);
  const add: Row[] = [];
  const confirm: { id: string; row: Row }[] = [];
  let skipped = 0;

  for (const row of rows) {
    const count = settled.get(same(row)) ?? 0;
    if (count > 0) {
      settled.set(same(row), count - 1);
      skipped++;
      continue;
    }
    // Banks often post a purchase a few days after the tap, so pick the closest date.
    const match = waiting
      .filter((t) => t.amountCents === row.amountCents && daysApart(t.date, row.date) <= 5)
      .sort((a, b) => daysApart(a.date, row.date) - daysApart(b.date, row.date))[0];
    if (match) {
      waiting.splice(waiting.indexOf(match), 1);
      confirm.push({ id: match.id, row });
    } else add.push(row);
  }
  return { add, confirm, skipped };
}
