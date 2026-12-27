import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { notificationSchema, walletSchema, type NotificationInput, type WalletInput } from '../schemas/ingest.schema.js';
import { IngestService } from '../services/ingest.service.js';
import { PhonesService } from '../services/phones.service.js';
import { ZodPipe } from '../utils/zod.pipe.js';

/**
 * Called by iPhone shortcuts. @AllowAnonymous only skips the login session: each route checks the phone's own token instead.
 * That token can add purchases but can't read any.
 */
@AllowAnonymous()
@Controller('ingest')
export class IngestController {
  constructor(private ingest: IngestService, private phones: PhonesService) {}

  @Post('wallet') @HttpCode(200)
  async wallet(@Headers('authorization') authorization: string | undefined, @Body(new ZodPipe(walletSchema)) body: WalletInput) {
    return this.ingest.wallet(await this.phones.userFor(authorization), body);
  }

  @Post('notification') @HttpCode(200)
  async notification(@Headers('authorization') authorization: string | undefined, @Body(new ZodPipe(notificationSchema)) body: NotificationInput) {
    return this.ingest.notification(await this.phones.userFor(authorization), body);
  }
}
