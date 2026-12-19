import {
  randomBytes,
  scrypt,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

const KEY_LENGTH = 64;

function encodeHash(password: string, salt: string): string {
  return `${salt}:${scryptSync(password, salt, KEY_LENGTH).toString('hex')}`;
}

export function hashPasswordSync(password: string): string {
  return encodeHash(password, randomBytes(16).toString('hex'));
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });

  return `${salt}:${derivedKey.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex || !/^[0-9a-f]{128}$/i.test(expectedHex)) {
    return false;
  }

  const actual = await new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(key);
    });
  });
  const expected = Buffer.from(expectedHex, 'hex');

  return timingSafeEqual(actual, expected);
}
