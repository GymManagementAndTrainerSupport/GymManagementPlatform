/** NFR-01: Passwords are hashed exclusively with Argon2id. */
export async function hashPassword(plain: string): Promise<string> {
  const { default: argon2 } = await import('argon2');
  return await argon2.hash(plain, { type: argon2.argon2id });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  const { default: argon2 } = await import('argon2');
  return await argon2.verify(hash, plain);
}
