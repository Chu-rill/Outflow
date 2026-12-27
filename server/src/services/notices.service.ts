import { Injectable, NotFoundException } from '@nestjs/common';
import { NoticesRepository } from '../repositories/notices.repository.js';

@Injectable()
export class NoticesService {
  constructor(private notices: NoticesRepository) {}

  list(userId: string) {
    return this.notices.listForReview(userId);
  }

  async dismiss(userId: string, id: string) {
    if (!(await this.notices.dismiss(userId, id))) throw new NotFoundException('That message does not exist.');
  }
}
