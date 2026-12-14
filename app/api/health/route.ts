import { NextResponse } from "next/server";
import { getDb } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { fiberRpc } from "@/lib/server/fiber-rpc";

export async function GET() {
  const env = getServerEnv();
  let dbOk = false;
  try {
    getDb().prepare("SELECT 1").get();
    dbOk = true;
  } catch {
    dbOk = false;
  }

  let fiberOnline = false;
  let fiberError: string | null = null;
  let fiberNodeId: string | null = null;

  if (env.isFiberConfigured) {
    try {
      const info = await fiberRpc.getNodeInfo();
      fiberOnline = true;
      fiberNodeId = info.node_id ?? null;
    } catch (err) {
      fiberOnline = false;
      fiberError = err instanceof Error ? err.message : "Node unreachable";
    }
  }

  return NextResponse.json({
    ok: dbOk,
    database: dbOk ? "sqlite_ready" : "error",
    github: {
      oauthConfigured: env.isGitHubOAuthConfigured,
      appConfigured: env.isGitHubAppConfigured,
      webhookConfigured: env.isGitHubWebhookConfigured,
    },
    fiber: {
      configured: env.isFiberConfigured,
      preimageCustodyConfigured: env.isPreimageCustodyConfigured,
      online: fiberOnline,
      nodeId: fiberNodeId,
      error: fiberError,
    },
  });
}
