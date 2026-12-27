import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { NoticesRepository } from '../repositories/notices.repository.js';
import { TransactionsRepository } from '../repositories/transactions.repository.js';
import type { NotificationInput, WalletInput } from '../schemas/ingest.schema.js';
import { localDay, phoneTime, toDate } from '../utils/dates.js';
import { type ParsedNotice, parseNotification } from '../utils/notification.js';
import { sha256 } from '../utils/tokens.js';
import { parseWalletAmount } from '../utils/wallet.js';
import { CardsService } from './cards.service.js';

type Report = { source: 'WALLET' | 'NOTIFICATION'; card: string; text: string; sentAt?: string; parsed: ParsedNotice };

const TEN_MINUTES = 10 * 60_000;

@Injectable()
export class IngestService {
  constructor(
    private transactions: TransactionsRepository,
    private notices: NoticesRepository,
    private cards: CardsService,
    private prisma: PrismaService,
  ) {}

  wallet(userId: string, input: WalletInput) {
    const amountCents = parseWalletAmount(input.amount);
    const merchant = input.merchant || 'Unknown merchant';
    return this.record(userId, {
      source: 'WALLET',
      card: input.card,
      text: `Wallet: ${merchant}, amount "${input.amount}"`,
      sentAt: input.date,
      // A tap without a readable amount goes to the review list instead of being lost.
      parsed: amountCents === null ? { status: 'REVIEW' } : { status: 'ADDED', merchant, amountCents },
    });
  }

  notification(userId: string, input: NotificationInput) {
    const text = [input.title, input.subtitle, input.body].filter(Boolean).join('\n');
    return this.record(userId, { source: 'NOTIFICATION', card: input.card, text, sentAt: input.date, parsed: parseNotification(text) });
  }

  private record(userId: string, { source, card: cardName, text, sentAt, parsed }: Report) {
    const occurredAt = phoneTime(sentAt);
    // The phone's timestamp tells a repeated delivery apart from a second identical purchase.
    const hash = sha256([source, cardName, sentAt ?? occurredAt.toISOString(), text].join('|'));

    return this.prisma.exclusive(userId, async (db) => {
      const isNewNotice = await this.notices.addIfNew({ userId, hash, text: `${cardName}\n${text}`, status: parsed.status, receivedAt: occurredAt }, db);
      if (!isNewNotice) return { status: 'DUPLICATE' };
      if (parsed.status !== 'ADDED') return { status: parsed.status };

      const { card, isNew } = await this.cards.findOrCreate(userId, cardName, db);
      const alreadyReported = await this.transactions.findPhoneReport({
        userId,
        cardId: card.id,
        amountCents: parsed.amountCents,
        source: source === 'WALLET' ? 'NOTIFICATION' : 'WALLET',
        from: new Date(+occurredAt - TEN_MINUTES),
        to: new Date(+occurredAt + TEN_MINUTES),
      }, db);
      if (alreadyReported) {
        await this.transactions.update(alreadyReported.id, { reportedTwice: true }, db);
        return { status: 'ALREADY_RECORDED', card: card.name };
      }
      await this.transactions.create({
        userId, cardId: card.id, source, pending: true, occurredAt, date: toDate(localDay(occurredAt)), merchant: parsed.merchant, amountCents: parsed.amountCents,
      }, db);
      return { status: 'ADDED', card: card.name, newCard: isNew };
    });
  }
}
