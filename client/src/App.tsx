import { useCallback, useEffect, useRef, useState } from "react";
import { TransactionDialog } from "./components/TransactionDialog";
import { api, ApiError, type Card, type Tx } from "./lib/api";
import { insights as findInsights, lead, type Insight } from "./lib/insights";
import { authClient, takeRedirectError } from "./lib/auth-client";
import { merchantKey, monthName, monthView, shiftMonth, today } from "./lib/summary";
import { Activity, type Filters } from "./screens/Activity";
import { Cards } from "./screens/Cards";
import { Home } from "./screens/Home";
import { Settings } from "./screens/Settings";
import { SignIn } from "./screens/SignIn";
import { Welcome } from "./screens/Welcome";
import { Insights } from "./screens/Insights";

const TABS = [
  ["Home", "M4 11l8-7 8 7v9H4zM10 20v-6h4v6"],
  ["Activity", "M4 6h16M4 12h16M4 18h10"],
  ["Insights", "M5 20v-8M12 20V4M19 20v-5"],
  ["Cards", "M3 6h18v12H3zM3 10h18"],
  ["Settings", "M4 7h9M17 7h3M4 17h3M11 17h9M13 5v4M7 15v4"],
] as const;
type Tab = (typeof TABS)[number][0];

const OFFLINE = "You're offline. Outflow will load your purchases once you're connected.";
/** Says "offline" when the phone has no connection, rather than blaming the server. */
const unreachable = (message: string) => (navigator.onLine ? message : OFFLINE);

/** Runs `retry` as soon as the phone is back online. */
function useRetryOnline(retry: () => void) {
  useEffect(() => {
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [retry]);
}

const NO_FILTERS: Filters = { category: "", cardId: "", search: "" };
// Read once, before anything renders, because reading it clears it from the address.
const redirectError = takeRedirectError();

export function App() {
  const { data: session, isPending, error, refetch } = authClient.useSession();
  // An error from connecting Google in Settings comes back to someone still signed in. Any other one belongs on the sign-in screen.
  const sawSignIn = useRef(false);
  // Better Auth reports isPending again on every re-check while signed out: right after sign-up, and whenever the tab
  // regains focus, such as coming back from the email app with a code. Swapping the screen for "Loading…" then would
  // unmount the sign-in form and lose the code step, so the loading and error screens are for the first check only.
  const settled = useRef(false);
  if (session || (!isPending && !error)) settled.current = true;
  useRetryOnline(refetch);
  if (session)
    return (
      <SignedIn
        key={session.user.id}
        user={session.user}
        redirectError={sawSignIn.current ? "" : redirectError}
        onSignedOut={refetch}
      />
    );
  if (isPending && !settled.current)
    return (
      <main className="page">
        <p>Loading…</p>
      </main>
    );
  if (error && !settled.current)
    return (
      <main className="page">
        <p>{unreachable("Could not reach the server.")}</p>
        <button className="btn" onClick={() => refetch()}>
          Try again
        </button>
      </main>
    );
  sawSignIn.current = true;
  return <SignedOut redirectError={redirectError} />;
}

type Entry = "welcome" | "signin" | "signup";
const entryFromHash = (): Entry =>
  location.hash === "#signin" ? "signin" : location.hash === "#signup" ? "signup" : "welcome";

/** The welcome page, then sign-in or sign-up. The address hash keeps the back button and links working. */
function SignedOut({ redirectError }: { redirectError: string }) {
  // A failed Google sign-in comes back here and belongs on the sign-in form.
  const [entry, setEntry] = useState<Entry>(() => (redirectError ? "signin" : entryFromHash()));
  useEffect(() => {
    const onHash = () => setEntry(entryFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = (next: Entry) => {
    location.hash = next === "welcome" ? "" : next;
    setEntry(next);
    window.scrollTo(0, 0);
  };
  if (entry === "welcome") return <Welcome onSignIn={() => go("signin")} onSignUp={() => go("signup")} />;
  return <SignIn key={entry} redirectError={redirectError} startNew={entry === "signup"} onBack={() => go("welcome")} />;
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

  useRetryOnline(reload);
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
        <p>{error ? unreachable(error) : "Loading…"}</p>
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
  const found = findInsights(view, transactions);
  const openTx = transactions.find((t) => t.id === open);
  const go = (next: Tab, nextFilters = NO_FILTERS) => {
    setFilters(nextFilters);
    setTab(next);
    window.scrollTo(0, 0);
  };
  /** Opens what an insight is about: a purchase, or Activity filtered to it. With no target, finds it on Insights. */
  const openInsight = (insight: Insight) => {
    const { category = "", merchant = "", txId } = insight.target ?? {};
    if (txId) return setOpen(txId);
    if (category || merchant) return go("Activity", { ...NO_FILTERS, category, search: merchant && merchantKey(merchant) });
    go("Insights");
    requestAnimationFrame(() => document.getElementById(insight.id)?.scrollIntoView({ block: "center" }));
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
          {tab === "Home" && <Home.Hero view={view} all={transactions} />}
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
            lead={lead(found)}
            onLead={(insight) => openInsight({ ...insight, target: undefined })}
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
            all={transactions}
            cards={cards}
            filters={filters}
            onFilters={setFilters}
            onOpen={setOpen}
          />
        )}
        {tab === "Insights" && (
          <Insights
            view={view}
            all={transactions}
            insights={found}
            onOpen={setOpen}
            onInsight={openInsight}
          />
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
