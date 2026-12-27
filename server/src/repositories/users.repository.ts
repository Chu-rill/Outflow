import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

const LEGACY_EMAIL = 'legacy@local';

@Injectable()
export class UsersRepository {
  constructor(private prisma: PrismaService) {}

  /** Data saved by the single-user version belongs to a placeholder. The first new account takes it over. */
  async adoptLegacyData(userId: string) {
    await this.prisma.$transaction(async (db) => {
      const legacy = await db.user.findUnique({ where: { email: LEGACY_EMAIL } });
      if (!legacy) return;
      const move = { where: { userId: legacy.id }, data: { userId } };
      await db.card.updateMany(move);
      await db.cardAlias.updateMany(move);
      await db.transaction.updateMany(move);
      await db.merchantCategory.updateMany(move);
      await db.notice.updateMany(move);
      await db.user.delete({ where: { id: legacy.id } });
    });
  }
}
