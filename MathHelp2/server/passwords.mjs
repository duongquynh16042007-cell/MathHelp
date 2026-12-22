import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
const N = 32768, R = 8, P = 1, KEYLEN = 64;
const opts = (n, r, p) => ({ N: n, r, p, maxmem: 256 * n * r });

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize('NFC'), salt, KEYLEN, opts(N, R, P));
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

const dummy = hashPassword(randomBytes(16).toString('hex'));

/** Trả về { ok, needsRehash }. stored = null vẫn tốn thời gian tương đương để không lộ tên tài khoản. */
export async function verifyPassword(password, stored) {
  if (stored === null) {
    await verifyPassword(password, await dummy);
    return { ok: false, needsRehash: false };
  }
  if (stored.startsWith('legacy$')) return { ok: await verifyLegacy(password, stored.slice(7)), needsRehash: true };
  const [, n, r, p, salt, hash] = stored.split('$');
  const expected = Buffer.from(hash, 'base64');
  const key = await scrypt(password.normalize('NFC'), Buffer.from(salt, 'base64'), expected.length, opts(+n, +r, +p));
  return { ok: timingSafeEqual(key, expected), needsRehash: +n < N };
}

/**
 * Băm scrypt của bản cũ. Mã nguồn bản cũ không có trong repo nên thử các cách mã hóa thường gặp:
 * muối là chuỗi, hex hoặc base64; kết quả là hex hoặc base64; tham số mặc định của Node hoặc ghi kèm.
 */
async function verifyLegacy(password, json) {
  const { salt, hash, n = 16384, r = 8, p = 1 } = JSON.parse(json);
  const isHex = (s) => s.length % 2 === 0 && /^[0-9a-f]+$/i.test(s);
  const expected = isHex(hash) ? Buffer.from(hash, 'hex') : Buffer.from(hash, 'base64');
  if (expected.length < 16) return false;
  const salts = [Buffer.from(salt, 'utf8')];
  if (isHex(salt)) salts.push(Buffer.from(salt, 'hex'));
  else salts.push(Buffer.from(salt, 'base64'));
  for (const s of salts) {
    const key = await scrypt(password, s, expected.length, opts(n, r, p));
    if (timingSafeEqual(key, expected)) return true;
  }
  return false;
}
