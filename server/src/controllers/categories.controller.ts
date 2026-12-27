import { Body, Controller, Get, HttpCode, Put } from '@nestjs/common';
import { merchantCategorySchema, type MerchantCategoryInput } from '../schemas/transaction.schema.js';
import { CategoriesService } from '../services/categories.service.js';
import { UserId } from '../utils/user-id.decorator.js';
import { ZodPipe } from '../utils/zod.pipe.js';

@Controller('categories')
export class CategoriesController {
  constructor(private categories: CategoriesService) {}

  @Get()
  list() {
    return this.categories.list();
  }

  @Put() @HttpCode(204)
  setForMerchant(@UserId() userId: string, @Body(new ZodPipe(merchantCategorySchema)) body: MerchantCategoryInput) {
    return this.categories.setForMerchant(userId, body);
  }
}
