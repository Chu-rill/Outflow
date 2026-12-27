import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { TransactionsRepository } from '../repositories/transactions.repository.js';
import type { ImportInput, PreviewImport } from '../schemas/import.schema.js';
import { CsvError, parseCsv } from '../utils/csv.js';
import { toDate, toIso } from '../utils/dates.js';
import { reconcile } from '../utils/match.js';
import { CardsService } from './cards.service.js';

@Injectable()
export class ImportsService {
  constructor(private transactions: TransactionsRepository, private cards: CardsService, private prisma: PrismaService) {}

  preview(input: PreviewImport) {
    const rows = this.parse(input);
    return { count: rows.length, rows: rows.slice(0, 5) };
  }

  async import(userId: string, { cardId, ...file }: ImportInput) {
    await this.cards.assertOwned(userId, cardId);
    const rows = this.parse(file);
    return this.prisma.exclusive(userId, async (db) => {
      const existing = await this.transactions.listForCard(userId, cardId, db);
      const plan = reconcile(rows, existing.map((t) => ({ ...t, date: toIso(t.date), fromBank: t.source === 'CSV' })));
      for (const { id, row } of plan.confirm) {
        await this.transactions.update(id, { merchant: row.merchant, date: toDate(row.date), pending: false, source: 'CSV' }, db);
      }
      await this.transactions.createMany(plan.add.map((r) => ({ ...r, date: toDate(r.date), userId, cardId, source: 'CSV' as const })), db);
      return { added: plan.add.length, confirmed: plan.confirm.length, skipped: plan.skipped };
    });
  }

  private parse({ csv, flip }: PreviewImport) {
    try {
      const rows = parseCsv(csv);
      return flip ? rows.map((r) => ({ ...r, amountCents: -r.amountCents })) : rows;
    } catch (e) {
      if (e instanceof CsvError) throw new BadRequestException(e.message);
      throw e;
    }
  }
}
