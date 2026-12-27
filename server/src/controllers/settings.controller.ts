import { Controller, Get } from '@nestjs/common';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { env, googleEnabled } from '../config/env.js';

@AllowAnonymous()
@Controller('settings')
export class SettingsController {
  /** Tells the sign-in screen what to show. */
  @Get()
  get() {
    return { google: googleEnabled, inviteRequired: Boolean(env.INVITE_CODE) };
  }
}
