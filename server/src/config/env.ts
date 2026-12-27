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
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    INVITE_CODE: optional.refine((code) => !code || code.length >= 12, 'Must be at least 12 characters, or blank'),
    APP_TIME_ZONE: z.string().default('America/Toronto').refine(isTimeZone, 'Must be a time zone such as America/Toronto'),
    PORT: z.coerce.number().int().default(3000),
  })
  .refine((e) => !e.GOOGLE_CLIENT_ID === !e.GOOGLE_CLIENT_SECRET, 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither');

const result = schema.safeParse(process.env);
if (!result.success) throw new Error(`Check your .env file (see .env.example):\n${z.prettifyError(result.error)}`);

export const env = result.data;
export const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID);
