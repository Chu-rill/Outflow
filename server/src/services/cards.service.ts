import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { type Db, PrismaService } from '../database/prisma.service.js';
import { CardsRepository } from '../repositories/cards.repository.js';
import { cardKey, cleanName } from '../utils/card-names.js';

@Injectable()
export class CardsService {
  constructor(private cards: CardsRepository, private prisma: PrismaService) {}

  async list(userId: string) {
    const cards = await this.cards.list(userId);
    return cards.map((c) => ({ id: c.id, name: c.name, walletNames: c.aliases.map((a) => a.key), transactions: c._count.transactions }));
  }

  /** Finds a card by the name a phone sent, or adds it the first time that name is seen. */
  async findOrCreate(userId: string, name: string, db: Db) {
    const existing = await this.cards.findByKey(userId, cardKey(name), db);
    if (existing) return { card: existing, isNew: false };
    return { card: await this.cards.create(userId, cleanName(name), cardKey(name), db), isNew: true };
  }

  async create(userId: string, name: string) {
    const { card, isNew } = await this.prisma.exclusive(userId, (db) => this.findOrCreate(userId, name, db));
    if (!isNew) throw new ConflictException(`That name already belongs to your card "${card.name}".`);
    return { id: card.id, name: card.name };
  }

  async rename(userId: string, id: string, name: string) {
    if (!(await this.cards.rename(userId, id, cleanName(name)))) throw new NotFoundException('That card does not exist.');
  }

  /** Moves everything from one card to another, for when the same card arrived under two names. */
  async merge(userId: string, id: string, intoId: string) {
    if (id === intoId) throw new BadRequestException('Pick two different cards.');
    const both = await Promise.all([this.cards.findById(userId, id), this.cards.findById(userId, intoId)]);
    if (both.includes(null)) throw new NotFoundException('That card does not exist.');
    await this.cards.merge(userId, id, intoId);
  }

  async remove(userId: string, id: string) {
    const card = await this.cards.findById(userId, id);
    if (!card) throw new NotFoundException('That card does not exist.');
    if (card._count.transactions) throw new ConflictException('This card has transactions. Merge it into another card instead.');
    await this.cards.delete(userId, id);
  }

  async assertOwned(userId: string, id: string) {
    if (!(await this.cards.findById(userId, id))) throw new BadRequestException('That card does not exist.');
  }
}
