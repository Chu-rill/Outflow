export type ParsedNotice =
  | { status: 'ADDED'; merchant: string; amountCents: number }
  | { status: 'REVIEW' | 'IGNORED' };

/**
 * Reads a purchase out of a bank notification.
 * The wording is a guess until you have real ones: add yours to test/notification.test.ts and adjust the patterns here.
 */
export function parseNotification(text: string): ParsedNotice {
  if (/declin|unsuccessful|not approved/i.test(text)) return { status: 'IGNORED' };

  const amount = text.match(/\$\s?(\d[\d,]*(?:\.\d{2})?)/);
  if (!amount) return { status: 'IGNORED' };
  const amountCents = Math.round(parseFloat(amount[1].replace(/,/g, '')) * 100);

  const isRefund = /refund/i.test(text);
  const isPurchase = /purchase|spent|charged|transaction|paid|bought/i.test(text);
  if (!isRefund && !isPurchase) return { status: 'REVIEW' };

  const place = text.match(/\b(?:at|from|to)\s+(.+?)(?=\s+(?:on|with|using|for|was|has|is|ending)\b|[.!,](?:\s|$)|\n|$)/i);
  const merchant = place?.[1].trim();
  if (!merchant || merchant.startsWith('$') || /^your\b/i.test(merchant)) return { status: 'REVIEW' };

  return { status: 'ADDED', merchant: merchant.slice(0, 200), amountCents: isRefund ? -amountCents : amountCents };
}
