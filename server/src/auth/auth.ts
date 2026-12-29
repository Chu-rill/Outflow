import { prismaAdapter } from '@better-auth/prisma-adapter';
import { betterAuth } from 'better-auth';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { emailOTP } from 'better-auth/plugins';
import { clientOrigins, env, googleEnabled } from '../config/env.js';
import { prisma } from '../database/prisma.service.js';
import { checkPassword, hashPassword } from '../utils/passwords.js';
import { CODE_MINUTES, sendCode } from './mailer.js';
import { passwordProblem } from './password-rules.js';

const DAY = 86_400;

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  basePath: '/api/auth',
  trustedOrigins: clientOrigins,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  advanced: { database: { generateId: () => crypto.randomUUID() } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 12,
    maxPasswordLength: 128,
    // A new email account gets a 6-digit code by email and can't sign in until it's entered.
    requireEmailVerification: true,
    // A new password signs every device out.
    revokeSessionsOnPasswordReset: true,
    // The same hashing as the previous version, so existing passwords keep working.
    password: { hash: hashPassword, verify: ({ password, hash }) => checkPassword(password, hash) },
  },
  emailVerification: {
    // An unconfirmed account that signs in with the right password is sent a fresh code (accounts made before codes
    // existed confirm this way once). The code is only sent after the password checks out.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: CODE_MINUTES * 60,
      allowedAttempts: 5,
      storeOTP: 'hashed',
      // Replaces Better Auth's link email, so confirming an email always means typing the code.
      overrideDefaultEmailVerification: true,
      // Codes never create accounts: that goes through sign-up, with its invite code check.
      disableSignUp: true,
      sendVerificationOTP: ({ email, otp, type }) => sendCode(email, otp, type),
    }),
  ],
  // Signing in by code alone isn't offered, and the older reset path duplicates /email-otp/reset-password.
  disabledPaths: ['/sign-in/email-otp', '/forget-password/email-otp'],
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
      '/email-otp/send-verification-otp': { window: 60, max: 3 },
      '/email-otp/request-password-reset': { window: 60, max: 3 },
      '/email-otp/verify-email': { window: 60, max: 10 },
      '/email-otp/reset-password': { window: 60, max: 10 },
    },
  },
  hooks: {
    // Every route that sets a password: sign-up, reset by code, and changing it in Settings.
    before: createAuthMiddleware(async (ctx) => {
      const body = ctx.body as { password?: unknown; newPassword?: unknown; email?: unknown } | undefined;
      const password = ctx.path === '/change-password' ? body?.newPassword : body?.password;
      if (!['/sign-up/email', '/email-otp/reset-password', '/change-password'].includes(ctx.path) || typeof password !== 'string') return;
      const email = typeof body?.email === 'string' ? body.email : ctx.context.session?.user.email;
      const problem = passwordProblem(password, email);
      if (problem) throw new APIError('BAD_REQUEST', { code: 'WEAK_PASSWORD', message: problem });
    }),
  },
  // Must exist for SignUpHook to be attached.
  databaseHooks: {},
});
