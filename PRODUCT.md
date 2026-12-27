# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Installed on an iPhone's Home Screen and run standalone. The main use is a phone in one hand. Desktop browsers also work.

## Users

The owner built it for their own spending and is its main user. It is also a portfolio piece: the public welcome page is aimed at people seeing what was built (recruiters, other developers), and sign-up is open to anyone. No invite code is required, so leave `INVITE_CODE` blank in production. The app is opened at short, frequent moments: right after a tap, to see that the purchase came in, or while thinking back over a week or month.

## Product Purpose

Outflow records spending across every card the owner has and shows where the money goes. It does two jobs equally:

1. **Awareness and insight:** see purchases as they happen, with plenty of data on every screen, and get insight and advice on how to spend better, based on the owner's own patterns by card, category, merchant and month. There are no budgets, limits or goals.
2. **Accurate record:** every purchase is logged once and correctly, whatever its source, so the log can be trusted for reconciling cards and looking back.

It works when the owner trusts the numbers without double-checking them, when a glance answers "how much have I spent, and on what?", and when the app points out something worth changing.

## Positioning

Purchases arrive without manual entry. An iOS Shortcut sends each Apple Pay tap as it happens, a second shortcut reads bank notifications for online purchases, and CSV imports fill in history. Duplicates from more than one source are merged. It is private and self-hosted, with no bank aggregator and no third party holding the data.

## Operating Context

- Sources: Apple Wallet taps (`WALLET`), bank-app notifications (`NOTIFICATION`, iOS 27+), bank CSV imports (`CSV`), typed entries (`MANUAL`).
- Phones connect in Settings > Connect phone, with a per-phone bearer token (only its hash is stored).
- Cards are created automatically the first time Wallet reports them. Each card keeps "Phone names" (aliases), so renaming a card doesn't break matching.
- Categories can be set per merchant (applies to every purchase from it) or per purchase.
- Notifications that can't be parsed go to Settings > Messages for review.
- Money is Canadian dollars, formatted `en-CA`. `APP_TIME_ZONE` decides which day a purchase falls on.

## Capabilities and Constraints

- Insights are rule-based and calculated in the client (`client/src/lib/insights.ts`, `summary.ts`): month-end pace, categories and purchases well above their usual level, suggestions (repeating subscriptions, price rises, frequent-visit habits, with the yearly saving) and 6-month trends. Home leads with the one biggest change. Insights can't be hidden, by choice.
- Advice from Claude works without the API (the owner has Claude Pro only, no API budget): Insights > "Copy for Claude" copies a month summary (totals, usual levels, category and merchant figures, no name, card names or numbers, or bank reference codes), the owner pastes it into the Claude app, and pastes the reply back. It is stored per month (`Advice` table, `/api/advice/:month`) and shown as notes marked as from Claude. The app never contacts Claude itself. Using a claude.ai login from code is ruled out (against the terms).
- The owner has more than a year of history, so 12-month baselines and same-month-last-year comparisons are possible.
- Screens: Home, Activity (filterable by category, card and merchant search), Insights (by month), Cards, Settings, Sign in.
- Stack: React + Vite client (an installable web app); NestJS + Prisma + Postgres server; Better Auth (email/password, optional Google); Zod validation.
- An email that already has a password account can't sign in with Google until it is connected from Settings. Emails aren't verified, so accounts are never linked automatically.
- A service worker (`client/public/sw.js`, production builds only) saves the app shell and fonts so the app opens fast and shows an offline message. Purchases and sign-in (`/api`) are never cached, so nothing can be seen without a connection.
- Wallet capture only covers purchases made after setup, not past ones.
- The notification parsing in `server/src/utils/notification.ts` is a guess based on assumed bank wording. It still needs real examples.
- **Name:** the product is **Outflow**, in the manifest, Apple web-app title, `<title>`, sign-in screen and README.

## Brand Commitments

- Name: Outflow.
- Voice of the current interface copy: plain, specific, second person, no jargon ("Nothing sent yet", "Could not reach the server.").

## Evidence on Hand

- Real app icons: `client/public/icon-180.png`, `icon-192.png`, `icon-512.png`.
- There are no testimonials, other users, metrics or marketing claims. Nothing should invent them.

## Product Principles

1. **Trust the number.** Accuracy and no duplicates come before features. When the app isn't sure (an unreadable message, an unknown card), it says so plainly rather than guessing silently.
2. **Answer at a glance.** The common question, what did I spend and where, is answered quickly on a phone, one-handed.
3. **Advise, don't scold.** Show plenty of data, then say what it means and suggest what to try, based on the owner's own figures. No budgets, guilt or gamification.
4. **Capture should be invisible.** The best entry is one the owner never typed.
5. **Private by construction.** The data stays on the owner's server, and the app doesn't lean on outside services.
