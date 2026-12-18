import path from "path";

export const MIN_SECRET_LENGTH = 32;

export type FiberNetwork = "testnet" | "devnet";

export function getServerEnv() {
  const vercelFallback = process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000";
  const appUrl = (process.env.APP_URL || vercelFallback).replace(
    /\/+$/,
    ""
  );
  const databasePath =
    process.env.DATABASE_PATH ||
    (process.env.VERCEL
      ? path.join("/tmp", ".data", "mergemint.db")
      : path.join(process.cwd(), ".data", "mergemint.db"));

  const sessionSecret = process.env.SESSION_SECRET || "";
  const preimageEncryptionKey = process.env.PREIMAGE_ENCRYPTION_KEY || "";
  const cronSecret = process.env.CRON_SECRET || "";

  const githubClientId = process.env.GITHUB_CLIENT_ID || "";
  const githubClientSecret = process.env.GITHUB_CLIENT_SECRET || "";
  const githubAppId = process.env.GITHUB_APP_ID || "";
  const githubPrivateKey = (process.env.GITHUB_PRIVATE_KEY || "").replace(
    /\\n/g,
    "\n"
  );
  const githubWebhookSecret = process.env.GITHUB_WEBHOOK_SECRET || "";

  const fiberRpcUrl = (process.env.FIBER_RPC_URL || "").trim();
  const fiberRpcToken = process.env.FIBER_RPC_TOKEN || "";
  const rawNetwork = (process.env.FIBER_NETWORK || "testnet").toLowerCase();
  const fiberNetwork: FiberNetwork =
    rawNetwork === "devnet" ? "devnet" : "testnet";
  if (rawNetwork === "mainnet") {
    throw new Error(
      "FIBER_NETWORK=mainnet is explicitly disallowed in this MVP."
    );
  }
  const fiberCurrency = process.env.FIBER_CURRENCY || "Fibt";

  const hasValidSessionSecret = sessionSecret.length >= MIN_SECRET_LENGTH;
  const hasValidPreimageKey =
    preimageEncryptionKey.length >= MIN_SECRET_LENGTH;
  const hasValidCronSecret = cronSecret.length >= MIN_SECRET_LENGTH;

  return {
    appUrl,
    databasePath,
    sessionSecret,
    preimageEncryptionKey,
    cronSecret,
    githubClientId,
    githubClientSecret,
    githubAppId,
    githubPrivateKey,
    githubWebhookSecret,
    fiberRpcUrl,
    fiberRpcToken,
    fiberNetwork,
    fiberCurrency,
    hasValidSessionSecret,
    hasValidPreimageKey,
    hasValidCronSecret,
    isGitHubOAuthConfigured: Boolean(
      githubClientId && githubClientSecret && hasValidSessionSecret
    ),
    isGitHubAppConfigured: Boolean(githubAppId && githubPrivateKey),
    isGitHubWebhookConfigured: Boolean(githubWebhookSecret),
    isFiberConfigured: Boolean(fiberRpcUrl),
    isPreimageCustodyConfigured: hasValidPreimageKey,
  };
}

export function assertLiveSecuritySecrets() {
  const env = getServerEnv();
  if (!env.hasValidSessionSecret) {
    throw new Error(
      `SESSION_SECRET must be set and at least ${MIN_SECRET_LENGTH} characters in live mode.`
    );
  }
  if (!env.hasValidPreimageKey) {
    throw new Error(
      `PREIMAGE_ENCRYPTION_KEY must be set and at least ${MIN_SECRET_LENGTH} characters in live mode.`
    );
  }
}
