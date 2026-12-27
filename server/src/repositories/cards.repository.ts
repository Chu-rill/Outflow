import { Injectable } from "@nestjs/common";
import { type Db, PrismaService } from "../database/prisma.service.js";

@Injectable()
export class CardsRepository {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.card.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { aliases: true, _count: { select: { transactions: true } } },
    });
  }

  findById(userId: string, id: string) {
    return this.prisma.card.findFirst({
      where: { id, userId },
      include: { _count: { select: { transactions: true } } },
    });
  }

  async findByKey(userId: string, key: string, db: Db = this.prisma) {
    const alias = await db.cardAlias.findUnique({
      where: { userId_key: { userId, key } },
      include: { card: true },
    });
    return alias?.card ?? null;
  }

  create(userId: string, name: string, key: string, db: Db = this.prisma) {
    return db.card.create({
      data: { userId, name, aliases: { create: { key, userId } } },
    });
  }

  async rename(userId: string, id: string, name: string) {
    return (
      (
        await this.prisma.card.updateMany({
          where: { id, userId },
          data: { name },
        })
      ).count > 0
    );
  }

  async merge(userId: string, id: string, intoId: string) {
    const move = { where: { userId, cardId: id }, data: { cardId: intoId } };
    await this.prisma.$transaction([
      this.prisma.transaction.updateMany(move),
      this.prisma.cardAlias.updateMany(move),
      this.prisma.card.deleteMany({ where: { id, userId } }),
    ]);
  }

  async delete(userId: string, id: string) {
    await this.prisma.card.deleteMany({ where: { id, userId } });
  }
}
