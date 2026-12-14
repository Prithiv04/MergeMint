import { getServerEnv } from "@/lib/server/env";

export type FiberRpcInvoiceStatus =
  | "Open"
  | "Received"
  | "Settled"
  | "Cancelled"
  | "Expired";

export interface FiberNodeInfoResult {
  node_id?: string;
  node_name?: string | null;
  version?: string;
  chain_hash?: string;
  open_channel_auto_accept_min_ckb_funding_amount?: string;
}

export interface FiberInvoiceResult {
  invoice_address: string;
  invoice: {
    currency: string;
    amount?: string;
    data: {
      timestamp: string;
      payment_hash: string;
    };
  };
}

export interface FiberGetInvoiceResult {
  invoice_address: string;
  status: FiberRpcInvoiceStatus;
  invoice?: FiberInvoiceResult["invoice"];
}

export class FiberRpcError extends Error {
  code: string;
  constructor(message: string, code = "FIBER_RPC_ERROR") {
    super(message);
    this.name = "FiberRpcError";
    this.code = code;
  }
}

async function rpcCall<T>(method: string, params: unknown[]): Promise<T> {
  const { fiberRpcUrl, fiberRpcToken } = getServerEnv();
  if (!fiberRpcUrl) {
    throw new FiberRpcError(
      "FIBER_RPC_URL is not configured. Cannot communicate with a Fiber node.",
      "NOT_CONFIGURED"
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (fiberRpcToken) {
      headers.Authorization = `Bearer ${fiberRpcToken}`;
    }

    const res = await fetch(fiberRpcUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: Date.now(),
        method,
        params,
      }),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new FiberRpcError(
        `Fiber RPC HTTP ${res.status}: ${res.statusText}`,
        "HTTP_ERROR"
      );
    }

    const json = (await res.json()) as {
      result?: T;
      error?: { code?: number; message?: string };
    };

    if (json.error) {
      throw new FiberRpcError(
        json.error.message || `RPC error ${json.error.code ?? ""}`,
        "RPC_REJECTED"
      );
    }

    if (json.result === undefined) {
      throw new FiberRpcError("Fiber RPC returned an empty result.", "EMPTY");
    }

    return json.result;
  } catch (err) {
    if (err instanceof FiberRpcError) throw err;
    throw new FiberRpcError(
      err instanceof Error ? err.message : "Unable to reach Fiber node.",
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timer);
  }
}

export const fiberRpc = {
  async getNodeInfo() {
    return rpcCall<FiberNodeInfoResult>("node_info", []);
  },

  async createHoldInvoice(input: {
    amountHex: string;
    currency?: string;
    description: string;
    expirySeconds: number;
    paymentHash: string;
  }) {
    const { fiberCurrency } = getServerEnv();
    return rpcCall<FiberInvoiceResult>("new_invoice", [
      {
        amount: input.amountHex,
        currency: input.currency || fiberCurrency,
        description: input.description,
        expiry: `0x${Math.max(60, input.expirySeconds).toString(16)}`,
        payment_hash: input.paymentHash,
        hash_algorithm: "sha256",
      },
    ]);
  },

  async getInvoice(paymentHash: string) {
    return rpcCall<FiberGetInvoiceResult>("get_invoice", [
      { payment_hash: paymentHash },
    ]);
  },

  async settleInvoice(paymentHash: string, paymentPreimage: string) {
    return rpcCall<{ status?: string }>("settle_invoice", [
      {
        payment_hash: paymentHash,
        payment_preimage: paymentPreimage,
      },
    ]);
  },

  async cancelInvoice(paymentHash: string) {
    return rpcCall<{ status?: string }>("cancel_invoice", [
      { payment_hash: paymentHash },
    ]);
  },
};
