import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/server/env";
import {
  assertValidFiberNodeNetwork,
  fiberRpc,
} from "@/lib/server/fiber-rpc";

export async function GET() {
  const env = getServerEnv();

  let fiberState: "connected" | "disconnected" | "not_configured" =
    env.isFiberConfigured ? "disconnected" : "not_configured";
  let fiberDetail =
    "No live Fiber RPC node is configured. Configure FIBER_RPC_URL for CKB testnet hold invoices.";
  let nodeId: string | null = null;
  let chainHash: string | null = null;
  let peersCount: number | null = null;
  let channelCount: number | null = null;

  if (env.isFiberConfigured) {
    try {
      const info = await fiberRpc.getNodeInfo();
      const verified = assertValidFiberNodeNetwork(info, env.fiberNetwork);
      fiberState = "connected";
      nodeId = verified.pubkey;
      chainHash = verified.chainHash;
      peersCount = info.peers_count ? Number.parseInt(info.peers_count, 16) : null;
      channelCount = info.channel_count
        ? Number.parseInt(info.channel_count, 16)
        : null;
      fiberDetail = `Connected to Fiber ${env.fiberNetwork} node (${verified.pubkey.slice(0, 12)}…)${peersCount !== null ? ` · ${peersCount} peers` : ""}${channelCount !== null ? `, ${channelCount} channels` : ""}.`;
    } catch (err) {
      fiberState = "disconnected";
      fiberDetail =
        err instanceof Error
          ? `Fiber RPC unavailable or rejected: ${err.message}`
          : "Fiber RPC configured but unreachable.";
    }
  }

  return NextResponse.json({
    github: {
      service: "github",
      label: "GitHub App & Webhooks",
      state:
        env.isGitHubAppConfigured && env.isGitHubWebhookConfigured
          ? "connected"
          : "disconnected",
      oauthConfigured: env.isGitHubOAuthConfigured,
      appConfigured: env.isGitHubAppConfigured,
      webhookConfigured: env.isGitHubWebhookConfigured,
      environment: env.isGitHubAppConfigured ? "live" : "demo",
      detail: env.isGitHubAppConfigured
        ? "GitHub App credentials configured."
        : "No GitHub App installation token or webhook secret is configured.",
    },
    fiber: {
      service: "fiber",
      label: "Nervos Fiber Node",
      state: fiberState,
      nodeId,
      chainHash,
      peersCount,
      channelCount,
      preimageCustodyConfigured: env.isPreimageCustodyConfigured,
      environment: fiberState === "connected" ? env.fiberNetwork : "unconfigured",
      detail: fiberDetail,
    },
    verifier: {
      service: "verifier",
      label: "MergeMint Verifier",
      state: env.isGitHubAppConfigured ? "ready" : "not_configured",
      environment: env.isGitHubAppConfigured ? "live" : "demo",
      detail: env.isGitHubAppConfigured
        ? "Deterministic PR, CI, and snapshot verifier ready."
        : "Deterministic PR, CI, and snapshot verification runs in demo fixture mode.",
    },
  });
}
