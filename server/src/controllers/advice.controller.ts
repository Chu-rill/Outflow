import { Body, Controller, Delete, Get, HttpCode, Param, Put } from '@nestjs/common';
import { AdviceRepository } from '../repositories/advice.repository.js';
import { adviceSchema, monthSchema, type AdviceInput } from '../schemas/advice.schema.js';
import { UserId } from '../utils/user-id.decorator.js';
import { ZodPipe } from '../utils/zod.pipe.js';

/** Claude's advice for a month, as the owner pasted it in. */
@Controller('advice')
export class AdviceController {
  constructor(private advice: AdviceRepository) {}

  @Get(':month')
  async get(@UserId() userId: string, @Param('month', new ZodPipe(monthSchema)) month: string) {
    return (await this.advice.find(userId, month)) ?? { text: null, updatedAt: null };
  }

  @Put(':month')
  save(@UserId() userId: string, @Param('month', new ZodPipe(monthSchema)) month: string, @Body(new ZodPipe(adviceSchema)) body: AdviceInput) {
    return this.advice.save(userId, month, body.text);
  }

  @Delete(':month') @HttpCode(204)
  remove(@UserId() userId: string, @Param('month', new ZodPipe(monthSchema)) month: string) {
    return this.advice.remove(userId, month);
  }
}
