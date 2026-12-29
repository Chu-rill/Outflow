# Outflow

A private web app that tracks spending across cards: Apple Pay taps, bank CSVs and entries you type in. Each person has their own account.

- `client/`: React + Vite, installable on an iPhone Home Screen
- `server/`: NestJS + Prisma + Postgres, with Better Auth for sign-in and Zod for validation

## Run it on your computer

Needs Node 22+ and Docker.

```sh
docker compose up -d                 # Postgres on port 5433

cd server
cp .env.example .env                 # then fill it in, see below
npm install
npm run migrate                      # creates or updates the tables
npm run dev                          # http://localhost:3000

cd ../client                         # in a second terminal
npm install
npm run dev                          # http://localhost:5173, open this one
```

Run the server's tests with `npm test` in `server/`.

### `server/.env`

| Name | What to put |
|---|---|
| `DATABASE_URL` | Keep the example's value for local use |
| `BETTER_AUTH_SECRET` | The output of `openssl rand -hex 32` |
| `BETTER_AUTH_URL` | The address you open in the browser: `http://localhost:5173`, or your real site once deployed |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | From Google, below. Blank hides the Google button |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Sends sign-up and password-reset codes through Resend, below. Blank in development prints codes in the server log. Required in production |
| `INVITE_CODE` | 12+ characters people need to create an account. Blank lets anyone sign up |
| `APP_TIME_ZONE` | Decides which day a purchase falls on |

### Google sign-in

1. In [Google Cloud Console](https://console.cloud.google.com), create a project and fill in the OAuth consent screen.
   While it is in testing, add yourself and anyone else as test users.
2. Go to APIs & Services > Credentials > Create Credentials > OAuth client ID, and choose **Web application**.
3. Add these **Authorized redirect URIs**:
   - `http://localhost:5173/api/auth/callback/google`
   - `https://YOUR-SITE/api/auth/callback/google`
4. Copy the client ID and secret into `.env` and restart the server.

The address uses the client's domain, not port 3000, because the client forwards `/api` to the server.
A `redirect_uri_mismatch` error means one of these doesn't exactly match `BETTER_AUTH_URL` plus `/api/auth/callback/google`.

If an email already has a password account, "Continue with Google" is refused for it. Sign in with the password,
then use Settings > Connect Google. Accounts made before email codes existed weren't confirmed, so joining them
automatically could hand someone else's Google sign-in an account registered under that address.

### Email codes

A new email account gets a 6-digit code by email and can't sign in until it's entered. An existing account that
was never confirmed is sent a code the next time it signs in with the right password. "Forgot your password?" sends a
code too; setting the new password confirms the email and signs out every other device. Codes last 10 minutes,
allow 5 wrong tries, are stored hashed, and a new one can be requested every 30 seconds. Google accounts are already
confirmed by Google and never need one.

They're sent through [Resend](https://resend.com):

1. Add your domain under Domains and create the DNS records Resend lists (SPF, DKIM, and ideally DMARC).
   Wait until it shows **Verified**; until then Resend only delivers to your own Resend login address.
2. Create an API key with **Sending access** only, and put it in `RESEND_API_KEY`.
3. Set `RESEND_FROM_EMAIL` to an address on that domain, such as `outflow@your-domain.com`. A bare address is sent
   as `Outflow <address>`; give the full `Name <address>` form to choose the name yourself.
4. In the domain's settings, turn off click and open tracking: the email has no links, and tracking adds nothing.

The email's design is in `server/src/auth/emails/code-email.ts`: one template with wording for each purpose, built
from tables and inline styles so it looks the same in Gmail, Apple Mail and Outlook, with a plain-text copy. If
sending fails, the server logs Resend's reason (never the code) and the screen offers to send a new code.

Passwords need 12 to 128 characters, can't be one character repeated, and can't contain the part of the email
before the @. The server checks this on sign-up, reset and password change, and the form shows the same checklist.

## Upgrading from an earlier version

1. Back up: `docker compose exec db pg_dump -U spend spend > backup.sql`
2. Replace `client/` and `server/`, but keep a copy of your old `.env`.
3. In `.env`, rename `SESSION_SECRET` to `BETTER_AUTH_SECRET`, add `BETTER_AUTH_URL`, and remove `APP_PASSWORD` and `INGEST_TOKEN` if they are there.
4. `npm install` and `npm run migrate` in `server/`, and `npm install` in `client/`.

Coming from the version with email accounts: your password, transactions, cards and phone tokens keep working. Sign in again.
Coming from the first version, with one shared password: **create your account before anyone else**, because the first new account takes over the old transactions.

## Deploy

**Server.** Put `server/.env` on the machine and set `DB_PASSWORD` in a `.env` beside `docker-compose.yml` before the first start
(letters and numbers only). Set `BETTER_AUTH_URL` to the client's address, then:

```sh
docker compose --profile deploy up -d --build
```

It listens on `127.0.0.1:3000` only. Point your reverse proxy or tunnel at that, over HTTPS.

**Client.** The server's address lives in one place: `API_URL` in `client/.env`, with no `VITE_` prefix so it never reaches the browser (copy `client/.env.example`).
The app calls `/api` on its own domain and that gets forwarded to `API_URL`: by Vite in development and by
`client/middleware.ts` on Vercel, so cookies stay on one domain and no CORS setup is needed.

**Client on Vercel.** Set the root directory to `client/` and add `API_URL` under Project Settings > Environment Variables.

**On your iPhone.** Open the site in Safari, tap Share, then Add to Home Screen.

## Connect Apple Wallet

In the app, go to **Settings > Connect phone**. It gives you the token, the address and the steps for the shortcut.
Every card in Wallet works with the one shortcut, and a card the app hasn't seen is added by itself.
It catches Apple Pay taps from now on, not past purchases.

**Online purchases (iOS 27 or later).** Make a second shortcut with the Notification trigger and your bank's app.
Send `title`, `body`, `date` and `card` to `/api/ingest/notification` with the same Authorization header. Type the card's name as
fixed text, matching one of its "Phone names" under Cards > Edit. If both shortcuts report a purchase within 10 minutes, it is saved once.
The bank wording in `server/src/utils/notification.ts` is a guess: put real examples in `server/test/notification.test.ts` and adjust it.
Anything unreadable shows up under Settings > Messages to check.

Test it without buying anything:

```sh
curl -X POST http://localhost:3000/api/ingest/wallet \
  -H "Authorization: Bearer sp_..." -H "Content-Type: application/json" \
  -d '{"card":"Neo Mastercard","merchant":"Tim Hortons","amount":"$5.40","date":"2026-12-26T10:00:00-05:00"}'
```

## How the server is organized

```
server/src/
  controllers/    routes: check the input, call a service, return the result
  services/       the rules: what is allowed and what happens
  repositories/   the only files that query the database
  schemas/        Zod schemas, and the types that come from them
  utils/          small functions with no database access: CSV, dates, money, matching
  auth/           Better Auth setup and the invite code check
  config/env.ts   checks .env at startup
  database/       the Prisma client
```

A request goes controller > service > repository. Every route needs a signed-in user unless it is marked `@AllowAnonymous()`.
Only `settings` and `ingest` are, and `ingest` checks the phone's token instead.

## API

Paths start with `/api`. Amounts you send are dollars. Amounts you get back are `amountCents`: positive is money out, negative is money in.

| Request | Body |
|---|---|
| `/auth/*` | Handled by Better Auth |
| `GET /transactions` | Optional `?month=2026-12&cardId=` |
| `POST /transactions` | `amount, merchant`, optional `direction` ("out" or "in"), `date, cardId, category, note` |
| `PATCH`, `DELETE /transactions/:id` | Any of the above. Bank rows allow only `category` and `note` |
| `GET`, `POST /cards` | `name` |
| `PATCH`, `DELETE /cards/:id` | `name` |
| `POST /cards/:id/merge` | `intoId` |
| `POST /imports/preview`, `POST /imports` | `csv, flip`, plus `cardId` to save |
| `GET`, `PUT /categories` | `merchant, category` |
| `GET`, `POST /phones`, `DELETE /phones/:id` | `name` |
| `GET /notices`, `DELETE /notices/:id` | |
| `POST /ingest/wallet` | `card, merchant, amount, date` |
| `POST /ingest/notification` | `card, title, body, date` |

## Before you invite people

- There is no "forgot password" or email verification yet. Both need an email service connected to Better Auth.
- As the host, you can read everyone's transactions in the database. Tell them that.
- Set up automatic, encrypted database backups.
