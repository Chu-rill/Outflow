import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { nameSchema, type NameInput } from '../schemas/name.schema.js';
import { PhonesService } from '../services/phones.service.js';
import { UserId } from '../utils/user-id.decorator.js';
import { ZodPipe } from '../utils/zod.pipe.js';

@Controller('phones')
export class PhonesController {
  constructor(private phones: PhonesService) {}

  @Get()
  list(@UserId() userId: string) {
    return this.phones.list(userId);
  }

  @Post()
  create(@UserId() userId: string, @Body(new ZodPipe(nameSchema)) body: NameInput) {
    return this.phones.create(userId, body.name);
  }

  @Delete(':id') @HttpCode(204)
  remove(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.phones.remove(userId, id);
  }
}
