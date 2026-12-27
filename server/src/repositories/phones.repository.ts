import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class PhonesRepository {
  constructor(private prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.phone.findMany({ where: { userId }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true, createdAt: true, lastUsedAt: true } });
  }

  create(data: { userId: string; name: string; tokenHash: string }) {
    return this.prisma.phone.create({ data });
  }

  findByTokenHash(tokenHash: string) {
    return this.prisma.phone.findUnique({ where: { tokenHash } });
  }

  async markUsed(id: string) {
    await this.prisma.phone.updateMany({ where: { id }, data: { lastUsedAt: new Date() } });
  }

  async delete(userId: string, id: string) {
    return (await this.prisma.phone.deleteMany({ where: { id, userId } })).count > 0;
  }
}
