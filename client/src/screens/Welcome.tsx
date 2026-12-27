import { useMemo } from 'react';
import { InsightNote } from '../components/InsightNote';
import type { Tx } from '../lib/api';
import type { Insight } from '../lib/insights';
import { daysIn, monthView, shiftMonth, today, type MonthView } from '../lib/summary';
import { Home } from './Home';

type Props = { onSignIn: () => void; onSignUp: () => void };

/** The example always shows day 27, so the chart and sentence look the same on any day the page is opened. */
const EXAMPLE_DAY = 27;

/** A made-up month, so the real header and chart can show themselves before anyone signs in. */
function exampleMonth(): MonthView {
  const month = today().slice(0, 7);
  const previous = shiftMonth(month, -1);
  const txs: Tx[] = [];
  let n = 0;
  const add = (date: string, cents: number) =>
    txs.push({ id: `example-${n++}`, date, merchant: 'Example', amountCents: cents, card: null, source: 'MANUAL', pending: false, category: 'Other', note: null });
  const fill = (m: string, days: number, scale: number) => {
    for (let d = 1; d <= days; d++) {
      const date = `${m}-${String(d).padStart(2, '0')}`;
      // A weekly grocery run, small purchases most days, and one bigger purchase mid-month.
      if (d % 7 === 3) add(date, Math.round(11_800 * scale));
      if (d % 3 !== 0) add(date, Math.round((1_400 + ((d * 37) % 23) * 160) * scale));
      if (d === 11) add(date, Math.round(24_000 * scale));
    }
  };
  fill(previous, daysIn(previous), 1);
  fill(month, EXAMPLE_DAY, 1.18);
  const all = txs.sort((a, b) => (a.date < b.date ? 1 : -1));
  const view = monthView(all, month);
  const dayOf = (t: Tx) => Number(t.date.slice(8));
  return { ...view, isCurrent: true, lastDay: EXAMPLE_DAY, previousToDate: view.previousSpending.filter((t) => dayOf(t) <= EXAMPLE_DAY) };
}

const ROWS = [
  { id: 'tap', merchant: 'Tim Hortons', detail: 'Eating out · Neo Mastercard', amount: '$5.40',
    text: 'Logged from an Apple Pay tap, seconds after paying.', small: 'The bank reported it too. Outflow kept one.' },
  { id: 'alert', merchant: 'Amazon', detail: 'Shopping · Neo Mastercard', amount: '$42.18',
    text: 'An online order, read from the bank’s purchase alert.', small: 'No tap needed.' },
  { id: 'shop', merchant: 'Best Buy', detail: 'Shopping · Neo Mastercard', amount: '$649.99',
    text: 'Shopping is about 9× its usual this month.', small: 'Most of it is one purchase.' },
  { id: 'subs', merchant: 'Netflix', detail: 'Subscriptions · Neo Mastercard', amount: '$18.99',
    text: 'Two subscriptions repeat every month.', small: '$39 a month, $468 a year.' },
  { id: 'csv', merchant: 'Loblaws', detail: 'Groceries · TD Visa', amount: '$84.12',
    text: 'Imported from a bank statement.', small: 'Filed under Groceries by merchant, without typing.' },
  { id: 'cash', merchant: 'Farmers’ market', detail: 'Groceries · Cash', amount: '$23.00',
    text: 'Cash, typed in a few taps.', small: 'Everything else arrives on its own.' },
];

const NOTES: Insight[] = [
  {
    id: 'example-trend', kind: 'trend', source: 'rules',
    text: 'Groceries has averaged $909 a month over the last 6 months, up from $668.',
    evidence: '36% higher than the 6 months before · $2,900 a year',
    effect: 0,
    history: [612, 640, 598, 702, 655, 701, 880, 930, 905, 890, 912, 935].map((c, i) => ({ month: shiftMonth(today().slice(0, 7), i - 12), cents: c * 100 })),
  },
  {
    id: 'example-habit', kind: 'suggestion', source: 'rules',
    text: 'Tim Hortons: 14 visits this month, about $118 a month. Going half as often would save about $709 a year.',
    evidence: '$1,419 a year at this pace · $7 a visit on average',
    effect: 0,
  },
  {
    id: 'example-claude', kind: 'suggestion', source: 'claude',
    text: 'Eating out rose about $180 a month since the summer, mostly weekday lunches. Bringing lunch two days a week could save around $1,000 a year.',
    evidence: 'Advice from Claude, pasted back in',
    effect: 0,
  },
];

const STEPS = [
  ['Create an account', 'Email and password, or Google.'],
  ['Connect your iPhone', 'Settings › Connect phone gives you the token and the Shortcut steps.'],
  ['Add Outflow to your Home Screen', 'In Safari, Share › Add to Home Screen. It opens full screen, like an app.'],
  ['Import a CSV for history', 'Optional. Your notes get sharper with a few months behind them.'],
] as const;

export function Welcome({ onSignIn, onSignUp }: Props) {
  const view = useMemo(exampleMonth, []);
  const buttons = (
    <div className="actions">
      <button className="btn" onClick={onSignUp}>Create account</button>
      <button className="btn ghost" onClick={onSignIn}>Sign in</button>
    </div>
  );

  return (
    <div className="welcome">
      <header className="w-band">
        <div className="page">
          <div className="w-top">
            <span className="w-mark">Outflow</span>
            <div className="w-nav">
              <button className="btn ghost" onClick={onSignIn}>Sign in</button>
            </div>
          </div>
          <div className="w-hero">
            <div>
              <h1>A spending record that writes its own notes.</h1>
              <p className="w-lead">Every card in one ledger, logged as you tap, with plain sentences on what changed and what to try.</p>
              {buttons}
            </div>
            <figure className="w-demo">
              <Home.Hero view={view} />
              <figcaption>Sample figures</figcaption>
              <p className="w-axis-note">Sample month, shown on day 27</p>
            </figure>
          </div>
        </div>
      </header>

      <main className="page">
        <section className="w-statement" aria-labelledby="w-statement-title">
          <h2 id="w-statement-title">This month, annotated</h2>
          <p className="muted w-example">Sample month: example figures.</p>
          <ol className="w-ledger">
            {ROWS.map((r) => (
              <li key={r.id}>
                <div className="tx">
                  <span className="grow"><b>{r.merchant}</b><span className="muted">{r.detail}</span></span>
                  <span className="num">{r.amount}</span>
                </div>
                <p className="w-margin">
                  {r.text}
                  <small>{r.small}</small>
                </p>
              </li>
            ))}
          </ol>
        </section>

        <div className="cols w-cols">
          <section aria-labelledby="w-notes-title">
            <h2 id="w-notes-title">Notes worth reading</h2>
            <p className="muted w-example">Sample notes: example figures.</p>
            {NOTES.map((n) => <InsightNote key={n.id} insight={n} onOpen={() => {}} />)}
            <p className="w-aside">Pace, unusual months, habits and trends are worked out on your phone. For more, copy a summary into Claude and paste the advice back.</p>
          </section>

          <div className="w-stack">
          <section aria-labelledby="w-private-title">
            <h2 id="w-private-title">Private by construction</h2>
            <dl className="w-list">
              <div><dt>Your server</dt><dd>Purchases are stored in your own database, not a bank-data company’s.</dd></div>
              <div><dt>No bank login</dt><dd>Outflow never asks for your banking password. Your phone sends what it sees.</dd></div>
              <div><dt>Nothing sent without you</dt><dd>Claude only sees the summary you choose to copy. It has no names, card numbers or reference codes.</dd></div>
            </dl>
          </section>

          <section aria-labelledby="w-setup-title">
            <h2 id="w-setup-title">Set up in four steps</h2>
            <ol className="w-steps">
              {STEPS.map(([title, text]) => (
                <li key={title}><b>{title}</b><span className="muted">{text}</span></li>
              ))}
            </ol>
          </section>
          </div>
        </div>
      </main>

      <footer className="w-band w-close">
        <div className="page">
          <h2>See where it goes, without typing it in.</h2>
          {buttons}
          <p className="w-fine">Outflow · Figures on this page are examples.</p>
        </div>
      </footer>
    </div>
  );
}
