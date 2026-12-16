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
      <div className="rounded-xl border border-white/[0.08] bg-[#141922] p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F3F4F6]">
            Fiber Hold Invoice
          </h3>
          <DemoBadge label="NOT CREATED" theme="dark" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#8B949E]">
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
    <div className="rounded-xl border border-white/[0.08] bg-[#141922] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#F3F4F6]">
              Fiber Hold Invoice Lifecycle
            </h3>
            {isLive ? (
              <span className="inline-flex items-center rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#93C5FD]">
                LIVE FIBER INVOICE
              </span>
            ) : (
              <DemoBadge label="DEMO FIXTURE" theme="dark" />
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#8B949E]">
            Fixed-amount incoming hold invoice · Full-invoice settlement only
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px]",
            isLive && invoice.settlementObserved
              ? "border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]"
              : isLive && invoice.fundingConfirmed
                ? "border-[#3B82F6]/30 bg-[#3B82F6]/12 text-[#93C5FD]"
                : "border-amber-400/25 bg-amber-400/10 text-amber-200"
          )}
        >
          {isLive && (invoice.fundingConfirmed || invoice.settlementObserved) ? (
            <CheckCircle2 className="h-3 w-3" />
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
                "rounded-lg border px-3 py-2 text-xs",
                settledStage
                  ? "border-[#10B981]/30 bg-[#10B981]/10 text-[#34D399]"
                  : active
                    ? "border-[#3B82F6]/30 bg-[#3B82F6]/10 text-[#93C5FD]"
                    : "border-white/[0.06] bg-[#0F131A] text-[#8B949E]"
              )}
            >
              <div className="font-mono text-[10px] opacity-80">0{i + 1}</div>
              <div className="mt-0.5 font-medium">{stage.label}</div>
            </div>
          );
        })}
      </div>

      {/* Invoice metadata */}
      <dl className="divide-y divide-white/[0.07] rounded-lg border border-white/[0.07] bg-[#0F131A] px-3.5">
        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">Invoice ID</dt>
          <dd className="flex items-center gap-2 font-mono text-[#F3F4F6]">
            <span>{invoice.id}</span>
            <CopyButton value={invoice.id} theme="dark" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">Payment hash</dt>
          <dd className="flex items-center gap-2 font-mono text-[#F3F4F6]">
            <span>{shortId(invoice.paymentHash, 10, 8)}</span>
            <CopyButton value={invoice.paymentHash} theme="dark" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">Fixed amount</dt>
          <dd className="font-mono font-semibold tabular-nums text-[#F3F4F6]">
            {invoice.amountShannons
              ? `${formatCkbFromShannons(invoice.amountShannons)} (${invoice.amountShannons} Shannons)`
              : formatUsd(invoice.amountCents)}
          </dd>
        </div>

        {invoice.invoiceString && (
          <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
            <dt className="text-[#8B949E]">Fiber invoice string</dt>
            <dd className="flex items-center gap-2 font-mono text-[#93C5FD]">
              <span>{shortId(invoice.invoiceString, 12, 8)}</span>
              <CopyButton value={invoice.invoiceString} theme="dark" label="Copy" />
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">
            {isLive ? "Invoice state" : "Fixture state"}
          </dt>
          <dd className="font-mono text-[#F3F4F6]">
            {invoiceStateLabel[invoice.state]}
            {isLive && invoice.rpcStatus ? ` (RPC: ${invoice.rpcStatus})` : ""}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">Created</dt>
          <dd className="font-mono text-[#9CA3AF]">
            {formatDateTime(invoice.createdAt)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">Expiry</dt>
          <dd className="font-mono text-[#9CA3AF]">
            {invoice.expiresAt ? formatDateTime(invoice.expiresAt) : "Not set"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#8B949E]">Node confirmation</dt>
          <dd
            className={cn(
              "inline-flex items-center gap-1.5 font-mono",
              invoice.settlementObserved
                ? "text-[#34D399]"
                : invoice.fundingConfirmed
                  ? "text-[#93C5FD]"
                  : "text-amber-200"
            )}
          >
            {invoice.fundingConfirmed || invoice.settlementObserved ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {invoice.settlementObserved
                    ? "Settled on Fiber node"
                    : "Hold received on Fiber node"}
                </span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" />
                <span>
                  {isLive ? "Awaiting node confirmation" : "Not observed (demo mode)"}
                </span>
              </>
            )}
          </dd>
        </div>
      </dl>

      {/* Security & honesty note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-white/[0.07] bg-[#0F131A] p-3 text-xs text-[#8B949E]">
        {invoice.state === "cancel_requested" ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        ) : (
          <CheckCircle2
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0",
              invoice.settlementObserved ? "text-[#10B981]" : "text-[#60A5FA]"
            )}
          />
        )}
        <div className="space-y-1">
          <p className="text-[#E5E7EB]">{invoice.note}</p>
          <p>
            Payment preimages remain encrypted and backend-only; they are never
            exposed to the browser.
          </p>
        </div>
      </div>
    </div>
  );
}
