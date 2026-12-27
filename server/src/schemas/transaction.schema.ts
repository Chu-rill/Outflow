import { z } from 'zod';
import { CATEGORIES } from '../utils/categories.js';

const amount = z.number().positive().max(999_999).refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Use at most 2 decimal places');
const merchant = z.string().trim().min(1, 'Required').max(200);
const note = z.string().trim().max(500);
export const category = z.enum(CATEGORIES);

export const createTransactionSchema = z.object({
  /** In dollars, always positive. Use direction for money in. */
  amount,
  direction: z.enum(['out', 'in']).default('out'),
  merchant,
  date: z.iso.date().optional(),
  /** Leave out for cash. */
  cardId: z.uuid().nullish(),
  category: category.nullish(),
  note: note.nullish(),
});
export type CreateTransaction = z.infer<typeof createTransactionSchema>;

/** Every field is optional. Sending null clears a card, category or note. */
export const updateTransactionSchema = createTransactionSchema.extend({ direction: z.enum(['out', 'in']) }).partial();
export type UpdateTransaction = z.infer<typeof updateTransactionSchema>;

export const listTransactionsSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a month such as 2026-12').optional(),
  cardId: z.uuid().optional(),
});
export type ListTransactions = z.infer<typeof listTransactionsSchema>;

export const merchantCategorySchema = z.object({ merchant, category });
export type MerchantCategoryInput = z.infer<typeof merchantCategorySchema>;
