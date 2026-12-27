import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class MerchantCategoriesRepository {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.merchantCategory.findMany({ where: { userId } });
  }

  async save(userId: string, merchantKey: string, category: string) {
    await this.prisma.merchantCategory.upsert({
      where: { userId_merchantKey: { userId, merchantKey } }, create: { userId, merchantKey, category }, update: { category },
    });
  }
}
