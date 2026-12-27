import { createAuthClient } from 'better-auth/react';

// No address needed: /api is on the same domain as this page, through Vite in development and Vercel in production.
export const authClient = createAuthClient();

/** Better Auth returns errors instead of throwing them. This turns one into a normal error. */
export function check(result: { error: { message?: string; status?: number } | null }) {
  if (!result.error) return;
  if (result.error.status === 429) throw new Error('Too many attempts. Wait a minute and try again.');
  throw new Error(result.error.message || 'Something went wrong. Try again.');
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
