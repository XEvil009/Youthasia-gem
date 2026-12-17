import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const RECOVERY_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const TOTP_PERIOD_SECONDS = 30;
const TOTP_DIGITS = 6;

export function generateBase32Secret(byteLength = 20): string {
  const bytes = randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function decodeBase32(input: string): Buffer {
  const cleaned = input.trim().toUpperCase().replace(/=+$/g, "").replace(/[\s-]+/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of cleaned) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) {
      throw new Error("Invalid Base32 TOTP secret.");
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return Buffer.from(bytes);
}

export function computeTotpStep(timestampMs = Date.now()): number {
  return Math.floor(timestampMs / 1000 / TOTP_PERIOD_SECONDS);
}

export function generateTotpCodeForStep(secretBase32: string, step: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  const bigStep = BigInt(step);
  counter.writeBigUInt64BE(bigStep, 0);

  const hmac = createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, "0");
}

export function generateTotpCode(
  secretBase32: string,
  timestampMs = Date.now(),
  stepOffset = 0,
): string {
  return generateTotpCodeForStep(secretBase32, computeTotpStep(timestampMs) + stepOffset);
}

export function verifyTotpCode(input: {
  secretBase32: string;
  code: string;
  timestampMs?: number;
  lastAcceptedStep?: number | null;
}): { valid: true; step: number } | { valid: false } {
  const cleanCode = input.code.trim().replace(/[\s-]+/g, "");
  if (!/^\d{6}$/.test(cleanCode)) {
    return { valid: false };
  }

  const baseStep = computeTotpStep(input.timestampMs ?? Date.now());
  const codeBuf = Buffer.from(cleanCode, "utf8");

  for (const offset of [-1, 0, 1]) {
    const candidateStep = baseStep + offset;
    if (
      typeof input.lastAcceptedStep === "number" &&
      candidateStep <= input.lastAcceptedStep
    ) {
      continue;
    }
    const expected = generateTotpCodeForStep(input.secretBase32, candidateStep);
    const expectedBuf = Buffer.from(expected, "utf8");
    if (codeBuf.length === expectedBuf.length && timingSafeEqual(codeBuf, expectedBuf)) {
      return { valid: true, step: candidateStep };
    }
  }

  return { valid: false };
}

export function buildOtpAuthUri(input: {
  secretBase32: string;
  email: string;
  issuer?: string;
}): string {
  const issuer = input.issuer?.trim() || "Youthasia Consultancy Services";
  const label = encodeURIComponent(`${issuer}:${input.email.trim().toLowerCase()}`);
  const params = new URLSearchParams({
    secret: input.secretBase32,
    issuer,
    algorithm: "SHA1",
    digits: String(TOTP_DIGITS),
    period: String(TOTP_PERIOD_SECONDS),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

function deriveAesKey(keyMaterial: Buffer): Buffer {
  return createHash("sha256").update("ycs-totp-aes256:").update(keyMaterial).digest();
}

export function encryptMfaSecret(secretBase32: string, keyMaterial: Buffer): string {
  const key = deriveAesKey(keyMaterial);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(secretBase32, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptMfaSecret(payload: string, keyMaterial: Buffer): string | null {
  const parts = payload.split(".");
  if (parts.length !== 3) return null;
  const [ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) return null;

  try {
    const key = deriveAesKey(keyMaterial);
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const ciphertext = Buffer.from(dataB64, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const bytes = randomBytes(8);
    let raw = "";
    for (let j = 0; j < 8; j += 1) {
      raw += RECOVERY_ALPHABET[bytes[j] % RECOVERY_ALPHABET.length];
    }
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4, 8)}`);
  }
  return codes;
}

function normalizeRecoveryCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashRecoveryCode(
  code: string,
  userId: string,
  keyMaterial: Buffer,
): string {
  return createHmac("sha256", keyMaterial)
    .update(`mfa-rec:${userId}:${normalizeRecoveryCode(code)}`)
    .digest("hex");
}

export function consumeRecoveryCode(input: {
  code: string;
  userId: string;
  keyMaterial: Buffer;
  storedHashes: readonly string[];
}): { matched: boolean; remainingHashes: string[] } {
  const clean = normalizeRecoveryCode(input.code);
  if (clean.length < 6) {
    return { matched: false, remainingHashes: [...input.storedHashes] };
  }
  const candidateDigest = createHash("sha256")
    .update(hashRecoveryCode(clean, input.userId, input.keyMaterial), "utf8")
    .digest();

  let matchedIndex = -1;
  for (let i = 0; i < input.storedHashes.length; i += 1) {
    const itemDigest = createHash("sha256")
      .update(input.storedHashes[i], "utf8")
      .digest();
    if (
      itemDigest.length === candidateDigest.length &&
      timingSafeEqual(itemDigest, candidateDigest)
    ) {
      matchedIndex = i;
    }
  }

  if (matchedIndex === -1) {
    return { matched: false, remainingHashes: [...input.storedHashes] };
  }

  return {
    matched: true,
    remainingHashes: input.storedHashes.filter((_, idx) => idx !== matchedIndex),
  };
}
