# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Installed on an iPhone's Home Screen and run standalone. The main use is a phone in one hand. Desktop browsers also work.

## Users

One person: the owner, who built it for their own spending. Accounts, invite codes and Google sign-in exist so it could be shared later, but for now nobody else uses it. The app is opened at short, frequent moments: right after a tap, to see that the purchase came in, or while thinking back over a week or month.

## Product Purpose

Outflow records spending across every card the owner has and shows where the money goes. It does two jobs equally:

1. **Awareness:** see purchases as they happen and spot patterns by card, category, merchant and month. There are no budgets, limits or goals.
2. **Accurate record:** every purchase is logged once and correctly, whatever its source, so the log can be trusted for reconciling cards and looking back.

It works when the owner trusts the numbers without double-checking them, and when a glance answers "how much have I spent, and on what?"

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

- Screens: Home, Activity (filterable by category and card), Summary (by month), Cards, Settings, Sign in.
- Stack: React + Vite client (an installable web app); NestJS + Prisma + Postgres server; Better Auth (email/password, optional Google); Zod validation.
- An email that already has a password account can't sign in with Google until it is connected from Settings. Emails aren't verified, so accounts are never linked automatically.
- Wallet capture only covers purchases made after setup, not past ones.
- The notification parsing in `server/src/utils/notification.ts` is a guess based on assumed bank wording. It still needs real examples.
- **Name:** the product is **Outflow**. The manifest, Apple web-app title, `<title>` and README still say "Spending" and are due to be renamed.

## Brand Commitments

- Name: Outflow (decided; rename still to do).
- Voice of the current interface copy: plain, specific, second person, no jargon ("Nothing sent yet", "Could not reach the server.").

## Evidence on Hand

- Real app icons: `client/public/icon-180.png`, `icon-192.png`, `icon-512.png`.
- There are no testimonials, other users, metrics or marketing claims. Nothing should invent them.

## Product Principles

1. **Trust the number.** Accuracy and no duplicates come before features. When the app isn't sure (an unreadable message, an unknown card), it says so plainly rather than guessing silently.
2. **Answer at a glance.** The common question, what did I spend and where, is answered quickly on a phone, one-handed.
3. **Show, don't judge.** It reports spending without budgets, scolding or gamification.
4. **Capture should be invisible.** The best entry is one the owner never typed.
5. **Private by construction.** The data stays on the owner's server, and the app doesn't lean on outside services.
