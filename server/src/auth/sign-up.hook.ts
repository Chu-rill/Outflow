import { Injectable } from '@nestjs/common';
import { AfterCreate, BeforeCreate, DatabaseHook } from '@thallesp/nestjs-better-auth';
import { APIError, getOAuthState } from 'better-auth/api';
import { env } from '../config/env.js';
import { UsersRepository } from '../repositories/users.repository.js';
import { sameSecret } from '../utils/tokens.js';

/** Runs whenever an account is created, by email or by Google. */
@DatabaseHook()
@Injectable()
export class SignUpHook {
  constructor(private users: UsersRepository) {}

  @BeforeCreate('user')
  async checkInviteCode(_user: unknown, context?: { body?: { inviteCode?: unknown } } | null) {
    if (!env.INVITE_CODE) return;
    // An email sign-up sends the code in its body. A Google sign-up carries it through the trip to Google and back.
    const code = context?.body?.inviteCode ?? (await getOAuthState())?.inviteCode;
    if (typeof code !== 'string' || !sameSecret(code.trim(), env.INVITE_CODE)) {
      throw new APIError('FORBIDDEN', { code: 'INVITE_CODE_REQUIRED', message: 'You need a valid invite code to create an account.' });
    }
  }

  @AfterCreate('user')
  adoptOldData(user: { id: string }) {
    return this.users.adoptLegacyData(user.id);
  }
}
