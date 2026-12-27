import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import {
  createTransactionSchema, listTransactionsSchema, updateTransactionSchema,
  type CreateTransaction, type ListTransactions, type UpdateTransaction,
} from '../schemas/transaction.schema.js';
import { TransactionsService } from '../services/transactions.service.js';
import { UserId } from '../utils/user-id.decorator.js';
import { ZodPipe } from '../utils/zod.pipe.js';

@Controller('transactions')
export class TransactionsController {
  constructor(private transactions: TransactionsService) {}

  @Get()
  list(@UserId() userId: string, @Query(new ZodPipe(listTransactionsSchema)) query: ListTransactions) {
    return this.transactions.list(userId, query);
  }

  @Post()
  create(@UserId() userId: string, @Body(new ZodPipe(createTransactionSchema)) body: CreateTransaction) {
    return this.transactions.create(userId, body);
  }

  @Patch(':id')
  update(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(updateTransactionSchema)) body: UpdateTransaction) {
    return this.transactions.update(userId, id, body);
  }

  @Delete(':id') @HttpCode(204)
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.transactions.remove(userId, id);
  }
}
