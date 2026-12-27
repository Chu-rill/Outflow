import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

const OPTIONS = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const scrypt = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) => scryptCallback(password, salt, 32, OPTIONS, (e, key) => (e ? reject(e) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(password, salt)).toString('hex')}`;
}

export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':').map((part) => Buffer.from(part ?? '', 'hex'));
  const actual = await scrypt(password, salt);
  return hash?.length === actual.length && timingSafeEqual(actual, hash);
}
