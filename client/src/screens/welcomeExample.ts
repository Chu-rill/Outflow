import type { Tx } from '../lib/api';
import { dollars, insights, lead, type Insight } from '../lib/insights';
import { isSpending, merchantKey, monthView, repeating, shiftMonth, today, total, type MonthView } from '../lib/summary';

/**
 * One made-up year of purchases, ending on day 27 of the current month. The welcome page's chart, ledger rows
 * and notes all read from it, and the notes come from the real insight rules, so every figure on the page
 * agrees with every other.
 */

/** The example always shows day 27, so the page looks the same on any day it is opened. */
export const EXAMPLE_DAY = 27;

const NEO = { id: 'neo', name: 'Neo Mastercard' };
const TD = { id: 'td', name: 'TD Visa' };

/** A small seeded generator, so the example is identical on every load. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const TIM_HISTORY = [2, 6, 9, 15, 20, 25];
const TIM_NOW = [1, 2, 4, 6, 8, 9, 13, 15, 16, 20, 22, 23, 25, 27];
const LUNCH_DAYS = [3, 5, 7, 10, 12, 14, 18, 21, 26];
const LUNCH_PLACES = ['Freshii', 'Chipotle', 'A&W'];

export type Example = {
  view: MonthView;
  all: Tx[];
  /** The ledger's purchases, by the story each one tells. */
  rows: Record<'tap' | 'alert' | 'shop' | 'subs' | 'csv' | 'cash', Tx>;
  shopping: { note: string; share: number; total: number };
  subscriptions: { count: number; monthly: number };
  notes: Insight[];
  /** The one note Home would lead with for this month. */
  lead: Insight | null;
};

export function buildExample(): Example {
  const month = today().slice(0, 7);
  const rand = seeded(27);
  const jitter = (cents: number, spread: number) => cents + Math.round((rand() * 2 - 1) * spread);
  const txs: Tx[] = [];
  const add = (date: string, merchant: string, amountCents: number, category: string, card: Tx['card'], source: Tx['source']) => {
    const tx: Tx = { id: `example-${txs.length}`, date, merchant, amountCents, card, source, pending: false, category, note: null };
    txs.push(tx);
    return tx;
  };
  const day = (m: string, d: number) => `${m}-${String(d).padStart(2, '0')}`;

  // Twelve full months of history, then the current month up to day 27.
  for (let k = -12; k <= 0; k++) {
    const m = shiftMonth(month, k);
    const now = k === 0;
    const recent = k >= -6;
    const upTo = (d: number) => !now || d <= EXAMPLE_DAY;

    // Groceries climb in the last six months.
    for (const d of [3, 10, 17, 24]) add(day(m, d), 'Loblaws', jitter(recent ? 21_500 : 15_500, 1_500), 'Groceries', TD, 'CSV');
    if (recent) add(day(m, 13), 'Farmers’ market', now ? 2_300 : jitter(2_300, 600), 'Groceries', null, 'MANUAL');

    // Coffee: a few visits a month, then a lot more this month.
    for (const d of now ? TIM_NOW : TIM_HISTORY) add(day(m, d), 'Tim Hortons', now && d === EXAMPLE_DAY ? 540 : jitter(690, 210), 'Eating out', NEO, 'WALLET');

    // Weekday lunches, up since six months ago.
    LUNCH_DAYS.slice(0, recent ? 9 : 4).filter(upTo).forEach((d, i) =>
      add(day(m, d), LUNCH_PLACES[i % LUNCH_PLACES.length], jitter(1_550, 200), 'Eating out', NEO, 'WALLET'));

    // Two subscriptions, the same price every month.
    add(day(m, 5), 'Netflix', 1_899, 'Subscriptions', NEO, 'CSV');
    add(day(m, 18), 'Spotify', 1_299, 'Subscriptions', NEO, 'CSV');

    // Online shopping: an order or two a month, and one big purchase this month.
    if (now) {
      add(day(m, 11), 'Best Buy', 64_999, 'Shopping', NEO, 'WALLET');
      add(day(m, 19), 'Amazon', 4_218, 'Shopping', NEO, 'NOTIFICATION');
    } else {
      add(day(m, 8), 'Amazon', jitter(4_500, 1_300), 'Shopping', NEO, 'NOTIFICATION');
      if (k % 2) add(day(m, 22), 'Amazon', jitter(3_000, 800), 'Shopping', NEO, 'NOTIFICATION');
    }

    // Fuel twice a month.
    for (const d of [7, 21]) add(day(m, d), 'Shell', jitter(6_000, 800), 'Transport', TD, 'WALLET');
  }

  const all = txs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const base = monthView(all, month);
  const dayOf = (t: Tx) => Number(t.date.slice(8));
  const view: MonthView = { ...base, isCurrent: true, lastDay: EXAMPLE_DAY, previousToDate: base.previousSpending.filter((t) => dayOf(t) <= EXAMPLE_DAY) };
  const found = insights(view, all);

  const current = (merchant: string, d?: number) =>
    view.spending.find((t) => merchantKey(t.merchant) === merchantKey(merchant) && (d === undefined || dayOf(t) === d))!;
  const rows = {
    tap: current('Tim Hortons', EXAMPLE_DAY),
    alert: current('Amazon'),
    shop: current('Best Buy'),
    subs: current('Netflix'),
    csv: current('Loblaws', 24),
    cash: current('Farmers’ market'),
  };

  const shoppingTotal = total(view.spending.filter((t) => t.category === 'Shopping'));
  const subs = repeating(all).filter((t) => t.category === 'Subscriptions' && isSpending(t));

  // The notes are the rules' own output, without a tap target: there is nothing to open on this page.
  const plain = (i: Insight | undefined) => (i ? { ...i, target: undefined } : undefined);
  const trend = plain(found.trends.find((i) => i.id === 'trend-Groceries'));
  const habit = plain(found.suggestions.find((i) => i.id === 'suggest-habit-tim hortons'));

  // Advice from Claude is free text, but it is written from the same figures the summary would carry.
  const lunches = (from: number, to: number) => {
    const list: Tx[] = [];
    for (let k = from; k <= to; k++) list.push(...all.filter((t) => t.date.startsWith(shiftMonth(month, k)) && LUNCH_PLACES.includes(t.merchant)));
    return list;
  };
  const before = lunches(-12, -7);
  const after = lunches(-6, -1);
  const rise = Math.round((total(after) - total(before)) / 6);
  const perLunch = total(after) / after.length;
  const saving = Math.round((perLunch * 2 * 52) / 5_000) * 5_000;
  const claude: Insight = {
    id: 'example-claude', kind: 'suggestion', source: 'claude',
    text: `Eating out is up about ${dollars(rise)} a month over the last six months, mostly weekday lunches. Bringing lunch two days a week could save around ${dollars(saving)} a year.`,
    evidence: 'Advice from Claude, pasted back in',
    effect: 0,
  };

  const unusualShopping = found.unusual.find((i) => i.id === 'unusual-cat-Shopping');
  return {
    view,
    all,
    rows,
    shopping: { note: unusualShopping?.text ?? 'Shopping is well above its usual this month.', share: rows.shop.amountCents, total: shoppingTotal },
    subscriptions: { count: subs.length, monthly: total(subs) },
    notes: [trend, habit, claude].filter((i): i is Insight => !!i),
    lead: lead(found),
  };
}
