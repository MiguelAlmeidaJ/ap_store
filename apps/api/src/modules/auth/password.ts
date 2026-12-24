import * as crypto from 'node:crypto';
type Argon = (algorithm: 'argon2id', options: { message: Buffer; nonce: Buffer; memory: number; passes: number; parallelism: number; tagLength: number }, cb: (err: Error | null, key: Buffer) => void) => void;
const argon2 = (crypto as unknown as { argon2: Argon }).argon2;
const params = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };
async function derive(password: string, salt: Buffer): Promise<Buffer> {
  if (!argon2) throw new Error('Node 24.7+ with Argon2 support required');
  return new Promise((resolve, reject) => argon2('argon2id', { ...params, message: Buffer.from(password), nonce: salt }, (err, key) => err ? reject(err) : resolve(key)));
}
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  return '$argon2id$v=19$m=19456,t=2,p=1$' + salt.toString('base64').replace(/=+$/, '') + '$' + (await derive(password, salt)).toString('base64').replace(/=+$/, '');
}
export async function verifyPassword(password: string, encoded: string | null): Promise<boolean> {
  const match = encoded?.match(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/);
  const salt = match ? Buffer.from(match[1], 'base64') : Buffer.alloc(16);
  const key = await derive(password, salt);
  return !!match && crypto.timingSafeEqual(key, Buffer.from(match[2], 'base64'));
}
