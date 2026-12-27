import { prismaAdapter } from '@better-auth/prisma-adapter';
import { betterAuth } from 'better-auth';
import { env, googleEnabled } from '../config/env.js';
import { prisma } from '../database/prisma.service.js';
import { checkPassword, hashPassword } from '../utils/passwords.js';

const DAY = 86_400;

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  basePath: '/api/auth',
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  advanced: { database: { generateId: () => crypto.randomUUID() } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    // The same hashing as the previous version, so existing passwords keep working.
    password: { hash: hashPassword, verify: ({ password, hash }) => checkPassword(password, hash) },
  },
  socialProviders: googleEnabled
    ? { google: { clientId: env.GOOGLE_CLIENT_ID!, clientSecret: env.GOOGLE_CLIENT_SECRET!, prompt: 'select_account' } }
    : {},
  account: { encryptOAuthTokens: true },
  session: { expiresIn: 30 * DAY, updateAge: DAY },
  user: { deleteUser: { enabled: true } },
  // On in production by default. These are per IP address.
  rateLimit: {
    customRules: {
      '/sign-in/email': { window: 60, max: 10 },
      '/sign-up/email': { window: 60, max: 5 },
    },
  },
  // Must exist for SignUpHook to be attached.
  databaseHooks: {},
});
