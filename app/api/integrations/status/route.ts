import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/server/env";
import { fiberRpc } from "@/lib/server/fiber-rpc";

export async function GET() {
  const env = getServerEnv();

  let fiberState: "connected" | "disconnected" | "not_configured" =
    env.isFiberConfigured ? "disconnected" : "not_configured";
  let fiberDetail =
    "No live Fiber RPC node is configured. Payment states shown in demo mode are sample fixtures.";
  let nodeId: string | null = null;

  if (env.isFiberConfigured) {
    try {
      const info = await fiberRpc.getNodeInfo();
      fiberState = "connected";
      nodeId = info.node_id ?? null;
      fiberDetail = `Connected to Fiber node${nodeId ? ` (${nodeId.slice(0, 12)}…)` : ""}.`;
    } catch (err) {
      fiberState = "disconnected";
      fiberDetail =
        err instanceof Error
          ? `Fiber RPC configured but unreachable: ${err.message}`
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
      preimageCustodyConfigured: env.isPreimageCustodyConfigured,
      environment: fiberState === "connected" ? "testnet" : "demo",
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
