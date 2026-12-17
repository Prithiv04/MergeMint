import crypto from "crypto";
import { getServerEnv } from "@/lib/server/env";

function deriveAesKey(rawKey: string): Buffer {
  return crypto.createHash("sha256").update(rawKey, "utf8").digest();
}

export function generatePreimageAndHash(): {
  preimageHex: string;
  paymentHashHex: string;
} {
  const preimage = crypto.randomBytes(32);
  const hash = crypto.createHash("sha256").update(preimage).digest();
  return {
    preimageHex: `0x${preimage.toString("hex")}`,
    paymentHashHex: `0x${hash.toString("hex")}`,
  };
}

export function encryptWithSecret(plaintext: string, rawSecret: string): string {
  const key = deriveAesKey(rawSecret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

export function decryptWithSecret(payload: string, rawSecret: string): string {
  const parts = payload.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted payload.");
  }
  const [ivHex, tagHex, dataHex] = parts;
  const key = deriveAesKey(rawSecret);
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function encryptPreimage(preimageHex: string): string {
  const { preimageEncryptionKey } = getServerEnv();
  if (!preimageEncryptionKey) {
    throw new Error(
      "PREIMAGE_ENCRYPTION_KEY is required to encrypt Fiber payment preimages."
    );
  }
  return encryptWithSecret(preimageHex, preimageEncryptionKey);
}

export function decryptPreimage(payload: string): string {
  const { preimageEncryptionKey } = getServerEnv();
  if (!preimageEncryptionKey) {
    throw new Error(
      "PREIMAGE_ENCRYPTION_KEY is required to decrypt Fiber payment preimages."
    );
  }
  return decryptWithSecret(payload, preimageEncryptionKey);
}

export function verifyGitHubWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader || !secret) return false;
  if (!signatureHeader.startsWith("sha256=")) return false;
  const expected = `sha256=${crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex")}`;

  const a = Buffer.from(signatureHeader, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function sha256Hex(content: Buffer | string): string {
  return `sha256:${crypto.createHash("sha256").update(content).digest("hex")}`;
}

export interface SessionPayload {
  userId: string;
  handle: string;
  name: string;
  avatarUrl: string | null;
  exp: number;
}

export function signSessionToken(payload: SessionPayload): string {
  const { sessionSecret } = getServerEnv();
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET is required for session signing.");
  }
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", sessionSecret)
    .update(encoded, "utf8")
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const { sessionSecret } = getServerEnv();
  if (!sessionSecret || !token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", sessionSecret)
    .update(encoded, "utf8")
    .digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function shouldUseSecureCookie(
  requestProtocol?: string | null,
  appUrl?: string | null
): boolean {
  if (requestProtocol) {
    return requestProtocol === "https:";
  }
  if (appUrl) {
    return appUrl.startsWith("https://");
  }
  return process.env.NODE_ENV === "production";
}

export function getAuthCookieOptions(maxAge: number, secure: boolean) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
    secure,
  };
}

export function encryptGitHubTokenCookie(accessToken: string): string {
  const { sessionSecret } = getServerEnv();
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET is required to encrypt OAuth token cookie.");
  }
  const cleanToken = accessToken.trim();
  if (!cleanToken) {
    throw new Error("GitHub OAuth access token cannot be empty.");
  }
  return encryptWithSecret(cleanToken, sessionSecret);
}

export function decryptGitHubTokenCookie(rawCookieValue: string): string | null {
  const { sessionSecret } = getServerEnv();
  if (!sessionSecret || !rawCookieValue) return null;
  try {
    const token = decryptWithSecret(rawCookieValue, sessionSecret).trim();
    return token.length > 0 ? token : null;
  } catch {
    return null;
  }
}
