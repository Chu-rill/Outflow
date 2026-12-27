import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe } from '@nestjs/common';
import { NoticesService } from '../services/notices.service.js';
import { UserId } from '../utils/user-id.decorator.js';

@Controller('notices')
export class NoticesController {
  constructor(private notices: NoticesService) {}

  @Get()
  list(@UserId() userId: string) {
    return this.notices.list(userId);
  }

  @Delete(':id') @HttpCode(204)
  dismiss(@UserId() userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.notices.dismiss(userId, id);
  }
}
