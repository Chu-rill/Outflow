import 'dotenv/config';
import { z } from 'zod';

/** Treats a blank line in .env, like GOOGLE_CLIENT_ID=, as not set. */
const optional = z.string().trim().optional().transform((value) => value || undefined);

const isTimeZone = (value: string) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

const schema = z
  .object({
    NODE_ENV: z.string().default('development'),
    DATABASE_URL: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32, 'Must be at least 32 characters. Generate one with: openssl rand -hex 32'),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    // Comma-separated sites allowed to call this server from a browser (CORS) and sign in (Better Auth).
    // BETTER_AUTH_URL is always allowed as well.
    CLIENT_ORIGINS: z
      .string()
      .default('https://outflow-lyart.vercel.app,http://localhost:5173')
      .transform((list) => list.split(',').map((origin) => origin.trim().replace(/\/+$/, '')).filter(Boolean))
      .pipe(z.array(z.url({ protocol: /^https?$/ }))),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    INVITE_CODE: optional.refine((code) => !code || code.length >= 12, 'Must be at least 12 characters, or blank'),
    // Sends sign-up and password-reset codes (see README.md). The address must be on a domain verified in Resend.
    RESEND_API_KEY: optional.refine((key) => !key || key.startsWith('re_'), 'Must be a Resend API key, starting with re_'),
    RESEND_FROM_EMAIL: optional,
    APP_TIME_ZONE: z.string().default('America/Toronto').refine(isTimeZone, 'Must be a time zone such as America/Toronto'),
    PORT: z.coerce.number().int().default(3000),
  })
  .refine((e) => !e.GOOGLE_CLIENT_ID === !e.GOOGLE_CLIENT_SECRET, 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither')
  .refine((e) => !e.RESEND_API_KEY || Boolean(e.RESEND_FROM_EMAIL), 'Set RESEND_FROM_EMAIL, the address codes are sent from')
  // Accounts need an emailed code before they can sign in, so production can't run without a way to send one.
  .refine((e) => e.NODE_ENV !== 'production' || Boolean(e.RESEND_API_KEY), 'Set RESEND_API_KEY: sign-up and password-reset codes are sent by email');

const result = schema.safeParse(process.env);
if (!result.success) throw new Error(`Check your .env file (see .env.example):\n${z.prettifyError(result.error)}`);

export const env = result.data;
/** Every browser origin allowed to call the API and sign in. */
export const clientOrigins = [...new Set([env.BETTER_AUTH_URL.replace(/\/+$/, ''), ...env.CLIENT_ORIGINS])];
export const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID);
