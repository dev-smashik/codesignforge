import "server-only";
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { generateTotpSecret, verifyTotpCode } from "@/lib/totp";

// TOTP secret storage: single row, AES-256-GCM encrypted with a key derived
// from ADMIN_SESSION_SECRET (same pattern as SMTP credentials). Recovery
// codes are stored only as SHA-256 hashes and are single-use.

const SETTING_ID = "primary";
const TOTP_AAD = Buffer.from("codesign-forge:admin-totp:v1");

function encryptionKey() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is required to store the TOTP secret.");
  return Buffer.from(hkdfSync("sha256", Buffer.from(secret), Buffer.from("codesign-forge"), Buffer.from("admin-totp-aes-256-gcm-v1"), 32));
}

function encryptSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(TOTP_AAD);
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

function decryptSecret(value: string): string {
  const [encodedIv, encodedTag, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext) throw new Error("Stored TOTP secret is invalid.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(encodedIv, "base64url"));
  decipher.setAAD(TOTP_AAD);
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encodedCiphertext, "base64url")), decipher.final()]).toString("utf8");
}

export async function getTotpSetting() {
  return prisma.adminTotp.findUnique({ where: { id: SETTING_ID } });
}

export async function isTotpEnabled(): Promise<boolean> {
  const row = await getTotpSetting();
  return Boolean(row?.enabled);
}

export async function startTotpSetup(): Promise<string> {
  const secret = generateTotpSecret();
  await prisma.adminTotp.upsert({
    where: { id: SETTING_ID },
    create: { id: SETTING_ID, secretEncrypted: encryptSecret(secret), enabled: false },
    update: { secretEncrypted: encryptSecret(secret), enabled: false },
  });
  return secret;
}

function hashRecoveryCode(code: string): string {
  return createHash("sha256").update(code.replace(/[\s-]/g, "").toUpperCase()).digest("hex");
}

const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function generateRecoveryCodes(): Promise<string[]> {
  const codes: string[] = [];
  const rows: { codeHash: string }[] = [];
  await prisma.adminRecoveryCode.deleteMany({});
  for (let i = 0; i < 10; i += 1) {
    const pick = (n: number) => Array.from(randomBytes(n), (b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length]).join("");
    const code = `${pick(4)}-${pick(4)}`;
    codes.push(code);
    rows.push({ codeHash: hashRecoveryCode(code) });
  }
  await prisma.adminRecoveryCode.createMany({ data: rows });
  return codes;
}

export async function countUnusedRecoveryCodes(): Promise<number> {
  return prisma.adminRecoveryCode.count({ where: { usedAt: null } });
}

export async function confirmTotpSetup(code: string): Promise<boolean> {
  const row = await getTotpSetting();
  if (!row || row.enabled) return false;
  if (!verifyTotpCode(decryptSecret(row.secretEncrypted), code)) return false;
  await prisma.adminTotp.update({ where: { id: SETTING_ID }, data: { enabled: true } });
  return true;
}

export async function disableTotp(): Promise<void> {
  await prisma.adminRecoveryCode.deleteMany({});
  await prisma.adminTotp.deleteMany({ where: { id: SETTING_ID } });
}

/** Accepts either a current TOTP code or an unused recovery code. */
export async function verifySecondFactor(code: string): Promise<boolean> {
  const row = await getTotpSetting();
  if (!row?.enabled) return false;

  const clean = code.trim();
  if (/^\d{6}$/.test(clean.replace(/\s+/g, "")) && verifyTotpCode(decryptSecret(row.secretEncrypted), clean)) {
    return true;
  }
  const recovery = await prisma.adminRecoveryCode.findFirst({
    where: { codeHash: hashRecoveryCode(clean), usedAt: null },
  });
  if (!recovery) return false;
  await prisma.adminRecoveryCode.update({ where: { id: recovery.id }, data: { usedAt: new Date() } });
  return true;
}
