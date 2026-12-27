import { z } from 'zod';
import { CATEGORIES } from './summary';

export const signInSchema = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(100),
  email: z.email('Enter a valid email address.'),
  password: z.string().min(12, 'Use at least 12 characters for your password.').max(128, 'Use at most 128 characters for your password.'),
  inviteCode: z.string().trim(),
});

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
