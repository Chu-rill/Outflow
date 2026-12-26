import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post, Put, UnauthorizedException } from '@nestjs/common';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { Public, sameSecret } from './auth.js';
import { CATEGORIES } from './categories.js';
import { config } from './config.js';
import type { Account } from './generated/prisma/client.js';
import { TransactionsService } from './transactions.service.js';

class ImportDto {
  @IsIn(['TD', 'NEO']) account: Account;
  @IsString() csv: string;
  @IsOptional() @IsBoolean() flip?: boolean;
}

class CategoryDto {
  @IsString() @MaxLength(200) merchant: string;
  @IsIn(CATEGORIES) category: string;
}

class NotificationDto {
  @IsOptional() @IsString() @MaxLength(300) title?: string;
  @IsOptional() @IsString() @MaxLength(300) subtitle?: string;
  @IsString() @MaxLength(2000) body: string;
  @IsOptional() @IsString() @MaxLength(60) date?: string;
}

@Controller()
export class TransactionsController {
  constructor(private transactions: TransactionsService) {}

  @Get('transactions')
  list() {
    return this.transactions.list();
  }

  @Delete('transactions/:id') @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.transactions.removePending(id);
  }

  @Put('categories') @HttpCode(204)
  setCategory(@Body() body: CategoryDto) {
    return this.transactions.setCategory(body.merchant, body.category);
  }

  @Post('imports/preview') @HttpCode(200)
  preview(@Body() body: ImportDto) {
    const rows = this.transactions.parse(body.csv, body.flip ?? false);
    return { count: rows.length, rows: rows.slice(0, 5) };
  }

  @Post('imports')
  import(@Body() body: ImportDto) {
    return this.transactions.importCsv(body.account, body.csv, body.flip ?? false);
  }

  @Get('notices')
  notices() {
    return this.transactions.reviewList();
  }

  @Delete('notices/:id') @HttpCode(204)
  dismiss(@Param('id', ParseUUIDPipe) id: string) {
    return this.transactions.dismiss(id);
  }

  /** Called by the iPhone shortcut, which has no session cookie and sends its own token. It can add purchases but cannot read any. */
  @Public() @Post('ingest/notification') @HttpCode(200)
  ingest(@Headers('authorization') authorization = '', @Body() body: NotificationDto) {
    if (!sameSecret(authorization, `Bearer ${config.ingestToken}`)) throw new UnauthorizedException();
    const text = [body.title, body.subtitle, body.body].filter(Boolean).join('\n');
    return this.transactions.ingest(text, body.date);
  }
}
