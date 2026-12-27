import { z } from 'zod';

const card = z.string().trim().min(1, 'Required').max(100);
const date = z.string().max(60).optional();

export const walletSchema = z.object({
  card,
  merchant: z.string().trim().max(200).optional(),
  // Shortcuts sends text such as "$5.40", but a plain number is fine too.
  amount: z.union([z.string().max(60), z.number()]).optional().transform((value) => String(value ?? '')),
  date,
});
export type WalletInput = z.infer<typeof walletSchema>;

export const notificationSchema = z.object({
  /** The notification itself doesn't say which card, so the shortcut sends a fixed name. */
  card,
  title: z.string().max(300).optional(),
  subtitle: z.string().max(300).optional(),
  body: z.string().max(2000),
  date,
});
export type NotificationInput = z.infer<typeof notificationSchema>;
