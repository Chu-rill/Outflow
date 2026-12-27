import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class AdviceRepository {
  constructor(private prisma: PrismaService) {}

  find(userId: string, month: string) {
    return this.prisma.advice.findUnique({ where: { userId_month: { userId, month } }, select: { text: true, updatedAt: true } });
  }

  save(userId: string, month: string, text: string) {
    return this.prisma.advice.upsert({
      where: { userId_month: { userId, month } }, create: { userId, month, text }, update: { text },
      select: { text: true, updatedAt: true },
    });
  }

  async remove(userId: string, month: string) {
    await this.prisma.advice.deleteMany({ where: { userId, month } });
  }
}
