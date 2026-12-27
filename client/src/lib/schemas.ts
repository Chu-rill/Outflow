import { z } from 'zod';
import { CATEGORIES } from './summary';

export const signInSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

/**
 * The password rules, as a checklist the form shows while typing. The server enforces the same ones
 * (minPasswordLength in server/src/auth/auth.ts, and server/src/auth/password-rules.ts).
 */
export function passwordRules(password: string, email: string) {
  const name = email.split('@')[0]?.toLowerCase() ?? '';
  return [
    { ok: password.length >= 12 && password.length <= 128, text: password.length > 128 ? 'At most 128 characters' : 'At least 12 characters' },
    { ok: password.length > 0 && !/^(.)\1*$/su.test(password), text: 'Not one character repeated' },
    { ok: password.length > 0 && !(name.length >= 4 && password.toLowerCase().includes(name)), text: 'Doesn’t contain your email' },
  ];
}

const newPassword = <T extends { password: string; email: string }>(schema: z.ZodType<T>) =>
  schema.superRefine((value, ctx) => {
    const broken = passwordRules(value.password, value.email).find((rule) => !rule.ok);
    if (broken) ctx.addIssue({ code: 'custom', path: ['password'], message: `Your password needs: ${broken.text.toLowerCase()}.` });
  });

export const signUpSchema = newPassword(z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
  email: z.email('Enter a valid email address.'),
  password: z.string(),
  inviteCode: z.string().trim(),
}));

export const emailSchema = z.email('Enter a valid email address.');

export const codeSchema = z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit code from the email.');

export const resetSchema = newPassword(z.object({
  email: z.email(),
  otp: codeSchema,
  password: z.string(),
}));

/** Turns what was typed into the values the server expects. */
export const transactionSchema = z.object({
  amount: z.string().trim()
    .regex(/^\d+([.,]\d{1,2})?$/, 'Enter an amount such as 12.50.')
    .transform((text) => Number(text.replace(',', '.')))
    .pipe(z.number().positive('Enter an amount above zero.').max(999_999, 'That amount is too large.')),
  direction: z.enum(['out', 'in']),
  merchant: z.string().trim().min(1, 'Enter where the money went.').max(200),
  date: z.iso.date('Pick a date.'),
  cardId: z.string().transform((id) => id || null),
  category: z.union([z.literal(''), z.enum(CATEGORIES)]).transform((c) => c || null),
  note: z.string().trim().max(500, 'Keep the note under 500 characters.').transform((text) => text || null),
});

export const nameSchema = z.string().trim().min(1, 'Enter a name.').max(100);

/** Parses a value, or throws an error that says what to fix. */
export function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(result.error.issues[0].message);
  return result.data;
}
