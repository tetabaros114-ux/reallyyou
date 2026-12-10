import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

function key(): Buffer {
  const k = process.env.CHAT_ENCRYPTION_KEY;
  if (k) {
    const buf = Buffer.from(k, "base64");
    if (buf.length !== 32) throw new Error("CHAT_ENCRYPTION_KEY trebuie să fie 32 de bytes în base64.");
    return buf;
  }
  if (process.env.NODE_ENV === "production") throw new Error("Lipsește CHAT_ENCRYPTION_KEY.");
  return createHash("sha256").update("reallyyou-dev-key").digest();
}

/** AES-256-GCM: iv(12) | tag(16) | ciphertext */
export function encrypt(plain: string): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]);
}

export function decrypt(buf: Buffer): string {
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString("utf8");
}

export const newToken = () => randomBytes(24).toString("base64url");
export const newId = () => randomBytes(9).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export function tokenMatches(token: string | null | undefined, hash: string): boolean {
  if (!token) return false;
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
