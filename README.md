# Spending

A private web app that shows TD and Neo transactions with monthly summaries. Built for one person: there is one password and no sign-up.

- `client/`: React + Vite, installable on an iPhone Home Screen
- `server/`: NestJS + Prisma + Postgres
- `docker-compose.yml`: the database, plus the server when you deploy

## Run it on your computer

Needs Node 22+ and Docker.

```sh
docker compose up -d                 # Postgres on port 5433

cd server
cp .env.example .env                 # fill in the three blanks
npm install
npm run migrate                      # creates the tables
npm run dev                          # http://localhost:3000

cd ../client                         # in a second terminal
npm install
npm run dev                          # http://localhost:5173
```

Open http://localhost:5173, sign in with `APP_PASSWORD`, then import a CSV under Accounts.
Run the server's tests with `npm test` in `server/`.

## Deploy

**Server.** Put a `server/.env` on the machine, set `DB_PASSWORD` in a `.env` beside `docker-compose.yml`
(letters and numbers only, because it goes inside a URL), then:

```sh
docker compose --profile deploy up -d --build
```

It listens on `127.0.0.1:3000` only. Point your reverse proxy or tunnel at that, over HTTPS.
Set `DB_PASSWORD` before the first start: Postgres only reads it when the volume is created.

**Client on Vercel.** Set the root directory to `client/` and replace `YOUR-SERVER-URL` in `client/vercel.json`.
Vercel then forwards `/api` to your server, so the login cookie stays on one domain and no CORS setup is needed.

**On your iPhone.** Open the site in Safari, tap Share, then Add to Home Screen.

## Send Neo purchases automatically (iOS 27 or later)

The iPhone runs a shortcut each time the Neo app sends a notification, and the shortcut posts it to your server.
Deploy the server first, because the phone needs to reach it. Menu names may differ slightly between iOS versions.

1. In the Neo app, turn on push notifications for transactions. In iOS Settings, notifications must show previews,
   and the Neo app must not have "Require Face ID" turned on from its Home Screen menu, or the text is not passed on.
2. In Shortcuts, create a new shortcut, add **Automation > Notification**, and choose the Neo app.
   If it asks, choose **Run Immediately**.
3. Add **Format Date**. Set its input to the Notification's **Date**, the format to **ISO 8601**, and turn on **Include Time**.
4. Add **Get Contents of URL** with `https://YOUR-CLIENT-URL/api/ingest/notification`:
   - Method: **POST**
   - Header: `Authorization` = `Bearer ` followed by your `INGEST_TOKEN`
   - Request body: **JSON**, with text fields `title`, `body` and `date`, set to the Notification's Title,
     the Notification's Body and the formatted date
5. Turn the automation on and make a small purchase.

Test the server without buying anything:

```sh
curl -X POST http://localhost:3000/api/ingest/notification \
  -H "Authorization: Bearer $INGEST_TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"Neo","body":"You spent $4.50 at Tim Hortons","date":"2026-12-26T10:00:00-05:00"}'
```

**Neo's exact wording is a guess in this code.** A money notification it can't read shows up in the app under
Accounts > Notifications to check. Copy its wording into `server/test/notification.test.ts` (change the real details)
and adjust `server/src/notification.ts` until the test passes.

### How duplicates are avoided

Purchases from the phone are marked Unconfirmed. When you import a Neo CSV, a row with the same amount within
5 days confirms the matching purchase instead of adding a second one. If the final amount differs from the
notification, as with tips and gas pre-authorizations, both appear, so open the Unconfirmed one and tap Remove.

## Next

- TD sync through Plaid, encrypting the access token before saving it
- Passkey login in place of the password
- Database backups before this holds data you care about
