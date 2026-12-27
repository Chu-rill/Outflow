import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

export const newPhoneToken = () => `sp_${randomBytes(32).toString('hex')}`;

export const bearerToken = (header = '') => header.replace(/^Bearer\s+/i, '').trim();

/** Compares two secrets without leaking, through timing, how much of a guess was right. */
export const sameSecret = (a: string, b: string) => timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
