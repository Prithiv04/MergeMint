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
      <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#F2F7F3]">
            Fiber Hold Invoice
          </h3>
          <DemoBadge label="NOT CREATED" theme="dark" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#A0ADA6]">
          No Fiber hold invoice has been generated for this draft yet. Moving
          from draft to funding requires a connected backend Fiber node.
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
    <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-[#F2F7F3]">
              Fiber Payment Lifecycle
            </h3>
            <DemoBadge
              label={isLive ? "LIVE FIBER INVOICE" : "DEMO FIXTURE"}
              theme="dark"
            />
          </div>
          <p className="mt-0.5 text-xs text-[#A0ADA6]">
            Fixed-amount hold invoice · Full-invoice settlement only
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px]",
            isLive && invoice.fundingConfirmed
              ? "border-[#20B985]/35 bg-[#20B985]/15 text-[#91E7C0]"
              : "border-amber-300/25 bg-amber-300/10 text-amber-200"
          )}
        >
          {isLive && invoice.fundingConfirmed ? (
            <CheckCircle2 className="h-3 w-3" />
          ) : (
            <WifiOff className="h-3 w-3" />
          )}
          {isLive
            ? invoice.rpcStatus || "Live node tracked"
            : "No live node"}
        </span>
      </div>

      {/* Visual lifecycle track */}
      <div className="grid grid-cols-3 gap-2">
        {lifecycleStages.map((stage, i) => {
          const active = i <= stageIndex;
          return (
            <div
              key={stage.key}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs",
                active
                  ? "border-[#20B985]/35 bg-[#20B985]/10 text-[#91E7C0]"
                  : "border-[rgba(160,200,180,0.1)] bg-[#151F1B] text-[#A0ADA6]"
              )}
            >
              <div className="font-mono text-[10px] opacity-80">0{i + 1}</div>
              <div className="mt-0.5 font-medium">{stage.label}</div>
            </div>
          );
        })}
      </div>

      {/* Invoice metadata */}
      <dl className="divide-y divide-[rgba(160,200,180,0.1)] rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] px-3.5">
        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">Invoice ID</dt>
          <dd className="flex items-center gap-2 font-mono text-[#F2F7F3]">
            <span>{invoice.id}</span>
            <CopyButton value={invoice.id} theme="dark" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">Payment hash</dt>
          <dd className="flex items-center gap-2 font-mono text-[#F2F7F3]">
            <span>{shortId(invoice.paymentHash, 10, 8)}</span>
            <CopyButton value={invoice.paymentHash} theme="dark" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">Fixed amount</dt>
          <dd className="font-mono font-semibold text-[#91E7C0]">
            {invoice.amountShannons
              ? `${formatCkbFromShannons(invoice.amountShannons)} (${invoice.amountShannons} Shannons)`
              : formatUsd(invoice.amountCents)}
          </dd>
        </div>

        {invoice.invoiceString && (
          <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
            <dt className="text-[#A0ADA6]">Fiber invoice string</dt>
            <dd className="flex items-center gap-2 font-mono text-[#F2F7F3]">
              <span>{shortId(invoice.invoiceString, 12, 8)}</span>
              <CopyButton value={invoice.invoiceString} theme="dark" label="Copy" />
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">
            {isLive ? "Invoice state" : "Fixture state"}
          </dt>
          <dd className="font-mono text-[#F2F7F3]">
            {invoiceStateLabel[invoice.state]}
            {isLive && invoice.rpcStatus ? ` (RPC: ${invoice.rpcStatus})` : ""}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">Created</dt>
          <dd className="font-mono text-[#A0ADA6]">
            {formatDateTime(invoice.createdAt)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">Expiry</dt>
          <dd className="font-mono text-[#A0ADA6]">
            {invoice.expiresAt ? formatDateTime(invoice.expiresAt) : "Not set"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-[#A0ADA6]">Live confirmation</dt>
          <dd
            className={cn(
              "inline-flex items-center gap-1.5 font-mono",
              invoice.fundingConfirmed ? "text-[#91E7C0]" : "text-amber-200"
            )}
          >
            {invoice.fundingConfirmed ? (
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
      <div className="flex items-start gap-2.5 rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#101917] p-3 text-xs text-[#A0ADA6]">
        {invoice.state === "cancel_requested" ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#20B985]" />
        )}
        <div className="space-y-1">
          <p className="text-[#F2F7F3]">{invoice.note}</p>
          <p>
            Payment preimages are held strictly on MergeMint&apos;s backend and
            are never exposed to the browser.
          </p>
        </div>
      </div>
    </div>
  );
}
