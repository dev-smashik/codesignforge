import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { verifyTotpCode } from "@/lib/totp";

const aad = Buffer.from("codesign-forge:team-totp:v1");
function key() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is required.");
  return Buffer.from(hkdfSync("sha256", Buffer.from(secret), Buffer.from("codesign-forge"), Buffer.from("team-totp-aes-256-gcm-v1"), 32));
}
export function encryptTeamTotp(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(aad);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(b => b.toString("base64url")).join(".");
}
export function decryptTeamTotp(value: string) {
  const [iv, tag, data] = value.split(".").map(s => Buffer.from(s, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAAD(aad);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}
export function verifyTeamTotp(encrypted: string | null, code: string) {
  if (!encrypted) return false;
  try { return verifyTotpCode(decryptTeamTotp(encrypted), code); } catch { return false; }
}
