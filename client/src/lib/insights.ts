import type { Tx } from './api';
import { byCategory, daysIn, isSpending, merchantKey, merchantLabel, money, monthName, repeating, shiftMonth, total, type MonthView } from './summary';

/**
 * One observation about spending. Rules in this file write most of them; advice pasted back from Claude
 * (see `claude.ts`) uses the same shape with `source: 'claude'`.
 */
export type Insight = {
  id: string;
  kind: 'pace' | 'unusual' | 'suggestion' | 'trend';
  /** The sentence itself, with real figures. */
  text: string;
  /** The figures behind it, for checking. */
  evidence: string;
  /** What tapping it opens. */
  target?: { category?: string; merchant?: string; txId?: string };
  /** Size of the effect in cents, used for ranking. */
  effect: number;
  /** Monthly totals, oldest first, for trends. */
  history?: { month: string; cents: number }[];
  source: 'rules' | 'claude';
};

/** Whole dollars, for rounded figures: "$2,300". */
export const dollars = (cents: number) =>
  `${cents < 0 ? '−' : ''}$${Math.round(Math.abs(cents) / 100).toLocaleString('en-CA')}`;

const roundTo = (cents: number, step: number) => Math.round(cents / step) * step;
/** Rounds a projection so it doesn't pretend to be exact. */
const about = (cents: number) => roundTo(cents, cents >= 100_000 ? 1_000 : 100);

const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};

const dayOf = (t: Tx) => Number(t.date.slice(8));
const monthLabel = (month: string) => `${monthName(month, 'short')} ${month.slice(0, 4)}`;
const times = (ratio: number) => `${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1).replace(/\.0$/, '')}×`;

/** Spending grouped by month, for every month from the first transaction on. */
function byMonth(all: Tx[]) {
  const months = new Map<string, Tx[]>();
  for (const t of all.filter(isSpending)) {
    const m = t.date.slice(0, 7);
    months.set(m, [...(months.get(m) ?? []), t]);
  }
  return months;
}

/** The months before `month` that count as history: up to `count` of them, never before the first transaction. */
function historyMonths(all: Tx[], month: string, count: number) {
  const first = all.at(-1)?.date.slice(0, 7);
  if (!first) return [];
  const out: string[] = [];
  for (let m = shiftMonth(month, -1); out.length < count && m >= first; m = shiftMonth(m, -1)) out.unshift(m);
  return out;
}

/** Projected total for the current month, from day 5 on. */
export function pace(v: MonthView) {
  if (!v.isCurrent || v.lastDay < 5) return null;
  const days = daysIn(v.month);
  if (v.lastDay >= days) return null;
  const spent = total(v.spending);
  return { spent, projected: about(Math.round((spent / v.lastDay) * days)), days };
}

function paceInsight(v: MonthView, all: Tx[], months: Map<string, Tx[]>): Insight[] {
  const p = pace(v);
  const lastYear = shiftMonth(v.month, -12);
  const lastYearTotal = months.has(lastYear) ? total(months.get(lastYear)!) : null;
  if (p) {
    const before = total(v.previousSpending);
    const parts = [`${dollars(p.spent)} so far over ${v.lastDay} days`];
    if (v.hasPrevious) parts.push(`${monthName(v.previous, 'short')} ${dollars(before)}`);
    if (lastYearTotal !== null) parts.push(`${monthLabel(lastYear)} ${dollars(lastYearTotal)}`);
    const diff = p.projected - before;
    const compare = v.hasPrevious && Math.abs(diff) >= 1_000
      ? `, ${dollars(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than ${monthName(v.previous)}`
      : '';
    return [{
      id: 'pace', kind: 'pace', source: 'rules',
      text: `On pace for about ${dollars(p.projected)} by ${monthName(v.month)} ${p.days}${compare}.`,
      evidence: parts.join(' · '),
      effect: Math.abs(diff),
    }];
  }
  if (v.isCurrent) return [];
  // A finished month: compare it with a usual month.
  const past = historyMonths(all, v.month, 12).filter((m) => months.has(m));
  if (past.length < 3) return [];
  const usual = median(past.map((m) => total(months.get(m)!)));
  const spent = total(v.spending);
  const diff = spent - usual;
  const parts = [`Usual month ${dollars(usual)} · median of the ${past.length} months before`];
  if (lastYearTotal !== null) parts.push(`${monthLabel(lastYear)} ${dollars(lastYearTotal)}`);
  return [{
    id: 'pace', kind: 'pace', source: 'rules',
    text: Math.abs(diff) < 1_000
      ? `${monthName(v.month)} ended at ${dollars(spent)}, about a usual month.`
      : `${monthName(v.month)} ended at ${dollars(spent)}, ${dollars(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than a usual month.`,
    evidence: parts.join(' · '),
    effect: Math.abs(diff),
  }];
}

function unusual(v: MonthView, all: Tx[], months: Map<string, Tx[]>): Insight[] {
  const out: Insight[] = [];
  const past = historyMonths(all, v.month, 12);
  const upTo = (list: Tx[]) => (v.isCurrent ? list.filter((t) => dayOf(t) <= v.lastDay) : list);
  const point = v.isCurrent ? 'for this point in the month' : 'for a month';

  // Categories well above their own usual level.
  if (past.length >= 3) {
    for (const [category, now] of byCategory(v.spending)) {
      const sums = past.map((m) => total(upTo(months.get(m) ?? []).filter((t) => t.category === category)));
      if (sums.filter(Boolean).length < 2 && now < 10_000) continue;
      const usual = median(sums);
      if (now - usual < 5_000 || now < usual * 1.5) continue;
      out.push({
        id: `unusual-cat-${category}`, kind: 'unusual', source: 'rules',
        text: usual > 0
          ? `${category} is ${times(now / usual)} your usual ${point}.`
          : `${category} is at ${dollars(now)} this month. Usually it's close to nothing.`,
        evidence: `${monthName(v.month, 'short')} ${dollars(now)} · usual ${dollars(usual)} · median of ${past.length} months`,
        target: { category },
        effect: now - usual,
      });
    }
  }

  // Single purchases far above what a merchant usually costs, and big first purchases.
  const enoughHistory = past.length >= 3;
  const byMerchant = new Map<string, Tx[]>();
  for (const t of all.filter(isSpending)) {
    const key = merchantKey(t.merchant);
    byMerchant.set(key, [...(byMerchant.get(key) ?? []), t]);
  }
  // A purchase that is most of an already-flagged category tells the same story twice.
  const flagged = new Map(out.map((i) => [i.target!.category!, i.effect]));
  const flaggedSpend = Object.fromEntries(byCategory(v.spending));
  for (const t of v.spending) {
    if (flagged.has(t.category) && t.amountCents >= flaggedSpend[t.category] * 0.5) continue;
    const others = (byMerchant.get(merchantKey(t.merchant)) ?? []).filter((o) => o.id !== t.id);
    const earlier = others.filter((o) => o.date < t.date);
    if (others.length >= 3) {
      const usual = median(others.map((o) => o.amountCents));
      if (usual > 0 && t.amountCents >= usual * 3 && t.amountCents - usual >= 2_000) {
        out.push({
          id: `unusual-tx-${t.id}`, kind: 'unusual', source: 'rules',
          text: `${dollars(t.amountCents)} at ${merchantLabel(t.merchant)} is about ${times(t.amountCents / usual)} what you usually spend there.`,
          evidence: `Usual there ${dollars(usual)} · ${others.length} other visits`,
          target: { txId: t.id },
          effect: t.amountCents - usual,
        });
      }
    } else if (enoughHistory && !earlier.length && t.amountCents >= 10_000) {
      out.push({
        id: `unusual-new-${t.id}`, kind: 'unusual', source: 'rules',
        text: `First purchase at ${merchantLabel(t.merchant)}: ${dollars(t.amountCents)}.`,
        evidence: `${t.category} · not seen in the ${past.length} months before`,
        target: { txId: t.id },
        effect: t.amountCents,
      });
    }
  }
  return out;
}

function suggestions(v: MonthView, all: Tx[]): Insight[] {
  const out: Insight[] = [];

  // Repeating subscriptions, together.
  const subs = repeating(all).filter((t) => t.category === 'Subscriptions');
  if (subs.length >= 2) {
    const monthly = total(subs);
    out.push({
      id: 'suggest-subs', kind: 'suggestion', source: 'rules',
      text: `${subs.length} subscriptions repeat every month: ${dollars(monthly)} a month, ${dollars(monthly * 12)} a year. Cancelling one you no longer use could save its share of that.`,
      evidence: subs.map((t) => merchantLabel(t.merchant)).join(' · '),
      target: { category: 'Subscriptions' },
      effect: monthly * 12,
    });
  }

  // Repeating charges whose price went up.
  const groups = new Map<string, Tx[]>();
  for (const t of all.filter(isSpending)) {
    const key = merchantKey(t.merchant);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  const recent = shiftMonth(v.month, -1);
  for (const list of groups.values()) {
    if (list.length < 3) continue;
    const [latest, previous, ...older] = list; // newest first
    const months = new Set(list.slice(0, 4).map((t) => t.date.slice(0, 7)));
    if (months.size < Math.min(list.length, 4) || latest.date.slice(0, 7) < recent || latest.date.slice(0, 7) > v.month) continue;
    const steady = [previous, ...older.slice(0, 2)].map((t) => t.amountCents);
    if (Math.max(...steady) > Math.min(...steady) * 1.05) continue;
    const rise = latest.amountCents - previous.amountCents;
    if (rise < 100 || latest.amountCents < previous.amountCents * 1.03) continue;
    out.push({
      id: `suggest-rise-${latest.id}`, kind: 'suggestion', source: 'rules',
      text: `${merchantLabel(latest.merchant)} went up from ${money(previous.amountCents)} to ${money(latest.amountCents)} a month, ${dollars(rise * 12)} more a year. It may be worth checking the plan.`,
      evidence: `Charged ${list.length} times · steady at ${money(previous.amountCents)} before`,
      target: { merchant: latest.merchant },
      effect: rise * 12,
    });
  }

  // Habits: merchants visited often this month.
  const days = daysIn(v.month);
  const visits = new Map<string, Tx[]>();
  for (const t of v.spending) {
    const key = merchantKey(t.merchant);
    visits.set(key, [...(visits.get(key) ?? []), t]);
  }
  for (const list of visits.values()) {
    const rate = v.isCurrent ? (list.length / v.lastDay) * days : list.length;
    if (list.length < 4 || rate < 8 || ['Bills', 'Groceries'].includes(list[0].category)) continue;
    const spent = total(list);
    const monthly = v.isCurrent ? Math.round((spent / v.lastDay) * days) : spent;
    const yearly = monthly * 12;
    out.push({
      id: `suggest-habit-${merchantKey(list[0].merchant)}`, kind: 'suggestion', source: 'rules',
      text: `${merchantLabel(list[0].merchant)}: ${list.length} visits this month, about ${dollars(monthly)} a month. Going half as often would save about ${dollars(yearly / 2)} a year.`,
      evidence: `${dollars(yearly)} a year at this pace · ${dollars(spent / list.length)} a visit on average`,
      target: { merchant: list[0].merchant },
      effect: yearly / 2,
    });
  }
  return out;
}

function trends(v: MonthView, all: Tx[], months: Map<string, Tx[]>): Insight[] {
  const out: Insight[] = [];
  const past = historyMonths(all, v.month, 12);
  if (past.length < 12) return out;
  const recent = past.slice(6);
  const earlier = past.slice(0, 6);
  const categories = new Set(past.flatMap((m) => (months.get(m) ?? []).map((t) => t.category)));
  const sumFor = (m: string, category: string) => total((months.get(m) ?? []).filter((t) => t.category === category));

  for (const category of categories) {
    const a = Math.round(recent.reduce((s, m) => s + sumFor(m, category), 0) / 6);
    const b = Math.round(earlier.reduce((s, m) => s + sumFor(m, category), 0) / 6);
    const change = a - b;
    if (b <= 0 || Math.abs(change) < 3_000 || Math.abs(change) / b < 0.15) continue;
    out.push({
      id: `trend-${category}`, kind: 'trend', source: 'rules',
      text: `${category} has averaged ${dollars(a)} a month over the last 6 months, ${change > 0 ? 'up' : 'down'} from ${dollars(b)}.`,
      evidence: `${Math.round((Math.abs(change) / b) * 100)}% ${change > 0 ? 'higher' : 'lower'} than the 6 months before · ${dollars(Math.abs(change) * 12)} ${change > 0 ? 'more' : 'less'} a year`,
      target: { category },
      effect: Math.abs(change) * 12,
      history: past.map((m) => ({ month: m, cents: sumFor(m, category) })),
    });
  }

  // A finished month against the same month a year before.
  const lastYear = shiftMonth(v.month, -12);
  if (!v.isCurrent && months.has(lastYear)) {
    const now = total(v.spending);
    const then = total(months.get(lastYear)!);
    const diff = now - then;
    if (Math.abs(diff) >= 5_000) {
      out.push({
        id: 'trend-year', kind: 'trend', source: 'rules',
        text: `${monthName(v.month)} cost ${dollars(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than ${monthName(lastYear)} ${lastYear.slice(0, 4)}.`,
        evidence: `${monthLabel(v.month)} ${dollars(now)} · ${monthLabel(lastYear)} ${dollars(then)}`,
        effect: Math.abs(diff),
      });
    }
  }
  return out;
}

/** Every insight for the month in view, biggest effect first within each kind. */
export function insights(v: MonthView, all: Tx[]) {
  const months = byMonth(all);
  const rank = (list: Insight[]) => list.sort((a, b) => b.effect - a.effect);
  return {
    pace: paceInsight(v, all, months),
    unusual: rank(unusual(v, all, months)),
    suggestions: rank(suggestions(v, all)),
    trends: rank(trends(v, all, months)),
  };
}
export type Insights = ReturnType<typeof insights>;

/**
 * The one insight Home leads with: a change, never a standing habit, so the same advice doesn't greet
 * the owner on every visit. Pace is left out because the header already says it.
 */
export function lead(all: Insights): Insight | null {
  // Trends and price rises measure a year; compare everything per month so this month's news can lead.
  const monthly = (i: Insight) => (i.id.startsWith('suggest-rise-') || (i.kind === 'trend' && i.id !== 'trend-year') ? i.effect / 12 : i.effect);
  const candidates = [
    ...all.unusual,
    ...all.trends,
    ...all.suggestions.filter((i) => i.id.startsWith('suggest-rise-')),
  ];
  return candidates.sort((a, b) => monthly(b) - monthly(a))[0] ?? null;
}
