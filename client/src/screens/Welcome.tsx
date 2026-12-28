import { useMemo, type MouseEvent, type ReactNode } from 'react';
import { InsightNote } from '../components/InsightNote';
import { dollars } from '../lib/insights';
import { money } from '../lib/summary';
import { Home } from './Home';
import { buildExample, type Example } from './welcomeExample';

type Props = { onSignIn: () => void; onSignUp: () => void };

const REPO = 'https://github.com/Chu-rill/Outflow';

/**
 * A link to #signin or #signup. A plain click switches in place (and scrolls to the top); a modified
 * click opens it in a new tab like any link, and it can be long-pressed or copied.
 */
function HashLink({ to, go, className, children }: { to: '#signin' | '#signup'; go: () => void; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go();
  };
  return <a href={to} className={className} onClick={onClick}>{children}</a>;
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

/** What each ledger row says about how its purchase got here, or what the rules noticed. */
function ledger(ex: Example) {
  const { rows, shopping, subscriptions } = ex;
  return [
    { tx: rows.tap, text: 'Logged from an Apple Pay tap, seconds after paying.', small: 'The bank reported it too. Outflow kept one.' },
    { tx: rows.alert, text: 'An online order, read from the bank’s purchase alert.', small: 'No tap needed. Needs iOS 27 or later. Alerts it can’t read wait in Settings › Messages to check.' },
    { tx: rows.csv, text: 'Imported from a bank statement.', small: 'Filed under Groceries by merchant, without typing.' },
    { tx: rows.cash, text: 'Cash, typed in a few taps.', small: 'Everything else arrives on its own.' },
    { tx: rows.shop, text: 'This purchase is behind the Shopping note above.', small: `${money(shopping.share)} of the month’s ${money(shopping.total)}.` },
    { tx: rows.subs, text: `${COUNT[subscriptions.count] ?? subscriptions.count} subscriptions repeat every month.`, small: `${dollars(subscriptions.monthly)} a month, ${dollars(subscriptions.monthly * 12)} a year.` },
  ].sort((a, b) => (a.tx.date < b.tx.date ? 1 : -1));
}

/** "Dec 27": the day a ledger row happened, as a statement prints it. */
const shortDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
};

const STEPS = [
  ['Create account', 'Email and password, or Google.'],
  ['Connect your iPhone', 'Settings › Connect phone gives you a token and four Shortcuts actions to add. One automation covers every card in Wallet.'],
  ['Add Outflow to your Home Screen', 'In Safari, Share › Add to Home Screen. It opens full screen, like an app.'],
  ['Import a CSV for history', 'Optional. Download a statement as CSV from your bank’s website. Your notes get sharper with a few months behind them.'],
] as const;

export function Welcome({ onSignIn, onSignUp }: Props) {
  const example = useMemo(buildExample, []);
  const rows = ledger(example);
  const note = example.lead;

  return (
    <div className="welcome">
      <header className="w-band">
        <div className="page">
          <div className="w-top">
            <span className="w-mark">Outflow</span>
            <div className="w-nav">
              <HashLink to="#signin" go={onSignIn} className="btn ghost">Sign in</HashLink>
            </div>
          </div>
          <div className="w-hero">
            <div>
              <h1>A spending record that writes its own notes.</h1>
              <p className="w-lead">Every card in one ledger, logged as you tap, with plain sentences on what changed and what to try.</p>
              <p className="w-req">Automatic logging needs an iPhone. CSV imports and typed entries work anywhere.</p>
              <div className="actions">
                <HashLink to="#signup" go={onSignUp} className="btn">Create account</HashLink>
              </div>
              <p className="w-credit">Built by <a href="https://github.com/Chu-rill">Chu-rill</a> · <a href={REPO}>Source on GitHub</a></p>
            </div>
            <figure className="w-demo">
              <figcaption>An example month</figcaption>
              <Home.Hero view={example.view} />
              {note && (
                <p className="w-margin w-today">
                  {note.text}
                  <small className="num-run">{note.evidence}</small>
                </p>
              )}
            </figure>
          </div>
        </div>
      </header>

      <main className="page">
        <section className="w-statement" aria-labelledby="w-statement-title">
          <h2 id="w-statement-title">This month, annotated</h2>
          <p className="muted w-example">Same example month</p>
          <ol className="w-ledger">
            {rows.map((r) => (
              <li key={r.tx.id}>
                <div className="tx">
                  <span className="grow"><b>{r.tx.merchant}</b><span className="muted">{shortDay(r.tx.date)} · {r.tx.category} · {r.tx.card?.name ?? 'Cash'}</span></span>
                  <span className="num">{money(r.tx.amountCents)}</span>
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
            <p className="muted w-example">Same example month</p>
            {example.notes.map((n) => <InsightNote key={n.id} insight={n} onOpen={() => {}} />)}
            <p className="w-aside">Pace, unusual months, habits and trends are worked out on your phone. For more, copy a summary into Claude and paste the advice back.</p>
          </section>

          <section aria-labelledby="w-private-title">
            <h2 id="w-private-title">Private by construction</h2>
            <dl className="w-list">
              <div><dt>On this copy</dt><dd>Your purchases are stored on the developer’s server, where the developer can see them, never with a bank-data company. Deleting your account deletes every purchase in it.</dd></div>
              <div><dt>No bank login</dt><dd>Outflow never asks for your banking password. Your phone sends what it sees.</dd></div>
              <div><dt>Nothing sent without you</dt><dd>Claude only sees the summary you choose to copy. It has no names, card numbers or reference codes.</dd></div>
              <div><dt>Or run your own</dt><dd>For data only you can see, run Outflow on your own server with Docker and Postgres. The code is on GitHub. <a href={`${REPO}#deploy`}>How to deploy it</a></dd></div>
            </dl>
          </section>

        </div>

        <section className="w-setup" aria-labelledby="w-setup-title">
          <h2 id="w-setup-title">Set up in four steps</h2>
          <ol className="w-steps">
            {STEPS.map(([title, text], i) => (
              <li key={title}>
                <b>{i === 0 ? <HashLink to="#signup" go={onSignUp} className="w-step-link">{title}</HashLink> : title}</b>
                <span className="muted">{text}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="w-band w-close">
        <div className="page">
          <h2>See where it goes, without typing it in.</h2>
          <div className="actions">
            <HashLink to="#signup" go={onSignUp} className="btn">Create account</HashLink>
            <HashLink to="#signin" go={onSignIn} className="btn ghost">Sign in</HashLink>
          </div>
          <p className="w-fine">
            <a href={REPO}>Source on GitHub</a> · <a href={`${REPO}#deploy`}>Self-hosting guide</a> · Built by <a href="https://github.com/Chu-rill">Chu-rill</a> with React, NestJS and Postgres
          </p>
        </div>
      </footer>
    </div>
  );
}
