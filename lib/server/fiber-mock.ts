import crypto from "crypto";
import {
  FiberRpcError,
  type FiberClient,
  type FiberGetInvoiceResult,
  type FiberInvoiceResult,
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
 * Automated-test-only simulated Fiber client.
 * Every response carries `simulated: true`. Never used as a live RPC fallback.
 */
export class MockFiberClient implements FiberClient {
  readonly isSimulated = true;
  private invoices = new Map<string, MockInvoiceEntry>();
  private paymentsByRequestId = new Map<string, FiberSendPaymentResult>();
  public failNextSendPayment = false;

  async getNodeInfo() {
    return {
      node_id: "02mockfiber000000000000000000000000000000000000000000000000000000",
      node_name: "MergeMint-Mock-Testnet-Node (SIMULATED)",
      version: "0.0.0-mock",
      simulated: true,
    };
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
    const entry = this.invoices.get(paymentHash);
    if (!entry) throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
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
    entry.status = "Settled";
    return { status: "Settled", simulated: true };
  }

  async cancelInvoice(paymentHash: string) {
    const entry = this.invoices.get(paymentHash);
    if (!entry) throw new FiberRpcError("Mock invoice not found.", "NOT_FOUND");
    if (entry.status === "Settled") {
      throw new FiberRpcError("Cannot cancel a settled invoice.", "INVALID_STATE");
    }
    entry.status = "Cancelled";
    return { status: "Cancelled", simulated: true };
  }

  async sendPayment(input: {
    invoice: string;
    requestId: string;
  }): Promise<FiberSendPaymentResult> {
    const existing = this.paymentsByRequestId.get(input.requestId);
    if (existing) return existing;

    if (this.failNextSendPayment) {
      this.failNextSendPayment = false;
      throw new FiberRpcError(
        "Simulated outbound send_payment failure.",
        "RPC_REJECTED"
      );
    }

    const hash = `0x${crypto
      .createHash("sha256")
      .update(input.invoice)
      .digest("hex")}`;
    const res: FiberSendPaymentResult = {
      payment_hash: hash,
      status: "Success",
      fee: "0x0",
      failed_error: null,
      simulated: true,
    };
    this.paymentsByRequestId.set(input.requestId, res);
    return res;
  }
}
