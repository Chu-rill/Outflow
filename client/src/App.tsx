import { useCallback, useEffect, useRef, useState } from "react";
import { TransactionDialog } from "./components/TransactionDialog";
import { api, ApiError, type Card, type Tx } from "./lib/api";
import { authClient, takeRedirectError } from "./lib/auth-client";
import { monthName, monthView, shiftMonth, today } from "./lib/summary";
import { Activity, type Filters } from "./screens/Activity";
import { Cards } from "./screens/Cards";
import { Home } from "./screens/Home";
import { Settings } from "./screens/Settings";
import { SignIn } from "./screens/SignIn";
import { Summary } from "./screens/Summary";

const TABS = [
  ["Home", "M4 11l8-7 8 7v9H4zM10 20v-6h4v6"],
  ["Activity", "M4 6h16M4 12h16M4 18h10"],
  ["Summary", "M5 20v-8M12 20V4M19 20v-5"],
  ["Cards", "M3 6h18v12H3zM3 10h18"],
  ["Settings", "M4 7h9M17 7h3M4 17h3M11 17h9M13 5v4M7 15v4"],
] as const;
type Tab = (typeof TABS)[number][0];

const NO_FILTERS: Filters = { category: "", cardId: "" };
// Read once, before anything renders, because reading it clears it from the address.
const redirectError = takeRedirectError();

export function App() {
  const { data: session, isPending, error, refetch } = authClient.useSession();
  // An error from connecting Google in Settings comes back to someone still signed in. Any other one belongs on the sign-in screen.
  const sawSignIn = useRef(false);
  if (session)
    return (
      <SignedIn
        key={session.user.id}
        user={session.user}
        redirectError={sawSignIn.current ? "" : redirectError}
        onSignedOut={refetch}
      />
    );
  if (isPending)
    return (
      <main className="page">
        <p>Loading…</p>
      </main>
    );
  if (error)
    return (
      <main className="page">
        <p>Could not reach the server.</p>
        <button className="btn" onClick={() => refetch()}>
          Try again
        </button>
      </main>
    );
  sawSignIn.current = true;
  return <SignIn redirectError={redirectError} />;
}

type SignedInProps = {
  user: { name: string; email: string };
  redirectError: string;
  onSignedOut: () => void;
};

function SignedIn({ user, redirectError, onSignedOut }: SignedInProps) {
  const [data, setData] = useState<{
    transactions: Tx[];
    cards: Card[];
  } | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>(redirectError ? "Settings" : "Home");
  const [month, setMonth] = useState(today().slice(0, 7));
  const [filters, setFilters] = useState(NO_FILTERS);
  /** A transaction id, 'new' while adding one, or null when closed. */
  const [open, setOpen] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [transactions, cards] = await Promise.all([
        api.transactions(),
        api.cards(),
      ]);
      setData({ transactions, cards });
      setError("");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onSignedOut();
      else setError((e as Error).message);
    }
  }, [onSignedOut]);

  useEffect(() => {
    reload();
    // New purchases arrive while the app is in the background, so refresh when it comes back.
    const onVisible = () => document.visibilityState === "visible" && reload();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  if (!data) {
    return (
      <main className="page">
        <p>{error || "Loading…"}</p>
        {error && (
          <button className="btn" onClick={reload}>
            Try again
          </button>
        )}
      </main>
    );
  }

  const { transactions, cards } = data;
  const thisMonth = today().slice(0, 7);
  const firstMonth = transactions.at(-1)?.date.slice(0, 7) ?? thisMonth;
  const view = monthView(transactions, month);
  const openTx = transactions.find((t) => t.id === open);
  const go = (next: Tab, nextFilters = NO_FILTERS) => {
    setFilters(nextFilters);
    setTab(next);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <header>
        <div className="page">
          <div className="months">
            <button
              aria-label="Previous month"
              disabled={month <= firstMonth}
              onClick={() => setMonth(shiftMonth(month, -1))}
            >
              ‹
            </button>
            <h1>
              {monthName(month)} {month.slice(0, 4)}
            </h1>
            <button
              aria-label="Next month"
              disabled={month >= thisMonth}
              onClick={() => setMonth(shiftMonth(month, 1))}
            >
              ›
            </button>
          </div>
          {tab === "Home" && <Home.Hero view={view} />}
        </div>
      </header>
      <main className="page">
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {tab === "Home" && (
          <Home
            view={view}
            empty={!transactions.length}
            onOpen={setOpen}
            onAdd={() => setOpen("new")}
            onImport={() => go("Cards")}
            onCategory={(category) =>
              go("Activity", { ...NO_FILTERS, category })
            }
          />
        )}
        {tab === "Activity" && (
          <Activity
            view={view}
            cards={cards}
            filters={filters}
            onFilters={setFilters}
            onOpen={setOpen}
          />
        )}
        {tab === "Summary" && (
          <Summary view={view} all={transactions} onOpen={setOpen} />
        )}
        {tab === "Cards" && (
          <Cards
            cards={cards}
            view={view}
            onChange={reload}
            onShow={(cardId) => go("Activity", { ...NO_FILTERS, cardId })}
          />
        )}
        {tab === "Settings" && (
          <Settings
            user={user}
            redirectError={redirectError}
            onSignedOut={onSignedOut}
          />
        )}
      </main>
      {tab !== "Settings" && (
        <button
          className="add"
          aria-label="Add a transaction"
          onClick={() => setOpen("new")}
        >
          +
        </button>
      )}
      <nav aria-label="Main">
        {TABS.map(([name, path]) => (
          <button
            key={name}
            aria-current={name === tab ? "page" : undefined}
            onClick={() => go(name)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={path} />
            </svg>
            {name}
          </button>
        ))}
      </nav>
      {(openTx || open === "new") && (
        <TransactionDialog
          key={open}
          tx={openTx}
          cards={cards}
          onChange={reload}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
