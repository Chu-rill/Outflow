import { Injectable } from '@nestjs/common';
import { MerchantCategoriesRepository } from '../repositories/merchant-categories.repository.js';
import type { MerchantCategoryInput } from '../schemas/transaction.schema.js';
import { CATEGORIES, merchantKey } from '../utils/categories.js';

@Injectable()
export class CategoriesService {
  constructor(private merchantCategories: MerchantCategoriesRepository) {}

  list() {
    return CATEGORIES;
  }

  setForMerchant(userId: string, { merchant, category }: MerchantCategoryInput) {
    return this.merchantCategories.save(userId, merchantKey(merchant), category);
  }
}
