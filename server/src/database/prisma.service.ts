import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env.js';
import { type Prisma, PrismaClient } from '../generated/prisma/client.js';

/**
 * The address for the `pg` driver. `sslmode=require` (and `prefer`, `verify-ca`) currently mean full certificate
 * checking in `pg`, but will mean less in its next major version, and `pg` warns about it on every start. Asking for
 * `verify-full` keeps today's behaviour. Only this connection is changed: Prisma's own CLI (`npm run migrate`) reads
 * DATABASE_URL directly and doesn't accept `verify-full`.
 */
export const driverUrl = (url: string) => url.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, '$1verify-full');

/** Either the normal client or one inside a transaction. Repository methods accept both. */
export type Db = Prisma.TransactionClient;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: driverUrl(env.DATABASE_URL) }) });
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
