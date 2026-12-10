import argon2 from 'argon2';

/** NFR-01: Passwords are hashed exclusively with Argon2id. */
export async function hashPassword(plain: string): Promise<string> {
  return await argon2.hash(plain, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  return await argon2.verify(hash, plain);
}
