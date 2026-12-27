import { Injectable } from '@nestjs/common';
import { type Db, PrismaService } from '../database/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

const withCard = { card: { select: { id: true, name: true } } } as const;
export type TransactionWithCard = Prisma.TransactionGetPayload<{ include: typeof withCard }>;

type Filter = { cardId?: string; from?: Date; before?: Date };
type PhoneReport = { userId: string; cardId: string; amountCents: number; source: 'WALLET' | 'NOTIFICATION'; from: Date; to: Date };

@Injectable()
export class TransactionsRepository {
  constructor(private prisma: PrismaService) {}

  list(userId: string, { cardId, from, before }: Filter): Promise<TransactionWithCard[]> {
    return this.prisma.transaction.findMany({
      where: { userId, cardId, date: { gte: from, lt: before } }, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }], include: withCard,
    });
  }

  findById(userId: string, id: string): Promise<TransactionWithCard | null> {
    return this.prisma.transaction.findFirst({ where: { id, userId }, include: withCard });
  }

  listForCard(userId: string, cardId: string, db: Db = this.prisma) {
    return db.transaction.findMany({ where: { userId, cardId } });
  }

  /** The same purchase as already reported by the phone's other shortcut, if it was. */
  findPhoneReport({ from, to, ...where }: PhoneReport, db: Db = this.prisma) {
    return db.transaction.findFirst({ where: { ...where, reportedTwice: false, occurredAt: { gte: from, lte: to } }, orderBy: { occurredAt: 'asc' } });
  }

  create(data: Prisma.TransactionUncheckedCreateInput, db: Db = this.prisma): Promise<TransactionWithCard> {
    return db.transaction.create({ data, include: withCard });
  }

  async createMany(data: Prisma.TransactionCreateManyInput[], db: Db = this.prisma) {
    await db.transaction.createMany({ data });
  }

  /** Check that the row belongs to the user first: this looks it up by id alone. */
  update(id: string, data: Prisma.TransactionUncheckedUpdateInput, db: Db = this.prisma): Promise<TransactionWithCard> {
    return db.transaction.update({ where: { id }, data, include: withCard });
  }

  async delete(userId: string, id: string) {
    return (await this.prisma.transaction.deleteMany({ where: { id, userId } })).count > 0;
  }
}
