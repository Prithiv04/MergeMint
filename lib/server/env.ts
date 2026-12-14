import path from "path";

export function getServerEnv() {
  const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(
    /\/+$/,
    ""
  );
  const databasePath =
    process.env.DATABASE_PATH ||
    path.join(process.cwd(), ".data", "mergemint.db");

  const sessionSecret = process.env.SESSION_SECRET || "";
  const preimageEncryptionKey = process.env.PREIMAGE_ENCRYPTION_KEY || "";

  const githubClientId = process.env.GITHUB_CLIENT_ID || "";
  const githubClientSecret = process.env.GITHUB_CLIENT_SECRET || "";
  const githubAppId = process.env.GITHUB_APP_ID || "";
  const githubPrivateKey = (process.env.GITHUB_PRIVATE_KEY || "").replace(
    /\\n/g,
    "\n"
  );
  const githubWebhookSecret = process.env.GITHUB_WEBHOOK_SECRET || "";

  const fiberRpcUrl = process.env.FIBER_RPC_URL || "";
  const fiberRpcToken = process.env.FIBER_RPC_TOKEN || "";
  const fiberCurrency = process.env.FIBER_CURRENCY || "Fibt";

  return {
    appUrl,
    databasePath,
    sessionSecret,
    preimageEncryptionKey,
    githubClientId,
    githubClientSecret,
    githubAppId,
    githubPrivateKey,
    githubWebhookSecret,
    fiberRpcUrl,
    fiberRpcToken,
    fiberCurrency,
    isGitHubOAuthConfigured: Boolean(githubClientId && githubClientSecret),
    isGitHubAppConfigured: Boolean(githubAppId && githubPrivateKey),
    isGitHubWebhookConfigured: Boolean(githubWebhookSecret),
    isFiberConfigured: Boolean(fiberRpcUrl),
    isPreimageCustodyConfigured: Boolean(preimageEncryptionKey),
  };
}
