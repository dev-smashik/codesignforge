import "server-only";

import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import nodemailer, { type SendMailOptions } from "nodemailer";
import { prisma } from "@/lib/prisma";

const SETTINGS_ID = "primary";
const PASSWORD_AAD = Buffer.from("codesign-forge:smtp-password:v1");

export type SmtpSettings = {
  host: string;
  port: number;
  username: string;
  fromAddress: string;
  password: string;
};

export type PublicSmtpSettings = Omit<SmtpSettings, "password"> & {
  configured: boolean;
  passwordConfigured: boolean;
};

function encryptionKey() {
  // Dedicated secret preferred; fall back to the session secret so existing
  // ciphertext stays decryptable until SMTP_ENCRYPTION_SECRET is configured.
  // The HKDF salt/info are unchanged, so the derived key is identical when
  // falling back — rotating the session secret alone no longer breaks (or
  // silently re-keys) the stored SMTP password once the dedicated secret is set.
  const secret = process.env.SMTP_ENCRYPTION_SECRET || process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("SMTP_ENCRYPTION_SECRET (or ADMIN_SESSION_SECRET) is required to encrypt SMTP credentials.");
  return Buffer.from(hkdfSync("sha256", Buffer.from(secret), Buffer.from("codesign-forge"), Buffer.from("smtp-settings-aes-256-gcm-v1"), 32));
}

function encryptPassword(password: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(PASSWORD_AAD);
  const encrypted = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

function keyFromSecret(secret: string) {
  return Buffer.from(hkdfSync("sha256", Buffer.from(secret), Buffer.from("codesign-forge"), Buffer.from("smtp-settings-aes-256-gcm-v1"), 32));
}

function tryDecrypt(value: string, key: Buffer) {
  const [encodedIv, encodedTag, encodedCiphertext] = value.split(".");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(encodedIv, "base64url"));
  decipher.setAAD(PASSWORD_AAD);
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encodedCiphertext, "base64url")), decipher.final()]).toString("utf8");
}

function decryptPassword(value: string) {
  const [encodedIv, encodedTag, encodedCiphertext] = value.split(".");
  if (!encodedIv || !encodedTag || !encodedCiphertext) throw new Error("Saved SMTP password is invalid. Please enter it again.");
  // Primary key first; if a dedicated secret was configured after the
  // password was stored under the session-secret-derived key, fall back to
  // that legacy key so existing ciphertext keeps working (it is re-encrypted
  // under the primary key on the next settings save).
  try {
    return tryDecrypt(value, encryptionKey());
  } catch {
    const legacy = process.env.ADMIN_SESSION_SECRET;
    const dedicated = process.env.SMTP_ENCRYPTION_SECRET;
    if (!legacy || legacy === dedicated) throw new Error("Saved SMTP password is invalid. Please enter it again.");
    return tryDecrypt(value, keyFromSecret(legacy));
  }
}

function addressOnly(value: string | undefined, fallback: string) {
  if (!value) return fallback;
  const bracketAddress = value.match(/<([^<>]+)>/);
  return (bracketAddress?.[1] ?? value).trim();
}

export function getEnvironmentSmtpSettings(): SmtpSettings | null {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const username = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  if (!host || !username || !password || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return {
    host,
    port,
    username,
    password,
    fromAddress: addressOnly(process.env.CONTACT_FROM_EMAIL, username),
  };
}

export async function getSmtpSettings(): Promise<SmtpSettings | null> {
  const row = await prisma.smtpConfiguration.findUnique({ where: { id: SETTINGS_ID } });
  if (row) return {
    host: row.host,
    port: row.port,
    username: row.username,
    fromAddress: row.fromAddress,
    password: decryptPassword(row.encryptedPassword),
  };
  return getEnvironmentSmtpSettings();
}

export async function getSmtpSettingsForDelivery() {
  try {
    return await getSmtpSettings();
  } catch (error) {
    const environmentSettings = getEnvironmentSmtpSettings();
    if (environmentSettings) {
      console.error("Could not read saved SMTP settings; using private environment settings.", error instanceof Error ? error.message : "Unknown database error");
      return environmentSettings;
    }
    throw error;
  }
}

export async function getPublicSmtpSettings(): Promise<PublicSmtpSettings> {
  const settings = await getSmtpSettings();
  return settings
    ? { host: settings.host, port: settings.port, username: settings.username, fromAddress: settings.fromAddress, configured: true, passwordConfigured: true }
    : { host: process.env.SMTP_HOST ?? "mail.codesignforge.com", port: Number(process.env.SMTP_PORT || 465), username: process.env.SMTP_USER ?? "hello@codesignforge.com", fromAddress: addressOnly(process.env.CONTACT_FROM_EMAIL, process.env.SMTP_USER ?? "hello@codesignforge.com"), configured: false, passwordConfigured: false };
}

export async function saveSmtpSettings(input: Omit<SmtpSettings, "password"> & { password?: string }) {
  const existing = await prisma.smtpConfiguration.findUnique({ where: { id: SETTINGS_ID } });
  const environmentSettings = getEnvironmentSmtpSettings();
  const password = input.password || (existing ? decryptPassword(existing.encryptedPassword) : environmentSettings?.password);
  if (!password) throw new Error("Enter the SMTP mailbox password before saving settings.");

  const encryptedPassword = encryptPassword(password);
  const row = await prisma.smtpConfiguration.upsert({
    where: { id: SETTINGS_ID },
    create: { id: SETTINGS_ID, host: input.host, port: input.port, username: input.username, fromAddress: input.fromAddress, encryptedPassword },
    update: { host: input.host, port: input.port, username: input.username, fromAddress: input.fromAddress, encryptedPassword },
  });
  return {
    host: row.host,
    port: row.port,
    username: row.username,
    fromAddress: row.fromAddress,
    configured: true,
    passwordConfigured: true,
  } satisfies PublicSmtpSettings;
}

export async function sendSmtpMail(settings: SmtpSettings, message: SendMailOptions) {
  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.port === 465,
    auth: { user: settings.username, pass: settings.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  try {
    return await transporter.sendMail({ from: { name: "Codesign Forge", address: settings.fromAddress }, ...message });
  } finally {
    transporter.close();
  }
}
