import { getServerEnv, type FiberNetwork } from "@/lib/server/env";

export type FiberRpcInvoiceStatus =
  | "Open"
  | "Received"
  | "Settled"
  | "Cancelled"
  | "Expired";

export type FiberPaymentStatus = "Created" | "Inflight" | "Success" | "Failed";

export interface FiberNodeInfoResult {
  node_id?: string;
  node_name?: string | null;
  version?: string;
  chain_hash?: string;
  simulated?: boolean;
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
  simulated?: boolean;
}

export interface FiberGetInvoiceResult {
  invoice_address: string;
  status: FiberRpcInvoiceStatus;
  invoice?: FiberInvoiceResult["invoice"];
  simulated?: boolean;
}

export interface FiberSendPaymentResult {
  payment_hash: string;
  status: FiberPaymentStatus;
  fee?: string;
  failed_error?: string | null;
  simulated?: boolean;
}

export interface FiberParsedInvoice {
  currency: string;
  amountHex: string | null;
  paymentHash: string;
  network: FiberNetwork;
}

export interface FiberClient {
  readonly isSimulated: boolean;
  getNodeInfo(): Promise<FiberNodeInfoResult>;
  createHoldInvoice(input: {
    amountHex: string;
    currency?: string;
    description: string;
    expirySeconds: number;
    paymentHash: string;
  }): Promise<FiberInvoiceResult>;
  getInvoice(paymentHash: string): Promise<FiberGetInvoiceResult>;
  settleInvoice(
    paymentHash: string,
    paymentPreimage: string
  ): Promise<{ status?: string; simulated?: boolean }>;
  cancelInvoice(
    paymentHash: string
  ): Promise<{ status?: string; simulated?: boolean }>;
  sendPayment(input: {
    invoice: string;
    requestId: string;
  }): Promise<FiberSendPaymentResult>;
}

export class FiberRpcError extends Error {
  code: string;
  constructor(message: string, code = "FIBER_RPC_ERROR") {
    super(message);
    this.name = "FiberRpcError";
    this.code = code;
  }
}

export function validateFiberInvoiceFormat(
  invoiceString: string,
  expectedNetwork: FiberNetwork
): { network: FiberNetwork } {
  const trimmed = invoiceString.trim().toLowerCase();
  if (trimmed.startsWith("fibb")) {
    throw new FiberRpcError(
      "Mainnet Fiber invoices (fibb...) are disallowed in this MVP.",
      "MAINNET_DISALLOWED"
    );
  }
  const expectedPrefix = expectedNetwork === "devnet" ? "fibd" : "fibt";
  if (!trimmed.startsWith(expectedPrefix) || trimmed.length < 32) {
    throw new FiberRpcError(
      `Expected a valid ${expectedNetwork} Fiber invoice starting with '${expectedPrefix}'.`,
      "INVALID_INVOICE_FORMAT"
    );
  }
  return { network: expectedNetwork };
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
      jsonrpc?: string;
      result?: T;
      error?: { code?: number; message?: string };
    };

    if (!json || typeof json !== "object") {
      throw new FiberRpcError("Invalid JSON-RPC response payload.", "BAD_RPC");
    }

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

export const fiberRpc: FiberClient = {
  isSimulated: false,

  async getNodeInfo() {
    return rpcCall<FiberNodeInfoResult>("node_info", []);
  },

  async createHoldInvoice(input) {
    const { fiberCurrency, fiberNetwork } = getServerEnv();
    const defaultCurrency =
      fiberNetwork === "devnet" ? "Fibd" : fiberCurrency || "Fibt";
    return rpcCall<FiberInvoiceResult>("new_invoice", [
      {
        amount: input.amountHex,
        currency: input.currency || defaultCurrency,
        description: input.description,
        expiry: `0x${Math.max(60, input.expirySeconds).toString(16)}`,
        payment_hash: input.paymentHash,
        hash_algorithm: "sha256",
      },
    ]);
  },

  async getInvoice(paymentHash) {
    return rpcCall<FiberGetInvoiceResult>("get_invoice", [
      { payment_hash: paymentHash },
    ]);
  },

  async settleInvoice(paymentHash, paymentPreimage) {
    return rpcCall<{ status?: string }>("settle_invoice", [
      {
        payment_hash: paymentHash,
        payment_preimage: paymentPreimage,
      },
    ]);
  },

  async cancelInvoice(paymentHash) {
    return rpcCall<{ status?: string }>("cancel_invoice", [
      { payment_hash: paymentHash },
    ]);
  },

  async sendPayment(input) {
    const { fiberNetwork } = getServerEnv();
    validateFiberInvoiceFormat(input.invoice, fiberNetwork);
    return rpcCall<FiberSendPaymentResult>("send_payment", [
      {
        invoice: input.invoice,
        request_id: input.requestId,
      },
    ]);
  },
};
