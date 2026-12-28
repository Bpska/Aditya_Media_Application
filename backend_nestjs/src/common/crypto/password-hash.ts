import * as nodeCrypto from 'node:crypto';
import * as bcrypt from 'bcrypt';

const ARGON2_MEMORY_KIB = 65_536; // 64 MiB (OWASP recommended Argon2id baseline)
const ARGON2_PASSES = 3;
const ARGON2_PARALLELISM = 2;
const ARGON2_TAG_LENGTH = 32;

type Argon2Fn = (
  algorithm: 'argon2id' | 'argon2i' | 'argon2d',
  parameters: {
    message: string | Buffer;
    nonce: Buffer;
    parallelism: number;
    tagLength: number;
    memory: number;
    passes: number;
  },
  callback: (err: Error | null, derivedKey: Buffer) => void,
) => void;

function deriveArgon2id(
  password: string,
  nonce: Buffer,
  memory = ARGON2_MEMORY_KIB,
  passes = ARGON2_PASSES,
  parallelism = ARGON2_PARALLELISM,
  tagLength = ARGON2_TAG_LENGTH,
): Promise<Buffer> {
  const fn = (nodeCrypto as unknown as { argon2?: Argon2Fn }).argon2;
  if (typeof fn !== 'function') {
    throw new Error('Node runtime does not expose native crypto.argon2');
  }
  return new Promise<Buffer>((resolve, reject) => {
    fn(
      'argon2id',
      { message: password, nonce, parallelism, tagLength, memory, passes },
      (err, derivedKey) => {
        if (err) reject(err);
        else resolve(derivedKey);
      },
    );
  });
}

/**
 * Hashes a password with OWASP-grade Argon2id (#11) in standard PHC string format:
 * `$argon2id$v=19$m=65536,t=3,p=2$<saltB64NoPad>$<hashB64NoPad>`
 */
export async function hashPasswordArgon2id(password: string): Promise<string> {
  const salt = nodeCrypto.randomBytes(16);
  const tag = await deriveArgon2id(password, salt);
  const saltB64 = salt.toString('base64').replace(/=+$/, '');
  const tagB64 = tag.toString('base64').replace(/=+$/, '');
  return `$argon2id$v=19$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${saltB64}$${tagB64}`;
}

/**
 * Verifies a password against either an Argon2id PHC hash or a legacy bcrypt `$2a$`/`$2b$` hash,
 * signaling `needsUpgrade: true` when a legacy bcrypt hash matched so the caller can
 * transparently upgrade stored hashes to Argon2id on login.
 */
export async function verifyPasswordHash(
  password: string,
  storedHash: string | null | undefined,
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (!storedHash) return { valid: false, needsUpgrade: false };

  if (storedHash.startsWith('$argon2id$')) {
    const parts = storedHash.split('$');
    // ['', 'argon2id', 'v=19', 'm=65536,t=3,p=2', '<salt>', '<tag>']
    if (parts.length !== 6) return { valid: false, needsUpgrade: false };
    const params = Object.fromEntries(
      parts[3].split(',').map((kv) => {
        const [k, v] = kv.split('=');
        return [k, Number(v)];
      }),
    );
    const memory = params.m || ARGON2_MEMORY_KIB;
    const passes = params.t || ARGON2_PASSES;
    const parallelism = params.p || ARGON2_PARALLELISM;
    const salt = Buffer.from(parts[4], 'base64');
    const expectedTag = Buffer.from(parts[5], 'base64');
    if (salt.length < 8 || expectedTag.length < 16) {
      return { valid: false, needsUpgrade: false };
    }
    try {
      const actualTag = await deriveArgon2id(
        password,
        salt,
        memory,
        passes,
        parallelism,
        expectedTag.length,
      );
      const valid =
        actualTag.length === expectedTag.length &&
        nodeCrypto.timingSafeEqual(actualTag, expectedTag);
      return { valid, needsUpgrade: false };
    } catch {
      return { valid: false, needsUpgrade: false };
    }
  }

  if (
    storedHash.startsWith('$2a$') ||
    storedHash.startsWith('$2b$') ||
    storedHash.startsWith('$2y$')
  ) {
    const valid = await bcrypt.compare(password, storedHash);
    return { valid, needsUpgrade: valid };
  }

  return { valid: false, needsUpgrade: false };
}
