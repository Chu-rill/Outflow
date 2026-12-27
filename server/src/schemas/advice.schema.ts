import { z } from 'zod';

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a month like 2026-12.');
export const adviceSchema = z.object({ text: z.string().trim().min(1, 'Paste Claude’s reply first.').max(8000, 'That is too long. Keep it under 8,000 characters.') });
export type AdviceInput = z.infer<typeof adviceSchema>;
