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
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Fiber Hold Invoice
          </h3>
          <DemoBadge label="NOT CREATED" theme="light" />
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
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
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Fiber Hold Invoice Lifecycle
            </h3>
            {isLive ? (
              <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-blue-700">
                LIVE FIBER INVOICE
              </span>
            ) : (
              <DemoBadge label="DEMO FIXTURE" theme="light" />
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Fixed-amount incoming hold invoice · Full-invoice settlement only
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium",
            isLive && invoice.settlementObserved
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : isLive && invoice.fundingConfirmed
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : invoice.state === "illustrative_cancelled" ||
                    invoice.state === "cancel_requested"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
          )}
        >
          {isLive && (invoice.fundingConfirmed || invoice.settlementObserved) ? (
            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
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
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : active
                    ? "border-blue-200 bg-blue-50/70 text-blue-800"
                    : "border-slate-200 bg-slate-50 text-slate-500"
              )}
            >
              <div className="font-mono text-[10px] opacity-80">0{i + 1}</div>
              <div className="mt-0.5 font-medium">{stage.label}</div>
            </div>
          );
        })}
      </div>

      {/* Invoice metadata */}
      <dl className="divide-y divide-slate-200/80 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5">
        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">Invoice ID</dt>
          <dd className="flex items-center gap-2 font-mono text-slate-900">
            <span>{invoice.id}</span>
            <CopyButton value={invoice.id} theme="light" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">Payment hash</dt>
          <dd className="flex items-center gap-2 font-mono text-slate-900">
            <span>{shortId(invoice.paymentHash, 10, 8)}</span>
            <CopyButton value={invoice.paymentHash} theme="light" label="Copy" />
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">Fixed amount</dt>
          <dd className="font-mono font-semibold tabular-nums text-slate-900">
            {invoice.amountShannons
              ? `${formatCkbFromShannons(invoice.amountShannons)} (${invoice.amountShannons} Shannons)`
              : formatUsd(invoice.amountCents)}
          </dd>
        </div>

        {invoice.invoiceString && (
          <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
            <dt className="text-slate-500">Fiber invoice string</dt>
            <dd className="flex items-center gap-2 font-mono text-blue-700">
              <span>{shortId(invoice.invoiceString, 12, 8)}</span>
              <CopyButton value={invoice.invoiceString} theme="light" label="Copy" />
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">
            {isLive ? "Invoice state" : "Fixture state"}
          </dt>
          <dd className="font-mono text-slate-900">
            {invoiceStateLabel[invoice.state]}
            {isLive && invoice.rpcStatus ? ` (RPC: ${invoice.rpcStatus})` : ""}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">Created</dt>
          <dd className="font-mono text-slate-600">
            {formatDateTime(invoice.createdAt)}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">Expiry</dt>
          <dd className="font-mono text-slate-600">
            {invoice.expiresAt ? formatDateTime(invoice.expiresAt) : "Not set"}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2 py-2.5 text-xs">
          <dt className="text-slate-500">Node confirmation</dt>
          <dd
            className={cn(
              "inline-flex items-center gap-1.5 font-mono font-medium",
              invoice.settlementObserved || invoice.fundingConfirmed
                ? "text-emerald-700"
                : "text-amber-700"
            )}
          >
            {invoice.fundingConfirmed || invoice.settlementObserved ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>
                  {invoice.settlementObserved
                    ? "Settled on Fiber node"
                    : "Hold received on Fiber node"}
                </span>
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span>
                  {isLive ? "Awaiting node confirmation" : "Not observed (demo mode)"}
                </span>
              </>
            )}
          </dd>
        </div>
      </dl>

      {/* Security & honesty note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
        {invoice.state === "cancel_requested" ? (
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        ) : (
          <CheckCircle2
            className={cn(
              "mt-0.5 h-4 w-4 shrink-0",
              invoice.settlementObserved ? "text-emerald-600" : "text-blue-600"
            )}
          />
        )}
        <div className="space-y-1">
          <p className="text-slate-800">{invoice.note}</p>
          <p>
            Payment preimages remain encrypted and backend-only; they are never
            exposed to the browser.
          </p>
        </div>
      </div>
    </div>
  );
}
