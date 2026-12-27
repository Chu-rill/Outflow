import { Logger } from '@nestjs/common';
import { Resend } from 'resend';
import { env } from '../config/env.js';
import { codeEmail, type CodePurpose } from './emails/code-email.js';

export type { CodePurpose };

/** How long a code lasts. */
export const CODE_MINUTES = 10;

const logger = new Logger('Mail');
const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;
/** A bare address gets the app's name in front, so inboxes show "Outflow". */
const from = env.RESEND_FROM_EMAIL?.includes('<') ? env.RESEND_FROM_EMAIL : `Outflow <${env.RESEND_FROM_EMAIL}>`;

/**
 * Emails a one-time code through Resend. Without RESEND_API_KEY (allowed only outside production, see env.ts) the code
 * is written to the server log instead, so sign-up can be tried locally.
 */
export async function sendCode(email: string, code: string, purpose: CodePurpose) {
  if (!resend) {
    logger.warn(`No RESEND_API_KEY: the ${purpose} code for ${email} is ${code}`);
    return;
  }
  const message = codeEmail({ code, purpose, email, minutes: CODE_MINUTES, site: env.BETTER_AUTH_URL });
  const { error } = await resend.emails.send({
    from,
    to: email,
    subject: message.subject,
    html: message.html,
    text: message.text,
    // A unique ID stops Gmail threading every code email into one conversation, which hides the newest code.
    headers: { 'X-Entity-Ref-ID': crypto.randomUUID() },
  });
  if (error) {
    // Logged without the code. Better Auth then reports a failure, and the screen offers "Send a new code".
    logger.error(`Couldn't send the ${purpose} email to ${email}: ${error.name}: ${error.message}`);
    throw new Error('The code email could not be sent.');
  }
}
