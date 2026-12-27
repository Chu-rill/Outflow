import { z } from 'zod';

export const previewImportSchema = z.object({
  csv: z.string().min(1, 'That file is empty.'),
  /** Swaps money in and money out, for banks that use the opposite signs. */
  flip: z.boolean().default(false),
});
export type PreviewImport = z.infer<typeof previewImportSchema>;

export const importSchema = previewImportSchema.extend({ cardId: z.uuid() });
export type ImportInput = z.infer<typeof importSchema>;
