/**
 * What the app's own requests start with. The browser only ever sees this path, never the server's address:
 * the Vite proxy in development and middleware.ts on Vercel forward `/api` to API_URL (set in client/.env),
 * so sign-in cookies stay first-party.
 */
export const API_BASE = '/api';
