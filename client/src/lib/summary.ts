import type { Tx } from './api';

export const CATEGORIES = ['Groceries', 'Eating out', 'Transport', 'Shopping', 'Bills', 'Subscriptions', 'Fun', 'Other', 'Income', 'Transfer'] as const;

export const money = (cents: number) =>
  `${cents < 0 ? '−' : ''}$${(Math.abs(cents) / 100).toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const signed = (cents: number) => (cents < 0 ? `+${money(-cents)}` : money(cents));

const localDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d ?? 1);
};
export const dayName = (iso: string) => localDate(iso).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
export const monthName = (month: string, style: 'long' | 'short' = 'long') => localDate(month).toLocaleDateString('en-CA', { month: style });
export const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const shiftMonth = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const isSpending = (t: Tx) => t.category !== 'Income' && t.category !== 'Transfer';
export const total = (list: Tx[]) => list.reduce((sum, t) => sum + t.amountCents, 0);
const dayOf = (t: Tx) => Number(t.date.slice(8));

export function byCategory(list: Tx[]): [string, number][] {
  const sums: Record<string, number> = {};
  for (const t of list) sums[t.category] = (sums[t.category] ?? 0) + t.amountCents;
  return Object.entries(sums).filter(([, cents]) => cents > 0).sort((a, b) => b[1] - a[1]);
}

/** Everything the screens need about one month. The current month is compared with the same days of the month before. */
export function monthView(all: Tx[], month: string) {
  const previous = shiftMonth(month, -1);
  const isCurrent = month === today().slice(0, 7);
  const lastDay = isCurrent ? Number(today().slice(8)) : daysIn(month);
  const inMonth = all.filter((t) => t.date.startsWith(month));
  const spending = inMonth.filter(isSpending);
  const previousAll = all.filter((t) => t.date.startsWith(previous));
  const previousSpending = previousAll.filter(isSpending);
  return {
    month, previous, isCurrent, lastDay, inMonth, spending, previousSpending,
    hasPrevious: previousAll.length > 0,
    previousToDate: isCurrent ? previousSpending.filter((t) => dayOf(t) <= lastDay) : previousSpending,
  };
}
export type MonthView = ReturnType<typeof monthView>;

export function runningTotal(list: Tx[], days: number) {
  const totals = [0];
  for (let day = 1; day <= days; day++) totals.push(totals[day - 1] + total(list.filter((t) => dayOf(t) === day)));
  return totals;
}

/**
 * A merchant's name without the bank's reference codes: "SEND E-TFR ***VuJ" and "TD VISA  Z5Y4J7" become
 * "SEND E-TFR" and "TD VISA", and "Tim Hortons #2231 Toronto" becomes "Tim Hortons". Codes can identify
 * accounts, so this is also the name used anywhere text leaves the app.
 */
export const merchantLabel = (name: string) =>
  name
    .replace(/\s*\*{2,}\S*/g, ' ')
    .replace(/\b(?=[a-z]*\d)(?=\d*[a-z])[a-z\d]{5,}\b/gi, ' ')
    .replace(/[#*]?\d{3,}.*/, '')
    .replace(/\s+/g, ' ')
    .trim() || name.trim();
export const merchantKey = (name: string) => merchantLabel(name).toLowerCase();

/** Merchants charging about the same amount once a month, in at least two months and still active recently. */
export function repeating(all: Tx[]): Tx[] {
  const groups = new Map<string, Tx[]>();
  for (const t of all.filter(isSpending)) {
    const key = merchantKey(t.merchant);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const since = shiftMonth(today().slice(0, 7), -1);
  return [...groups.values()]
    .filter((list) => {
      const months = new Set(list.map((t) => t.date.slice(0, 7)));
      const amounts = list.map((t) => t.amountCents);
      return months.size > 1 && months.size === list.length && list[0].date.slice(0, 7) >= since
        && Math.min(...amounts) > 0 && Math.max(...amounts) <= Math.min(...amounts) * 1.05;
    })
    .map((list) => list[0])
    .sort((a, b) => b.amountCents - a.amountCents);
}

export function notes(v: MonthView): string[] {
  const now = byCategory(v.spending);
  if (!now.length) return ['No spending recorded this month.'];
  const spent = total(v.spending);
  const when = `${v.isCurrent ? 'by this point in' : 'in'} ${monthName(v.previous)}`;
  const out = [`${now[0][0]} was your largest category at ${money(now[0][1])}.`];

  if (v.hasPrevious) {
    const before = Object.fromEntries(byCategory(v.previousToDate));
    const [name, change] = now.map(([c, cents]) => [c, cents - (before[c] ?? 0)] as const).sort((a, b) => b[1] - a[1])[0];
    if (change > 0) out.push(`${name} rose the most: ${money(change)} more than ${when}.`);
  }
  const biggest = v.spending.filter((t) => t.category !== 'Bills').sort((a, b) => b.amountCents - a.amountCents)[0];
  if (biggest) out.push(`Biggest purchase outside bills: ${biggest.merchant}, ${money(biggest.amountCents)}.`);
  out.push(`You spent about ${money(Math.round(spent / v.lastDay))} a day.`);

  const income = -total(v.inMonth.filter((t) => t.category === 'Income'));
  if (income > 0) {
    out.push(income >= spent
      ? `Money in was ${money(income)}, so you are ${money(income - spent)} ahead.`
      : `Money in was ${money(income)}, so you spent ${money(spent - income)} more than came in.`);
  }
  return out;
}
