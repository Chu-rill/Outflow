import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PhonesRepository } from '../repositories/phones.repository.js';
import { bearerToken, newPhoneToken, sha256 } from '../utils/tokens.js';

@Injectable()
export class PhonesService {
  constructor(private phones: PhonesRepository) {}

  list(userId: string) {
    return this.phones.list(userId);
  }

  /** The token is returned once. Only its hash is saved, so it can't be read again. */
  async create(userId: string, name: string) {
    const token = newPhoneToken();
    const phone = await this.phones.create({ userId, name, tokenHash: sha256(token) });
    return { id: phone.id, name: phone.name, token };
  }

  async remove(userId: string, id: string) {
    if (!(await this.phones.delete(userId, id))) throw new NotFoundException('That phone does not exist.');
  }

  /** Works out whose phone is calling from its "Authorization: Bearer ..." header. */
  async userFor(authorization?: string) {
    const phone = await this.phones.findByTokenHash(sha256(bearerToken(authorization)));
    if (!phone) throw new UnauthorizedException('Unknown phone token');
    await this.phones.markUsed(phone.id);
    return phone.userId;
  }
}
