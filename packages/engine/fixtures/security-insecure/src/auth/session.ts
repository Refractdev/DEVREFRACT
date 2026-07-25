import { createHash } from "crypto";

/** Weak randomness / hashing for security-sensitive values */
export function createSessionToken(): string {
  const token = String(Math.random());
  return token;
}

export function hashPassword(password: string): string {
  const passwordHash = createHash("md5").update(password).digest("hex");
  return passwordHash;
}
