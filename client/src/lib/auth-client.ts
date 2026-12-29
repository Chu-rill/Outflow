import { emailOTPClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';
import { API_BASE } from './config';

// Same domain as this page: /api is forwarded to API_URL by Vite in development and Vercel in production.
export const authClient = createAuthClient({ basePath: `${API_BASE}/auth`, plugins: [emailOTPClient()] });

/** Better Auth's error codes, in this app's words. Anything else shows the server's own message. */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'That email and password don’t match an account.',
  USER_ALREADY_EXISTS: 'There’s already an account with that email. Sign in instead.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'There’s already an account with that email. Sign in instead.',
  INVALID_OTP: 'That code isn’t right. Check the email and try again.',
  OTP_EXPIRED: 'That code has expired. Send a new one.',
  TOO_MANY_ATTEMPTS: 'Too many wrong codes. Send a new one.',
  PASSWORD_TOO_SHORT: 'Use at least 12 characters for your password.',
  PASSWORD_TOO_LONG: 'Use at most 128 characters for your password.',
  INVALID_EMAIL: 'Enter a valid email address.',
};

/** An error from Better Auth, keeping its code so a screen can react to it (EMAIL_NOT_VERIFIED, say). */
export class AuthError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
  }
}

/** Better Auth returns errors instead of throwing them. This turns one into a normal error. */
export function check(result: { error: { message?: string; status?: number; code?: string } | null }) {
  if (!result.error) return;
  const { code, status, message } = result.error;
  if (status === 429) throw new AuthError('Too many attempts. Wait a minute and try again.', code);
  throw new AuthError((code && MESSAGES[code]) || message || 'Something went wrong. Try again.', code);
}

const REDIRECT_ERRORS: Record<string, string> = {
  INVITE_CODE_REQUIRED: 'You need a valid invite code to create an account with Google. Choose Create account and enter it first.',
  account_not_linked: 'That email already has an account with a password. Sign in with the password, then connect Google in Settings.',
  email_does_not_match: 'That Google account uses a different email from this one.',
  account_already_linked_to_different_user: 'That Google account is already connected to another account here.',
  access_denied: 'Google sign-in was cancelled.',
};

/** Reads the error Google sign-in left in the address, once, and tidies the address up. */
export function takeRedirectError() {
  const code = new URLSearchParams(location.search).get('error');
  if (!code) return '';
  history.replaceState(null, '', location.pathname);
  return REDIRECT_ERRORS[code] ?? 'Google sign-in did not work. Try again.';
}
