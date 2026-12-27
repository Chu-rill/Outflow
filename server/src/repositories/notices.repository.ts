import { Injectable } from '@nestjs/common';
import { type Db, PrismaService } from '../database/prisma.service.js';
import type { NoticeStatus } from '../generated/prisma/client.js';

@Injectable()
export class NoticesRepository {
  constructor(private prisma: PrismaService) {}

  listForReview(userId: string) {
    return this.prisma.notice.findMany({
      where: { userId, status: 'REVIEW' }, orderBy: { receivedAt: 'desc' }, select: { id: true, text: true, receivedAt: true },
    });
  }

  /** Returns false if the phone already sent this exact message. */
  async addIfNew(data: { userId: string; hash: string; text: string; status: NoticeStatus; receivedAt: Date }, db: Db = this.prisma) {
    return (await db.notice.createMany({ data: [data], skipDuplicates: true })).count > 0;
  }

  async dismiss(userId: string, id: string) {
    return (await this.prisma.notice.updateMany({ where: { id, userId }, data: { status: 'IGNORED' } })).count > 0;
  }
}
