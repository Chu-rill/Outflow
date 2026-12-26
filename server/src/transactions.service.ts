import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { categorize, merchantKey } from './categories.js';
import { config } from './config.js';
import { CsvError, parseCsv } from './csv.js';
import type { Account } from './generated/prisma/client.js';
import { reconcile } from './match.js';
import { parseNotification } from './notification.js';
import { PrismaService } from './prisma.service.js';

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);
const toIso = (date: Date) => date.toISOString().slice(0, 10);
const localDay = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: config.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

@Injectable()
export class TransactionsService {
  constructor(private db: PrismaService) {}

  async list() {
    const [rows, chosen] = await Promise.all([
      this.db.transaction.findMany({ orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] }),
      this.db.merchantCategory.findMany(),
    ]);
    const overrides = new Map(chosen.map((c) => [c.merchantKey, c.category]));
    return rows.map((t) => ({
      id: t.id,
      account: t.account,
      date: toIso(t.date),
      merchant: t.merchant,
      amountCents: t.amountCents,
      pending: t.pending,
      category: overrides.get(merchantKey(t.merchant)) ?? categorize(t.merchant, t.amountCents),
    }));
  }

  /** Only unconfirmed purchases can be removed, for example a gas pre-authorization that later posted at another amount. */
  async removePending(id: string) {
    const { count } = await this.db.transaction.deleteMany({ where: { id, pending: true } });
    if (!count) throw new NotFoundException();
  }

  async setCategory(merchant: string, category: string) {
    const key = merchantKey(merchant);
    await this.db.merchantCategory.upsert({ where: { merchantKey: key }, create: { merchantKey: key, category }, update: { category } });
  }

  parse(csv: string, flip: boolean) {
    try {
      const rows = parseCsv(csv);
      return flip ? rows.map((r) => ({ ...r, amountCents: -r.amountCents })) : rows;
    } catch (e) {
      if (e instanceof CsvError) throw new BadRequestException(e.message);
      throw e;
    }
  }

  async importCsv(account: Account, csv: string, flip: boolean) {
    const rows = this.parse(csv, flip);
    return this.db.$transaction(async (tx) => {
      // One import at a time, so a double tap cannot add everything twice.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(1)`;
      const existing = await tx.transaction.findMany({ where: { account } });
      const plan = reconcile(rows, existing.map((t) => ({ ...t, date: toIso(t.date) })));
      for (const { id, row } of plan.confirm) {
        await tx.transaction.update({ where: { id }, data: { merchant: row.merchant, date: toDate(row.date), pending: false, source: 'CSV' } });
      }
      await tx.transaction.createMany({ data: plan.add.map((r) => ({ ...r, date: toDate(r.date), account, source: 'CSV' as const })) });
      return { added: plan.add.length, confirmed: plan.confirm.length, skipped: plan.skipped };
    }, { timeout: 30_000 });
  }

  async ingest(text: string, sentAt?: string) {
    // Without a time zone the phone's clock is ambiguous, so use the arrival time instead.
    const parsedDate = /(Z|[+-]\d\d:?\d\d)$/.test(sentAt ?? '') ? new Date(sentAt!) : new Date();
    const receivedAt = isNaN(+parsedDate) ? new Date() : parsedDate;
    // The phone's timestamp tells a repeated delivery apart from a second identical purchase.
    const hash = createHash('sha256').update(`${sentAt ?? receivedAt.toISOString()}|${text}`).digest('hex');
    const parsed = parseNotification(text);
    return this.db.$transaction(async (tx) => {
      const { count } = await tx.notice.createMany({ data: [{ hash, text, status: parsed.status, receivedAt }], skipDuplicates: true });
      if (!count) return { status: 'DUPLICATE' };
      if (parsed.status === 'ADDED') {
        await tx.transaction.create({
          data: { account: 'NEO', source: 'NOTIFICATION', pending: true, date: toDate(localDay(receivedAt)), merchant: parsed.merchant, amountCents: parsed.amountCents },
        });
      }
      return { status: parsed.status };
    });
  }

  reviewList() {
    return this.db.notice.findMany({ where: { status: 'REVIEW' }, orderBy: { receivedAt: 'desc' }, select: { id: true, text: true, receivedAt: true } });
  }

  async dismiss(id: string) {
    await this.db.notice.updateMany({ where: { id }, data: { status: 'IGNORED' } });
  }
}
