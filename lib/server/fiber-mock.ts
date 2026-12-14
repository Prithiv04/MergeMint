import crypto from "crypto";
import {
  CKB_TESTNET_CHAIN_HASH,
  FiberRpcError,
  type FiberClient,
  type FiberGetInvoiceResult,
  type FiberInvoiceResult,
  type FiberNodeInfoResult,
  type FiberParseInvoiceResult,
  type FiberRpcInvoiceStatus,
  type FiberSendPaymentResult,
} from "@/lib/server/fiber-rpc";

interface MockInvoiceEntry {
  paymentHash: string;
  invoiceAddress: string;
  amountHex: string;
  currency: string;
  status: FiberRpcInvoiceStatus;
  createdAt: string;
}

/**
 * Automated-test-only simulated Fiber client mirroring official `nervosnetwork/fiber`
 * JSON-RPC responses (`Open`/`Received`/`Paid`/`Cancelled`/`Expired`, `parse_invoice`,
 * `get_payment`, `node_info` with `pubkey` + `chain_hash`). Never used in production.
 */
export class MockFiberClient implements FiberClient {
  readonly isSimulated = true;
  private invoices = new Map<string, MockInvoiceEntry>();
  private paymentsByHash = new Map<string, FiberSendPaymentResult>();
  private parsedInvoiceAmounts = new Map<string, string>();
  public chainHashOverride: string | null = null;
  public failNextSendPayment = false;
  public failNextSettleInvoice = false;
  public nextSendPaymentInflight = false;

  async getNodeInfo(): Promise<FiberNodeInfoResult> {
    return {
      pubkey:
        "02mockfiber000000000000000000000000000000000000000000000000000000",
      node_name: "MergeMint-Mock-Testnet-Node (SIMULATED)",
      version: "0.10.1-mock",
      chain_hash: this.chainHashOverride ?? CKB_TESTNET_CHAIN_HASH,
      channel_count: "0x1",
      pending_channel_count: "0x0",
      peers_count: "0x1",
      synced_to_graph: true,
      simulated: true,
    };
  }

  registerMockPayoutInvoiceAmount(invoiceAddress: string, amountShannons: string) {
    this.parsedInvoiceAmounts.set(invoiceAddress.trim(), amountShannons);
  }

  async createHoldInvoice(input: {
    amountHex: string;
    currency?: string;
    description: string;
    expirySeconds: number;
    paymentHash: string;
  }): Promise<FiberInvoiceResult> {
    const currency = input.currency || "Fibt";
    const prefix = currency.toLowerCase() === "fibd" ? "fibd" : "fibt";
    const invoiceAddress = `${prefix}1mock${input.paymentHash.replace(/^0x/, "").slice(0, 48)}`;
    const timestamp = Date.now().toString();

    this.invoices.set(input.paymentHash, {
      paymentHash: input.paymentHash,
      invoiceAddress,
      amountHex: input.amountHex,
      currency,
      status: "Open",
      createdAt: timestamp,
    });

    return {
      invoice_address: invoiceAddress,
      invoice: {
        currency,
        amount: input.amountHex,
        data: {
          timestamp,
          payment_hash: input.paymentHash,
        },
      },
      simulated: true,
    };
  }

  async parseInvoice(invoice: string): Promise<FiberParseInvoiceResult> {
    const lower = invoice.trim().toLowerCase();
    const currency = lower.startsWith("fibb")
      ? "Fibb"
      : lower.startsWith("fibd")
        ? "Fibd"
        : "Fibt";
    const paymentHash = `0x${crypto
      .createHash("sha256")
      .update(invoice.trim())
      .digest("hex")}`;
    const registeredAmount = this.parsedInvoiceAmounts.get(invoice.trim());
    const amountHex = registeredAmount
      ? `0x${BigInt(registeredAmount).toString(16)}`
      : `0x${BigInt("1000000000").toString(16)}`;

    return {
      invoice: {
        currency,
        amount: amountHex,
        data: {
          timestamp: Date.now().toString(),
          payment_hash: paymentHash,
          attrs: [],
        },
      },
      simulated: true,
    };
  }

  simulateIncomingHoldPayment(paymentHash: string) {
    const entry = this.invoices.get(paymentHash);
    if (!entry) throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
    if (entry.status !== "Open") {
      throw new FiberRpcError(
        `Cannot receive payment when invoice status is ${entry.status}.`,
        "INVALID_STATE"
      );
    }
    entry.status = "Received";
  }

  simulateInvoiceExpired(paymentHash: string) {
    const entry = this.invoices.get(paymentHash);
    if (!entry) throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
    entry.status = "Expired";
  }

  async getInvoice(paymentHash: string): Promise<FiberGetInvoiceResult> {
    const entry = this.invoices.get(paymentHash);
    if (!entry) {
      throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
    }
    return {
      invoice_address: entry.invoiceAddress,
      status: entry.status,
      invoice: {
        currency: entry.currency,
        amount: entry.amountHex,
        data: {
          timestamp: entry.createdAt,
          payment_hash: entry.paymentHash,
        },
      },
      simulated: true,
    };
  }

  async settleInvoice(paymentHash: string, paymentPreimage: string) {
    if (this.failNextSettleInvoice) {
      this.failNextSettleInvoice = false;
      throw new FiberRpcError("Simulated Fiber RPC outage on settle_invoice.", "NETWORK_ERROR");
    }
    const entry = this.invoices.get(paymentHash);
    if (!entry) throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
    if (entry.status === "Paid") {
      return {};
    }
    if (entry.status !== "Received") {
      throw new FiberRpcError(
        `Mock invoice must be Received to settle (got ${entry.status}).`,
        "INVALID_STATE"
      );
    }
    const clean = paymentPreimage.replace(/^0x/, "");
    const computed = `0x${crypto
      .createHash("sha256")
      .update(Buffer.from(clean, "hex"))
      .digest("hex")}`;
    if (computed !== paymentHash) {
      throw new FiberRpcError("Preimage does not match payment_hash.", "BAD_PREIMAGE");
    }
    entry.status = "Paid";
    return {};
  }

  async cancelInvoice(paymentHash: string): Promise<FiberGetInvoiceResult> {
    const entry = this.invoices.get(paymentHash);
    if (!entry) throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
    if (entry.status === "Paid") {
      throw new FiberRpcError("Cannot cancel a paid invoice.", "INVALID_STATE");
    }
    entry.status = "Cancelled";
    return this.getInvoice(paymentHash);
  }

  async sendPayment(input: { invoice: string }): Promise<FiberSendPaymentResult> {
    const parsed = await this.parseInvoice(input.invoice);
    const paymentHash = parsed.invoice.data.payment_hash;

    const existing = this.paymentsByHash.get(paymentHash);
    if (existing && existing.status !== "Failed") {
      return existing;
    }

    if (this.failNextSendPayment) {
      this.failNextSendPayment = false;
      throw new FiberRpcError(
        "Simulated route failure (no path found)",
        "RPC_REJECTED"
      );
    }

    if (this.nextSendPaymentInflight) {
      this.nextSendPaymentInflight = false;
      const inflight: FiberSendPaymentResult = {
        payment_hash: paymentHash,
        status: "Inflight",
        fee: "0x0",
        simulated: true,
      };
      this.paymentsByHash.set(paymentHash, inflight);
      return inflight;
    }

    const res: FiberSendPaymentResult = {
      payment_hash: paymentHash,
      status: "Success",
      fee: "0x0",
      simulated: true,
    };
    this.paymentsByHash.set(paymentHash, res);
    return res;
  }

  simulatePaymentCompleted(paymentHash: string, outcome: "Success" | "Failed", failedError?: string) {
    this.paymentsByHash.set(paymentHash, {
      payment_hash: paymentHash,
      status: outcome,
      failed_error: outcome === "Failed" ? failedError ?? "Simulated failure" : null,
      fee: "0x0",
      simulated: true,
    });
  }

  async getPayment(paymentHash: string): Promise<FiberSendPaymentResult> {
    const existing = this.paymentsByHash.get(paymentHash);
    if (!existing) {
      throw new FiberRpcError("Payment not found.", "RPC_REJECTED");
    }
    return existing;
  }
}
