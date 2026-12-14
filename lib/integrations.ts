/**
 * Client-side integration adapter querying MergeMint backend status endpoints.
 * Falls back cleanly to disconnected/demo when the backend reports unconfigured.
 */

export type ConnectionState = "connected" | "disconnected" | "not_configured" | "ready";

export interface IntegrationStatus {
  service: "github" | "fiber" | "verifier";
  label: string;
  state: ConnectionState;
  environment: "demo" | "live" | "testnet" | "unconfigured";
  endpoint: string | null;
  detail: string;
  oauthConfigured?: boolean;
  appConfigured?: boolean;
  webhookConfigured?: boolean;
  preimageCustodyConfigured?: boolean;
  nodeId?: string | null;
}

export interface IntegrationOverviewResponse {
  github: IntegrationStatus;
  fiber: IntegrationStatus;
  verifier: IntegrationStatus;
}

export async function getIntegrationOverview(
  fiberEndpoint: string | null = null
): Promise<IntegrationOverviewResponse> {
  try {
    const res = await fetch("/api/integrations/status", { cache: "no-store" });
    if (res.ok) {
      return (await res.json()) as IntegrationOverviewResponse;
    }
  } catch {
    // Fall through to honest disconnected defaults
  }

  return {
    github: {
      service: "github",
      label: "GitHub App & Webhooks",
      state: "disconnected",
      environment: "demo",
      endpoint: null,
      detail:
        "No GitHub App installation token or webhook secret is configured.",
    },
    fiber: {
      service: "fiber",
      label: "Nervos Fiber Node",
      state: fiberEndpoint ? "disconnected" : "not_configured",
      environment: "demo",
      endpoint: fiberEndpoint,
      detail:
        "No live Fiber RPC node is connected. Payment states shown across the app are labelled sample fixtures.",
    },
    verifier: {
      service: "verifier",
      label: "MergeMint Verifier",
      state: "not_configured",
      environment: "demo",
      endpoint: null,
      detail:
        "Deterministic PR, CI, and snapshot verification runs in demo fixture mode.",
    },
  };
}
