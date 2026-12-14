import { getServerEnv, type FiberNetwork } from "@/lib/server/env";

/** Known CKB genesis block hashes used as `chain_hash` in Fiber `node_info`. */
export const CKB_MAINNET_CHAIN_HASH =
  "0x92b197aa1fba0f63633922c61c92375c9c074a93e85963554f5499fe1450d0e5";
export const CKB_TESTNET_CHAIN_HASH =
  "0x10639e0895502b5688a6be8cf69460d76541bfa4821629d86d62ba0aae3f9606";

/** Verified `CkbInvoiceStatus` wire values from `nervosnetwork/fiber`. */
export type FiberRpcInvoiceStatus =
  | "Open"
  | "Received"
  | "Paid"
  | "Cancelled"
  | "Expired";

export type FiberPaymentStatus = "Created" | "Inflight" | "Success" | "Failed";

export interface FiberNodeInfoResult {
  version?: string;
  commit_hash?: string;
  /** Primary identity key field returned by Fiber `node_info`. */
  pubkey?: string;
  /** Legacy/fallback alias if returned by older test harnesses. */
  node_id?: string;
  node_name?: string | null;
  chain_hash?: string;
  channel_count?: string;
  pending_channel_count?: string;
  peers_count?: string;
  synced_to_graph?: boolean | null;
  simulated?: boolean;
}

export interface FiberInvoiceData {
  timestamp: string;
  payment_hash: string;
  attrs?: Array<Record<string, unknown>>;
}

export interface FiberInvoiceBody {
  currency: string;
  amount?: string | null;
  signature?: string | null;
  data: FiberInvoiceData;
}

export interface FiberInvoiceResult {
  invoice_address: string;
  invoice: FiberInvoiceBody;
  simulated?: boolean;
}

export interface FiberParseInvoiceResult {
  invoice: FiberInvoiceBody;
  simulated?: boolean;
}

export interface FiberGetInvoiceResult {
  invoice_address: string;
  status: FiberRpcInvoiceStatus;
  invoice?: FiberInvoiceBody;
  simulated?: boolean;
}

export interface FiberSendPaymentResult {
  payment_hash: string;
  status: FiberPaymentStatus;
  fee?: string;
  failed_error?: string | null;
  created_at?: string;
  last_updated_at?: string;
  simulated?: boolean;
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
  parseInvoice(invoice: string): Promise<FiberParseInvoiceResult>;
  getInvoice(paymentHash: string): Promise<FiberGetInvoiceResult>;
  settleInvoice(
    paymentHash: string,
    paymentPreimage: string
  ): Promise<Record<string, unknown>>;
  cancelInvoice(paymentHash: string): Promise<FiberGetInvoiceResult>;
  sendPayment(input: { invoice: string }): Promise<FiberSendPaymentResult>;
  getPayment(paymentHash: string): Promise<FiberSendPaymentResult>;
}

export class FiberRpcError extends Error {
  code: string;
  constructor(message: string, code = "FIBER_RPC_ERROR") {
    super(message);
    this.name = "FiberRpcError";
    this.code = code;
  }
}

/**
 * Checks whether an observed Fiber invoice `rpc_status` indicates settled funds.
 * Real `nervosnetwork/fiber` returns `"Paid"`; `"Settled"` is retained only for
 * backward compatibility with historical SQLite records.
 */
export function isInvoiceSettledRpcStatus(
  status: string | null | undefined
): boolean {
  return status === "Paid" || status === "Settled";
}

export function assertValidFiberNodeNetwork(
  info: FiberNodeInfoResult,
  expectedNetwork: FiberNetwork
): { pubkey: string; chainHash: string | null } {
  const pubkey = (info.pubkey || info.node_id || "").trim();
  if (!pubkey) {
    throw new FiberRpcError(
      "Fiber node_info did not return a node pubkey.",
      "NODE_UNAVAILABLE"
    );
  }

  const chainHash = info.chain_hash?.trim().toLowerCase() ?? null;
  if (chainHash === CKB_MAINNET_CHAIN_HASH) {
    throw new FiberRpcError(
      "Refused Fiber mainnet node (Lina chain_hash). Only CKB testnet or devnet is allowed.",
      "MAINNET_DISALLOWED"
    );
  }

  if (
    expectedNetwork === "testnet" &&
    chainHash &&
    chainHash !== CKB_TESTNET_CHAIN_HASH
  ) {
    throw new FiberRpcError(
      `Fiber node chain_hash (${chainHash}) does not match CKB testnet (${CKB_TESTNET_CHAIN_HASH}).`,
      "NETWORK_MISMATCH"
    );
  }

  return { pubkey, chainHash };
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

export function assertParsedInvoiceMatchesBounty(
  parsed: FiberParseInvoiceResult,
  expectedShannons: string,
  expectedNetwork: FiberNetwork
): { paymentHash: string; amountHex: string; currency: string } {
  const inv = parsed?.invoice;
  if (!inv || !inv.data?.payment_hash) {
    throw new FiberRpcError(
      "Parsed Fiber invoice is missing payment_hash.",
      "INVALID_INVOICE"
    );
  }

  const currencyLower = (inv.currency || "").toLowerCase();
  if (currencyLower === "fibb") {
    throw new FiberRpcError(
      "Mainnet invoices (Fibb) are explicitly disallowed.",
      "MAINNET_DISALLOWED"
    );
  }
  const expectedCurrency = expectedNetwork === "devnet" ? "fibd" : "fibt";
  if (currencyLower !== expectedCurrency) {
    throw new FiberRpcError(
      `Invoice currency '${inv.currency}' does not match configured network currency '${expectedCurrency}'.`,
      "NETWORK_MISMATCH"
    );
  }

  const attrs = inv.data.attrs ?? [];
  const hasUdt = attrs.some(
    (attr) =>
      attr &&
      typeof attr === "object" &&
      ("udt_script" in attr || "udt_type_script" in attr)
  );
  if (hasUdt) {
    throw new FiberRpcError(
      "UDT invoices are not supported; native CKB invoice is required.",
      "UDT_UNSUPPORTED"
    );
  }

  if (!inv.amount) {
    throw new FiberRpcError(
      "Zero-amount or open-amount invoices are disallowed for contributor payouts.",
      "MISSING_INVOICE_AMOUNT"
    );
  }

  const invoiceAmount = BigInt(inv.amount);
  const bountyAmount = BigInt(expectedShannons);
  if (invoiceAmount !== bountyAmount) {
    throw new FiberRpcError(
      `Invoice amount (${invoiceAmount.toString()} Shannons) does not match bounty reward (${bountyAmount.toString()} Shannons).`,
      "AMOUNT_MISMATCH"
    );
  }

  return {
    paymentHash: inv.data.payment_hash,
    amountHex: inv.amount,
    currency: inv.currency,
  };
}

function sanitizePaymentResult(
  raw: FiberSendPaymentResult & { payment_preimage?: unknown }
): FiberSendPaymentResult {
  // Never propagate learned payment_preimage out of the RPC client
  return {
    payment_hash: raw.payment_hash,
    status: raw.status,
    fee: raw.fee,
    failed_error: raw.failed_error ?? null,
    created_at: raw.created_at,
    last_updated_at: raw.last_updated_at,
    simulated: raw.simulated,
  };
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
  const timer = setTimeout(() => controller.abort(), 10000);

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

  async parseInvoice(invoice) {
    return rpcCall<FiberParseInvoiceResult>("parse_invoice", [{ invoice }]);
  },

  async getInvoice(paymentHash) {
    return rpcCall<FiberGetInvoiceResult>("get_invoice", [
      { payment_hash: paymentHash },
    ]);
  },

  async settleInvoice(paymentHash, paymentPreimage) {
    return rpcCall<Record<string, unknown>>("settle_invoice", [
      {
        payment_hash: paymentHash,
        payment_preimage: paymentPreimage,
      },
    ]);
  },

  async cancelInvoice(paymentHash) {
    return rpcCall<FiberGetInvoiceResult>("cancel_invoice", [
      { payment_hash: paymentHash },
    ]);
  },

  async sendPayment(input) {
    const { fiberNetwork } = getServerEnv();
    validateFiberInvoiceFormat(input.invoice, fiberNetwork);
    const raw = await rpcCall<
      FiberSendPaymentResult & { payment_preimage?: unknown }
    >("send_payment", [{ invoice: input.invoice }]);
    return sanitizePaymentResult(raw);
  },

  async getPayment(paymentHash) {
    const raw = await rpcCall<
      FiberSendPaymentResult & { payment_preimage?: unknown }
    >("get_payment", [{ payment_hash: paymentHash }]);
    return sanitizePaymentResult(raw);
  },
};
