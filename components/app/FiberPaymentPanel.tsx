import React from "react";
import { AlertTriangle, CheckCircle2, Clock, WifiOff } from "lucide-react";
import { cn } from "@/lib/cn";
import { formatDateTime, formatUsd, shortId } from "@/lib/format";
import { formatCkbFromShannons } from "@/lib/ckb";
import { invoiceStateLabel } from "@/lib/status";
import type { FiberInvoice } from "@/lib/types";
import { CopyButton } from "@/components/shared/CopyButton";
import { DemoBadge } from "@/components/shared/DemoBadge";

const lifecycleStages = [
  { key: "created", label: "Invoice created" },
  { key: "held", label: "Payment held" },
  { key: "outcome", label: "Full settle or cancel" },
];

export function FiberPaymentPanel({
  invoice,
  isLive = false,
}: {
  invoice: FiberInvoice | null;
  isLive?: boolean;
}) {
  if (!invoice) {
    return (
      <div className="rounded-lg border border-[#222936] bg-[#141821] p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F5F6FA]">
            Fiber Hold Invoice
          </h3>
          <DemoBadge label="NOT CREATED" theme="dark" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#929BAA]">
          No Fiber hold invoice has been generated for this bounty yet.
          Generating a hold invoice requires a connected backend Fiber node.
        </p>
      </div>
    );
  }

  const stageIndex =
    invoice.state === "awaiting_funding" || invoice.state === "not_created"
      ? 0
      : invoice.state === "illustrative_held" ||
          invoice.state === "cancel_requested"
        ? 1
        : 2;

  return (
    <div className="rounded-lg border border-[#222936] bg-[#141821] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#F5F6FA]">
              Fiber Hold Invoice Lifecycle
            </h3>
            {isLive ? (
              <span className="inline-flex items-center rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#9CB3FF]">
                LIVE FIBER INVOICE
              </span>
            ) : (
              <DemoBadge label="DEMO FIXTURE" theme="dark" />
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#929BAA]">
            Fixed-amount incoming hold invoice · Full-invoice settlement only
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium",
            isLive && invoice.settlementObserved
              ? "border-[#20C997]/25 bg-[#20C997]/10 text-[#20C997]"
              : isLive && invoice.fundingConfirmed
                ? "border-[#20C997]/25 bg-[#20C997]/10 text-[#20C997]"
                : invoice.state === "illustrative_cancelled" ||
                    invoice.state === "cancel_requested"
                  ? "border-[#F07878]/25 bg-[#F07878]/10 text-[#F07878]"
                  : "border-[#E9B65C]/25 bg-[#E9B65C]/10 text-[#E9B65C]"
          )}
        >
          {isLive && (invoice.fundingConfirmed || invoice.settlementObserved) ? (
            <CheckCircle2 className="h-3 w-3 text-[#20C997]" />
          ) : (
            <WifiOff className="h-3 w-3" />
          )}
          {isLive
            ? invoice.rpcStatus || "Live node tracked"
            : "Simulated fixture"}
        </span>
      </div>

      {/* Visual lifecycle track */}
      <div className="grid grid-cols-3 gap-2">
        {lifecycleStages.map((stage, i) => {
          const active = i <= stageIndex;
          const settledStage =
            i === 2 &&
            active &&
            (invoice.settlementObserved ||
              invoice.state === "illustrative_settled");
          return (
            <div
              key={stage.key}
              className={cn(
                "rounded-md border px-3 py-2 text-xs",
                settledStage
                  ? "border-[#20C997]/30 bg-[#20C997]/10 text-[#20C997]"
                  : active
                    ? "border-[#6385FF]/30 bg-[#6385FF]/10 text-[#9CB3FF]"
                    : "border-[#222936] bg-[#10141C] text-[#929BAA]"
              )}
            >
              <div className="font-mono text-[10px] opacity-80">0{i + 1}</div>
              <div className="mt-0.5 font-medium">{stage.label}</div>
            </div>
          );
        })}
      </div>

      {/* Invoice metadata */}
      <dl className="divide-y divide-[#222936] rounded-md border border-[#222936] bg-[#10141C] px-3.5">
        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">Invoice ID</dt>
          <dd className="flex items-center gap-2 font-mono text-[#F5F6FA]">
            <span>{invoice.id}</span>
            <CopyButton value={invoice.id} theme="dark" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">Payment hash</dt>
          <dd className="flex items-center gap-2 font-mono text-[#F5F6FA]">
            <span>{shortId(invoice.paymentHash, 10, 8)}</span>
            <CopyButton value={invoice.paymentHash} theme="dark" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">Fixed amount</dt>
          <dd className="font-mono font-semibold tabular-nums text-[#F5F6FA]">
            {invoice.amountShannons
              ? `${formatCkbFromShannons(invoice.amountShannons)} (${invoice.amountShannons} Shannons)`
              : formatUsd(invoice.amountCents)}
          </dd>
        </div>

        {invoice.invoiceString && (
          <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
            <dt className="text-[#929BAA]">Fiber invoice string</dt>
            <dd className="flex items-center gap-2 font-mono text-[#6385FF]">
              <span>{shortId(invoice.invoiceString, 12, 8)}</span>
              <CopyButton value={invoice.invoiceString} theme="dark" label="Copy" />
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">
            {isLive ? "Invoice state" : "Fixture state"}
          </dt>
          <dd className="font-mono text-[#F5F6FA]">
            {invoiceStateLabel[invoice.state]}
            {isLive && invoice.rpcStatus ? ` (RPC: ${invoice.rpcStatus})` : ""}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">Created</dt>
          <dd className="font-mono text-[#929BAA]">
            {formatDateTime(invoice.createdAt)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">Expiry</dt>
          <dd className="font-mono text-[#929BAA]">
            {invoice.expiresAt ? formatDateTime(invoice.expiresAt) : "Not set"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#929BAA]">Node confirmation</dt>
          <dd
            className={cn(
              "inline-flex items-center gap-1.5 font-mono font-medium",
              invoice.settlementObserved || invoice.fundingConfirmed
                ? "text-[#20C997]"
                : "text-[#E9B65C]"
            )}
          >
            {invoice.fundingConfirmed || invoice.settlementObserved ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#20C997]" />
                <span>
                  {invoice.settlementObserved
                    ? "Settled on Fiber node"
                    : "Hold received on Fiber node"}
                </span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 text-[#E9B65C]" />
                <span>
                  {isLive ? "Awaiting node confirmation" : "Not observed (demo mode)"}
                </span>
              </>
            )}
          </dd>
        </div>
      </dl>

      {/* Security & honesty note */}
      <div className="flex items-start gap-2.5 rounded-md border border-[#222936] bg-[#10141C] p-3 text-xs text-[#929BAA]">
        {invoice.state === "cancel_requested" ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E9B65C]" />
        ) : (
          <CheckCircle2
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0",
              invoice.settlementObserved ? "text-[#20C997]" : "text-[#6385FF]"
            )}
          />
        )}
        <div className="space-y-1">
          <p className="text-[#F5F6FA]">{invoice.note}</p>
          <p>
            Payment preimages remain encrypted and backend-only; they are never
            exposed to the browser.
          </p>
        </div>
      </div>
    </div>
  );
}
