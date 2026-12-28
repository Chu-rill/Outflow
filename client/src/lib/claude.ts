import type { Tx } from './api';
import { dollars, pace, type Insight, type Insights } from './insights';
import { byCategory, daysIn, isSpending, merchantKey, merchantLabel, monthName, repeating, shiftMonth, total, type MonthView } from './summary';

const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
};

/**
 * The text the owner copies into Claude. It carries totals, usual levels and merchant names, and nothing
 * that identifies the owner or a card: no name, email, card names or numbers, and no individual dates.
 */
export function claudeSummary(v: MonthView, all: Tx[], found: Insights): string {
  const name = `${monthName(v.month)} ${v.month.slice(0, 4)}`;
  const spending = all.filter(isSpending);
  const first = all.at(-1)?.date.slice(0, 7) ?? v.month;
  const past: string[] = [];
  for (let m = shiftMonth(v.month, -1); past.length < 12 && m >= first; m = shiftMonth(m, -1)) past.push(m);
  const upTo = (t: Tx) => !v.isCurrent || Number(t.date.slice(8)) <= v.lastDay;
  const inMonth = (m: string) => spending.filter((t) => t.date.startsWith(m));
  const lines: string[] = [];

  lines.push(`My spending for ${name}, in Canadian dollars. Purchases only: income and transfers between my own accounts are left out.`);
  lines.push('');
  const spent = total(v.spending);
  const p = pace(v);
  lines.push(v.isCurrent
    ? `So far: ${dollars(spent)} over ${v.lastDay} of ${daysIn(v.month)} days${p ? `, on pace for about ${dollars(p.projected)}` : ''}.`
    : `Total: ${dollars(spent)}.`);
  if (past.length) {
    const totals = past.map((m) => total(inMonth(m)));
    lines.push(`A usual month (median of the last ${past.length}): ${dollars(median(totals))}. Last month: ${dollars(totals[0])}.`);
  }
  const income = -total(v.inMonth.filter((t) => t.category === 'Income'));
  if (income > 0) lines.push(`Money in this month: ${dollars(income)}.`);

  lines.push('', `By category${v.isCurrent ? ', so far this month' : ''}, with my usual amount${v.isCurrent ? ' by the same day' : ''} (median of past months):`);
  const categories = new Set([...byCategory(v.spending).map(([c]) => c), ...past.flatMap((m) => inMonth(m).map((t) => t.category))]);
  const rows = [...categories].map((c) => {
    const now = total(v.spending.filter((t) => t.category === c));
    const usual = median(past.map((m) => total(inMonth(m).filter((t) => t.category === c && upTo(t)))));
    return { c, now, usual };
  }).filter((r) => r.now || r.usual).sort((a, b) => b.now - a.now);
  for (const r of rows) lines.push(`- ${r.c}: ${dollars(r.now)} (usual ${dollars(r.usual)})`);

  const merchants = new Map<string, { label: string; count: number; cents: number }>();
  for (const t of v.spending) {
    const key = merchantKey(t.merchant);
    const m = merchants.get(key) ?? { label: merchantLabel(t.merchant), count: 0, cents: 0 };
    merchants.set(key, { ...m, count: m.count + 1, cents: m.cents + t.amountCents });
  }
  const top = [...merchants.values()].sort((a, b) => b.cents - a.cents).slice(0, 10);
  if (top.length) {
    lines.push('', 'Top places this month:');
    for (const m of top) lines.push(`- ${m.label}: ${dollars(m.cents)} over ${m.count} ${m.count === 1 ? 'visit' : 'visits'}`);
  }

  const charges = repeating(all);
  if (charges.length) {
    lines.push('', 'Repeating monthly charges:');
    for (const t of charges) lines.push(`- ${merchantLabel(t.merchant)} (${t.category}): ${dollars(t.amountCents)}`);
  }

  const noticed = [...found.unusual, ...found.trends, ...found.suggestions].map((i) => i.text);
  if (noticed.length) {
    lines.push('', 'What my app already noticed:');
    for (const n of noticed.slice(0, 8)) lines.push(`- ${n.replace(/\s*\*{2,}\S*/g, '').replace(/\b(?=[a-z]*\d)(?=\d*[a-z])[a-z\d]{5,}\b/gi, '').replace(/\s+/g, ' ')}`);
  }

  lines.push(
    '',
    'Please give me 3 to 6 pieces of advice on spending better. Each one should:',
    '- be one or two sentences on its own line, starting with "- "',
    '- use my real figures, and say roughly how much it could save per month or per year',
    '- suggest something specific to try, not a budget, and without judging me',
    'Go beyond what my app already noticed where you can. No introduction or sign-off, just the list.',
  );
  return lines.join('\n');
}

/** Turns a pasted reply into one note per line, dropping bullets, numbering and bold markers. */
export function adviceNotes(text: string, month: string): Insight[] {
  return text
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').replace(/\*\*|__/g, '').trim())
    .filter((line) => line.length > 1)
    .map((line, i) => ({
      id: `claude-${month}-${i}`, kind: 'suggestion', source: 'claude', text: line, evidence: '', effect: 0,
    }));
}
