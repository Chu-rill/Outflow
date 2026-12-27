import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MerchantCategoriesRepository } from '../repositories/merchant-categories.repository.js';
import { TransactionsRepository, type TransactionWithCard } from '../repositories/transactions.repository.js';
import type { CreateTransaction, ListTransactions, UpdateTransaction } from '../schemas/transaction.schema.js';
import { categorize, merchantKey } from '../utils/categories.js';
import { localDay, monthRange, toDate, toIso } from '../utils/dates.js';
import { toCents } from '../utils/money.js';
import { CardsService } from './cards.service.js';

@Injectable()
export class TransactionsService {
  constructor(
    private transactions: TransactionsRepository,
    private merchantCategories: MerchantCategoriesRepository,
    private cards: CardsService,
  ) {}

  async list(userId: string, { month, cardId }: ListTransactions) {
    return this.present(userId, await this.transactions.list(userId, { cardId, ...(month ? monthRange(month) : {}) }));
  }

  async create(userId: string, input: CreateTransaction) {
    if (input.cardId) await this.cards.assertOwned(userId, input.cardId);
    const row = await this.transactions.create({
      userId,
      source: 'MANUAL',
      cardId: input.cardId,
      merchant: input.merchant,
      category: input.category,
      note: input.note || null,
      amountCents: toCents(input.amount, input.direction),
      date: toDate(input.date ?? localDay(new Date())),
    });
    return this.presentOne(userId, row);
  }

  async update(userId: string, id: string, input: UpdateTransaction) {
    const existing = await this.transactions.findById(userId, id);
    if (!existing) throw new NotFoundException('That transaction does not exist.');
    const changesFacts = [input.amount, input.direction, input.merchant, input.date, input.cardId].some((v) => v !== undefined);
    // Changing these on a bank row would make the next import of the same file add it again.
    if (existing.source === 'CSV' && changesFacts) throw new BadRequestException('This came from your bank, so only its category and note can change.');
    if (input.cardId) await this.cards.assertOwned(userId, input.cardId);

    const changesAmount = input.amount !== undefined || input.direction !== undefined;
    const row = await this.transactions.update(id, {
      cardId: input.cardId,
      merchant: input.merchant,
      category: input.category,
      note: input.note === undefined ? undefined : input.note || null,
      date: input.date === undefined ? undefined : toDate(input.date),
      amountCents: changesAmount
        ? toCents(input.amount ?? Math.abs(existing.amountCents) / 100, input.direction ?? (existing.amountCents < 0 ? 'in' : 'out'))
        : undefined,
    });
    return this.presentOne(userId, row);
  }

  async remove(userId: string, id: string) {
    if (!(await this.transactions.delete(userId, id))) throw new NotFoundException('That transaction does not exist.');
  }

  private async presentOne(userId: string, row: TransactionWithCard) {
    return (await this.present(userId, [row]))[0];
  }

  private async present(userId: string, rows: TransactionWithCard[]) {
    const chosen = new Map((await this.merchantCategories.list(userId)).map((c) => [c.merchantKey, c.category]));
    return rows.map((t) => ({
      id: t.id,
      date: toIso(t.date),
      merchant: t.merchant,
      amountCents: t.amountCents,
      card: t.card,
      source: t.source,
      pending: t.pending,
      // The choice for this one purchase wins, then the choice for its merchant, then the built-in rules.
      category: t.category ?? chosen.get(merchantKey(t.merchant)) ?? categorize(t.merchant, t.amountCents),
      note: t.note,
    }));
  }
}
