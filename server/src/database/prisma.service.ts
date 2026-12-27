import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env.js';
import { type Prisma, PrismaClient } from '../generated/prisma/client.js';

/** Either the normal client or one inside a transaction. Repository methods accept both. */
export type Db = Prisma.TransactionClient;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
  }

  onModuleDestroy() {
    return this.$disconnect();
  }

  /** Runs one task at a time per person, so two requests arriving together can't both add the same purchase. */
  exclusive<T>(userId: string, task: (db: Db) => Promise<T>) {
    return this.$transaction(async (db) => {
      await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
      return task(db);
    }, { timeout: 30_000 });
  }
}

/** The only client. Better Auth is set up outside Nest, so both share this instance. */
export const prisma = new PrismaService();
