import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { importSchema, previewImportSchema, type ImportInput, type PreviewImport } from '../schemas/import.schema.js';
import { ImportsService } from '../services/imports.service.js';
import { UserId } from '../utils/user-id.decorator.js';
import { ZodPipe } from '../utils/zod.pipe.js';

@Controller('imports')
export class ImportsController {
  constructor(private imports: ImportsService) {}

  @Post('preview') @HttpCode(200)
  preview(@Body(new ZodPipe(previewImportSchema)) body: PreviewImport) {
    return this.imports.preview(body);
  }

  @Post()
  import(@UserId() userId: string, @Body(new ZodPipe(importSchema)) body: ImportInput) {
    return this.imports.import(userId, body);
  }
}
