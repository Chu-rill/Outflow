import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { mergeCardSchema, type MergeCard } from '../schemas/card.schema.js';
import { nameSchema, type NameInput } from '../schemas/name.schema.js';
import { CardsService } from '../services/cards.service.js';
import { UserId } from '../utils/user-id.decorator.js';
import { ZodPipe } from '../utils/zod.pipe.js';

@Controller('cards')
export class CardsController {
  constructor(private cards: CardsService) {}

  @Get()
  list(@UserId() userId: string) {
    return this.cards.list(userId);
  }

  @Post()
  create(@UserId() userId: string, @Body(new ZodPipe(nameSchema)) body: NameInput) {
    return this.cards.create(userId, body.name);
  }

  @Patch(':id') @HttpCode(204)
  rename(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(nameSchema)) body: NameInput) {
    return this.cards.rename(userId, id, body.name);
  }

  @Post(':id/merge') @HttpCode(204)
  merge(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(mergeCardSchema)) body: MergeCard) {
    return this.cards.merge(userId, id, body.intoId);
  }

  @Delete(':id') @HttpCode(204)
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.cards.remove(userId, id);
  }
}
