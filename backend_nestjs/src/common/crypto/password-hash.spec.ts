import { hashPasswordArgon2id, verifyPasswordHash } from './password-hash';
import * as bcrypt from 'bcrypt';

describe('password-hash (Argon2id)', () => {
  it('hashes with argon2id PHC format and verifies', async () => {
    const hash = await hashPasswordArgon2id('S3cure-Pass!');
    expect(hash.startsWith('$argon2id$v=19$m=65536,t=3,p=2$')).toBe(true);
    await expect(verifyPasswordHash('S3cure-Pass!', hash)).resolves.toEqual({
      valid: true,
      needsUpgrade: false,
    });
    await expect(verifyPasswordHash('wrong', hash)).resolves.toMatchObject({ valid: false });
  });

  it('accepts legacy bcrypt hashes and flags them for upgrade', async () => {
    const legacy = await bcrypt.hash('OldPass123', 4);
    await expect(verifyPasswordHash('OldPass123', legacy)).resolves.toEqual({
      valid: true,
      needsUpgrade: true,
    });
    await expect(verifyPasswordHash('nope', legacy)).resolves.toMatchObject({ valid: false });
  });

  it('rejects missing or malformed hashes', async () => {
    await expect(verifyPasswordHash('x', null)).resolves.toMatchObject({ valid: false });
    await expect(verifyPasswordHash('x', '$argon2id$broken')).resolves.toMatchObject({
      valid: false,
    });
  });
});
