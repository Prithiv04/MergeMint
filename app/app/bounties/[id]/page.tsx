"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileCode2,
  GitMerge,
  GitPullRequest,
  Loader2,
  ReceiptText,
  Send,
  ShieldCheck,
  UserCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatCkbFromShannons } from "@/lib/ckb";
import { formatBountyReward, formatDate, formatDateTime, shortId } from "@/lib/format";
import { nextAction, timelineSteps } from "@/lib/status";
import type { ContributorPayout } from "@/lib/types";
import { CopyButton } from "@/components/shared/CopyButton";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FiberPaymentPanel } from "@/components/app/FiberPaymentPanel";

interface BountyPaymentEventRow {
  id: string;
  direction: "incoming_hold" | "outbound_payout";
  event_type: string;
  reference_id: string | null;
  amount_shannons: string | null;
  status: string;
  detail: string;
  created_at: string;
}

const payoutStatusBadge: Record<
  string,
  { label: string; className: string }
> = {
  paid: {
    label: "Paid",
    className: "border-[#20B985]/35 bg-[#20B985]/15 text-[#91E7C0]",
  },
  in_flight: {
    label: "In flight",
    className: "border-amber-300/25 bg-amber-300/10 text-amber-200",
  },
  queued: {
    label: "Invoice submitted",
    className: "border-sky-400/25 bg-sky-400/10 text-sky-200",
  },
  failed: {
    label: "Payout failed",
    className: "border-rose-400/25 bg-rose-400/10 text-rose-200",
  },
  awaiting_invoice: {
    label: "Awaiting invoice",
    className: "border-[rgba(160,200,180,0.16)] bg-[#151F1B] text-[#A0ADA6]",
  },
  not_requested: {
    label: "Not requested",
    className: "border-[rgba(160,200,180,0.16)] bg-[#151F1B] text-[#A0ADA6]",
  },
};

export default function BountyDetailPage() {
  const params = useParams<{ id: string }>();
  const prefersReduced = useReducedMotion();
  const {
    hydrated,
    liveLoading,
    authUser,
    integrations,
    getBountyById,
    getVerificationForBounty,
    activity,
    claimDemoBounty,
    refreshLiveData,
  } = useDemoStore();
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [payout, setPayout] = useState<ContributorPayout | null>(null);
  const [paymentEvents, setPaymentEvents] = useState<BountyPaymentEventRow[]>([]);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutInvoiceInput, setPayoutInvoiceInput] = useState("");
  const [payoutActionBusy, setPayoutActionBusy] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);

  const bounty = getBountyById(params.id);

  const bountyId = bounty?.id ?? null;
  const bountySource = bounty?.source ?? null;

  const fetchPayoutDetails = async () => {
    if (!bountyId || bountySource !== "live") {
      setPayout(null);
      setPaymentEvents([]);
      return;
    }
    setPayoutLoading(true);
    try {
      const res = await fetch(`/api/bounties/${bountyId}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        payout?: ContributorPayout | null;
        paymentEvents?: BountyPaymentEventRow[];
      };
      setPayout(data.payout ?? null);
      setPaymentEvents(data.paymentEvents ?? []);
      if (data.payout?.payoutInvoice) {
        setPayoutInvoiceInput((prev) => prev || data.payout?.payoutInvoice || "");
      }
    } catch {
      // Non-fatal UI refresh failure
    } finally {
      setPayoutLoading(false);
    }
  };

  useEffect(() => {
    if (!bountyId || bountySource !== "live") return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/bounties/${bountyId}`, {
          cache: "no-store",
        });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          payout?: ContributorPayout | null;
          paymentEvents?: BountyPaymentEventRow[];
        };
        if (!active) return;
        setPayout(data.payout ?? null);
        setPaymentEvents(data.paymentEvents ?? []);
        if (data.payout?.payoutInvoice) {
          setPayoutInvoiceInput((prev) => prev || data.payout?.payoutInvoice || "");
        }
      } catch {
        // Non-fatal initial load failure
      }
    })();
    return () => {
      active = false;
    };
  }, [bountyId, bountySource]);

  const handleSubmitPayoutInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bounty) return;
    setPayoutActionBusy(true);
    setPayoutError(null);
    setPayoutNotice(null);
    try {
      const res = await fetch(`/api/bounties/${bounty.id}/payout-invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutInvoice: payoutInvoiceInput.trim() }),
      });
      const data = (await res.json().catch(() => null)) as {
        payout?: ContributorPayout;
        error?: string;
      } | null;
      if (!res.ok) {
        setPayoutError(
          data?.error || `Failed to save payout invoice (HTTP ${res.status}).`
        );
        return;
      }
      if (data?.payout) {
        setPayout(data.payout);
      }
      setPayoutNotice(
        "Fiber payout invoice validated and saved. Waiting for maintainer initiation once verification and incoming hold settlement complete."
      );
      await Promise.all([refreshLiveData(), fetchPayoutDetails()]);
    } catch {
      setPayoutError("Network error while saving Fiber payout invoice.");
    } finally {
      setPayoutActionBusy(false);
    }
  };

  const handleExecutePayout = async () => {
    if (!bounty) return;
    setPayoutActionBusy(true);
    setPayoutError(null);
    setPayoutNotice(null);
    try {
      const res = await fetch(`/api/bounties/${bounty.id}/payout`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => null)) as {
        payout?: ContributorPayout;
        error?: string;
      } | null;
      if (!res.ok) {
        setPayoutError(
          data?.error || `Failed to initiate payout (HTTP ${res.status}).`
        );
        await fetchPayoutDetails();
        return;
      }
      if (data?.payout) {
        setPayout(data.payout);
      }
      setPayoutNotice(
        data?.payout?.status === "paid"
          ? "Outbound contributor payout settled."
          : `Outbound payout updated: ${data?.payout?.status ?? "in_flight"}.`
      );
      await Promise.all([refreshLiveData(), fetchPayoutDetails()]);
    } catch {
      setPayoutError("Network error while initiating contributor payout.");
    } finally {
      setPayoutActionBusy(false);
    }
  };

  const runLiveEndpoint = async (endpoint: string) => {
    if (!bounty) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const res = await fetch(`/api/bounties/${bounty.id}/${endpoint}`, {
        method: "POST",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setActionError(data?.error || `Request failed (HTTP ${res.status}).`);
        return;
      }
      await Promise.all([refreshLiveData(), fetchPayoutDetails()]);
    } catch {
      setActionError("Network error while contacting backend API.");
    } finally {
      setActionBusy(false);
    }
  };

  if (!hydrated || (!bounty && liveLoading)) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F]" />
        <div className="h-64 animate-pulse rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F]" />
      </div>
    );
  }

  if (!bounty) {
    return (
      <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-10 text-center">
        <h2 className="text-lg font-semibold text-[#F2F7F3]">
          Bounty not found
        </h2>
        <p className="mt-1 text-xs text-[#A0ADA6]">
          The requested bounty ID ({params.id}) was not found in live SQLite
          records or local demo fixtures.
        </p>
        <Link
          href="/app/bounties"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110]"
        >
          Back to bounties
        </Link>
      </div>
    );
  }

  const verification = getVerificationForBounty(bounty.id);
  const bountyEvents = activity.filter((e) => e.bountyId === bounty.id);

  return (
    <div className="space-y-6">
      {/* Top back bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/app/bounties"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A0ADA6] hover:text-[#F2F7F3]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All bounties</span>
        </Link>
        <div className="flex items-center gap-2">
          <DemoBadge
            label={bounty.source === "live" ? "LIVE RECORD" : "DEMO BOUNTY"}
            theme="dark"
          />
          <span className="font-mono text-xs text-[#A0ADA6]">{bounty.id}</span>
        </div>
      </div>

      {/* Header */}
      <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#91E7C0]">
              <span>{bounty.repo}</span>
              <span>·</span>
              <span>Issue #{bounty.issueNumber}</span>
              <span>·</span>
              <span className="text-[#A0ADA6]">
                Maintainer @{bounty.maintainer.handle}
              </span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold text-[#F2F7F3]">
              {bounty.issueTitle}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#A0ADA6]">
              <StatusBadge status={bounty.status} theme="dark" />
              <span>
                Deadline:{" "}
                <strong className="font-mono text-[#F2F7F3]">
                  {formatDate(bounty.deadline)}
                </strong>
              </span>
              <span>
                Updated:{" "}
                <strong className="font-mono text-[#F2F7F3]">
                  {formatDateTime(bounty.updatedAt)}
                </strong>
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#20B985]/30 bg-[#151F1B] px-5 py-3 text-left lg:text-right shrink-0">
            <div className="text-[11px] uppercase tracking-wider text-[#A0ADA6]">
              Fixed reward
            </div>
            <div className="font-mono text-2xl font-semibold text-[#91E7C0]">
              {formatBountyReward(bounty)}
            </div>
          </div>
        </div>

        {/* Animated lifecycle timeline (only transitions supported by underlying state) */}
        <div className="mt-6 border-t border-[rgba(160,200,180,0.12)] pt-5">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#F2F7F3]">
              Bounty lifecycle progress
            </span>
            {bounty.timeline.terminal && (
              <span className="font-mono text-rose-300">
                {bounty.timeline.terminalNote}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {timelineSteps.map((step, i) => {
              const reached = bounty.timeline.reached.includes(step.key);
              const isCurrent = bounty.timeline.current === step.key;
              return (
                <motion.div
                  key={step.key}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className={cn(
                    "rounded-xl border p-2.5 text-xs",
                    isCurrent
                      ? "border-[#20B985] bg-[#20B985]/15 text-[#91E7C0]"
                      : reached
                        ? "border-[#20B985]/30 bg-[#151F1B] text-[#F2F7F3]"
                        : "border-[rgba(160,200,180,0.1)] bg-[#101917] text-[#A0ADA6]/60"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px]">0{i + 1}</span>
                    {reached && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#20B985]" />
                    )}
                  </div>
                  <div className="mt-1 font-medium leading-tight">
                    {step.label}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main grid + Right sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main content */}
        <div className="xl:col-span-8 space-y-6">
          {/* Issue description & acceptance criteria */}
          <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-6 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-[#F2F7F3]">
                GitHub issue details
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#A0ADA6]">
                {bounty.issueBody}
              </p>
            </div>

            <div className="border-t border-[rgba(160,200,180,0.12)] pt-5">
              <h3 className="text-sm font-semibold text-[#F2F7F3]">
                Acceptance criteria
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] p-4">
                  <div className="text-xs font-semibold text-[#91E7C0]">
                    Required CI checks
                  </div>
                  <ul className="mt-2 space-y-1.5 font-mono text-xs text-[#F2F7F3]">
                    {bounty.acceptance.requiredChecks.map((check) => (
                      <li key={check} className="flex items-center gap-2">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#20B985]" />
                        <span>{check}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] p-4">
                  <div className="text-xs font-semibold text-[#91E7C0]">
                    Protected acceptance files
                  </div>
                  {bounty.acceptance.protectedPaths.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 font-mono text-xs text-[#F2F7F3]">
                      {bounty.acceptance.protectedPaths.map((p) => (
                        <li key={p} className="flex items-center gap-2">
                          <FileCode2 className="h-3.5 w-3.5 text-[#20B985]" />
                          <span className="truncate">{p}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#A0ADA6]">
                      No protected paths configured.
                    </p>
                  )}
                </div>
              </div>
              <p className="mt-3 text-xs text-[#A0ADA6]">
                <strong className="text-[#F2F7F3]">Maintainer note:</strong>{" "}
                {bounty.acceptance.maintainerNotes || "None provided."}
              </p>
            </div>
          </div>

          {/* Contributor & Linked PR */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A0ADA6]">
                <UserCheck className="h-4 w-4 text-[#20B985]" />
                <span>Contributor</span>
              </div>
              {bounty.contributor ? (
                <div className="mt-3 flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#20B985]/20 font-mono text-xs font-semibold text-[#91E7C0]">
                    {bounty.contributor.initials}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[#F2F7F3]">
                      {bounty.contributor.name}
                    </div>
                    <div className="font-mono text-xs text-[#A0ADA6]">
                      @{bounty.contributor.handle}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#A0ADA6]">
                  No contributor has claimed this issue yet.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#A0ADA6]">
                {bounty.pullRequest?.state === "merged" ? (
                  <GitMerge className="h-4 w-4 text-[#20B985]" />
                ) : (
                  <GitPullRequest className="h-4 w-4 text-[#91E7C0]" />
                )}
                <span>Linked pull request</span>
              </div>
              {bounty.pullRequest ? (
                <div className="mt-3 space-y-1">
                  <div className="text-sm font-semibold text-[#F2F7F3]">
                    {bounty.pullRequest.title}
                  </div>
                  <div className="font-mono text-xs text-[#A0ADA6]">
                    State: {bounty.pullRequest.state} · Head{" "}
                    {bounty.pullRequest.headSha}
                  </div>
                  {bounty.pullRequest.mergeCommit && (
                    <div className="font-mono text-xs text-[#91E7C0]">
                      Merge commit: {bounty.pullRequest.mergeCommit}
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#A0ADA6]">
                  No pull request linked yet.
                </p>
              )}
            </div>
          </div>

          {/* Verification & Snapshot */}
          {verification && (
            <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F2F7F3]">
                  CI verification & acceptance snapshot
                </h3>
                <Link
                  href="/app/verification"
                  className="text-xs font-medium text-[#91E7C0] hover:underline"
                >
                  Open Verification Centre →
                </Link>
              </div>

              {verification.failureSummary && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/10 p-3.5 text-xs text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{verification.failureSummary}</span>
                </div>
              )}

              <div className="space-y-2">
                {verification.checks.map((c) => (
                  <div
                    key={c.name}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] px-3.5 py-2.5 text-xs"
                  >
                    <span className="flex items-center gap-2 font-mono text-[#F2F7F3]">
                      {c.status === "passed" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#20B985]" />
                      ) : c.status === "failed" ? (
                        <XCircle className="h-4 w-4 text-rose-400" />
                      ) : (
                        <Clock className="h-4 w-4 text-amber-300" />
                      )}
                      {c.name}
                    </span>
                    <span className="text-[#A0ADA6]">{c.detail}</span>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] p-4">
                <div className="text-xs font-semibold text-[#F2F7F3]">
                  Snapshot evaluation: {verification.snapshot.status}
                </div>
                <p className="mt-1 text-xs text-[#A0ADA6]">
                  {verification.snapshot.summary}
                </p>
              </div>
            </div>
          )}

          {/* Fiber Payment Panel */}
          <FiberPaymentPanel
            invoice={bounty.invoice}
            isLive={bounty.source === "live"}
          />

          {/* Outbound Contributor Payout Panel */}
          <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-[#20B985]" />
                  <h3 className="text-sm font-semibold text-[#F2F7F3]">
                    Contributor Payout (Outbound)
                  </h3>
                  <DemoBadge
                    label={
                      bounty.source === "live"
                        ? "SEPARATE OUTBOUND PAYOUT"
                        : "DEMO FIXTURE"
                    }
                    theme="dark"
                  />
                </div>
                <p className="mt-0.5 text-xs text-[#A0ADA6]">
                  Settling the incoming hold invoice and paying the contributor
                  are separate Fiber operations.
                </p>
              </div>

              {bounty.source === "live" && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px]",
                    (
                      payoutStatusBadge[payout?.status ?? "awaiting_invoice"] ??
                      payoutStatusBadge.awaiting_invoice
                    ).className
                  )}
                >
                  {payoutLoading && (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  {(
                    payoutStatusBadge[payout?.status ?? "awaiting_invoice"] ??
                    payoutStatusBadge.awaiting_invoice
                  ).label}
                </span>
              )}
            </div>

            {bounty.source !== "live" ? (
              <div className="rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] p-3.5 text-xs text-[#A0ADA6]">
                Demo fixtures simulate incoming hold states locally. On live
                bounties, the assigned contributor submits their own testnet/devnet
                Fiber invoice and the maintainer triggers outbound payout only
                after verification passes and the incoming hold invoice settles.
              </div>
            ) : (
              (() => {
                const isMaintainer =
                  Boolean(authUser) && bounty.maintainer.id === authUser?.id;
                const isAssignedContributor =
                  Boolean(authUser) && bounty.contributor?.id === authUser?.id;
                const isTerminalClosed =
                  bounty.status === "cancelled" ||
                  bounty.status === "expired" ||
                  bounty.status === "cancellation_pending";
                const incomingSettled = Boolean(
                  bounty.invoice?.settlementObserved
                );
                const contributionVerified =
                  bounty.timeline.reached.includes("verified");
                const fiberConfigured =
                  integrations?.fiber.state === "connected";
                const canInitiatePayout =
                  isMaintainer &&
                  incomingSettled &&
                  contributionVerified &&
                  Boolean(payout?.payoutInvoice) &&
                  (payout?.status === "queued" || payout?.status === "failed") &&
                  fiberConfigured;

                return (
                  <div className="space-y-4">
                    {/* Side-by-side status comparison */}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] p-3 text-xs">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-[#64756D]">
                          1. Incoming hold invoice
                        </div>
                        <div className="mt-1 font-semibold text-[#F2F7F3]">
                          {incomingSettled
                            ? "Settled on MergeMint node"
                            : bounty.invoice?.fundingConfirmed
                              ? "Held (awaiting verification & settle)"
                              : "Awaiting maintainer funding"}
                        </div>
                      </div>
                      <div className="rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] p-3 text-xs">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-[#64756D]">
                          2. Outbound contributor payout
                        </div>
                        <div className="mt-1 font-semibold text-[#F2F7F3]">
                          {payout?.status === "paid"
                            ? `Paid (${payout.displayCkb} CKB)`
                            : payout?.status === "in_flight"
                              ? "Payment in flight on Fiber"
                              : payout?.status === "failed"
                                ? "Failed (retryable by maintainer)"
                                : payout?.payoutInvoice
                                  ? `Invoice queued (${payout.displayCkb} CKB)`
                                  : "Awaiting contributor invoice"}
                        </div>
                      </div>
                    </div>

                    {payout && (
                      <div className="rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] p-3.5 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[#A0ADA6]">Payout amount</span>
                          <span className="font-mono font-semibold text-[#F2F7F3]">
                            {formatCkbFromShannons(payout.amountShannons)} (
                            {payout.amountShannons} Shannons · {payout.network})
                          </span>
                        </div>
                        {payout.payoutInvoice && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#A0ADA6]">
                              Destination invoice
                            </span>
                            <div className="flex items-center gap-1.5 font-mono text-[#91E7C0]">
                              <span>{shortId(payout.payoutInvoice, 16, 10)}</span>
                              <CopyButton
                                value={payout.payoutInvoice}
                                label="Copy"
                                theme="dark"
                              />
                            </div>
                          </div>
                        )}
                        {payout.paymentHash && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#A0ADA6]">
                              Outbound payment hash
                            </span>
                            <div className="flex items-center gap-1.5 font-mono text-[#F2F7F3]">
                              <span>{shortId(payout.paymentHash, 12, 8)}</span>
                              <CopyButton
                                value={payout.paymentHash}
                                label="Copy"
                                theme="dark"
                              />
                            </div>
                          </div>
                        )}
                        {payout.errorMessage && (
                          <div className="rounded-lg border border-rose-400/25 bg-rose-400/10 p-2.5 text-rose-200">
                            {payout.errorMessage}
                          </div>
                        )}
                      </div>
                    )}

                    {payoutError && (
                      <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-xs text-rose-200">
                        {payoutError}
                      </div>
                    )}

                    {payoutNotice && (
                      <div className="rounded-xl border border-[#20B985]/35 bg-[#20B985]/10 p-3 text-xs text-[#91E7C0]">
                        {payoutNotice}
                      </div>
                    )}

                    {/* Contributor invoice submission form */}
                    {isAssignedContributor &&
                      !isTerminalClosed &&
                      payout?.status !== "paid" &&
                      payout?.status !== "in_flight" && (
                        <form
                          onSubmit={handleSubmitPayoutInvoice}
                          className="space-y-2.5 rounded-xl border border-[rgba(160,200,180,0.14)] bg-[#151F1B] p-4"
                        >
                          <label className="block text-xs font-medium text-[#F2F7F3]">
                            Your Fiber payout invoice ({bounty.displayCkb ?? "exact"}{" "}
                            CKB · testnet/devnet only)
                          </label>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <input
                              type="text"
                              value={payoutInvoiceInput}
                              onChange={(e) =>
                                setPayoutInvoiceInput(e.target.value)
                              }
                              placeholder="fibt1... or fibd1..."
                              className="flex-1 rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#0F1714] px-3 py-2 font-mono text-xs text-[#F2F7F3] placeholder:text-[#64756D] focus:border-[#20B985] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={
                                payoutActionBusy ||
                                payoutInvoiceInput.trim().length < 24
                              }
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0] disabled:opacity-50 cursor-pointer shrink-0"
                            >
                              {payoutActionBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {payout?.payoutInvoice
                                  ? "Update payout invoice"
                                  : "Submit payout invoice"}
                              </span>
                            </button>
                          </div>
                          <p className="text-[11px] text-[#64756D]">
                            Mainnet invoices are rejected. Preimages and keys stay
                            exclusively on the server.
                          </p>
                        </form>
                      )}

                    {/* Maintainer payout trigger */}
                    {isMaintainer && payout?.status !== "paid" && (
                      <div className="rounded-xl border border-[rgba(160,200,180,0.14)] bg-[#151F1B] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-[#F2F7F3]">
                              Maintainer payout initiation
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#A0ADA6]">
                              Requires verified PR, confirmed incoming hold
                              settlement, contributor invoice, and a configured
                              Fiber node.
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canInitiatePayout || payoutActionBusy}
                            onClick={() => void handleExecutePayout()}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0] disabled:opacity-45 cursor-pointer"
                          >
                            {payoutActionBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Wallet className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {payout?.status === "failed"
                                ? "Retry contributor payout"
                                : "Initiate contributor payout"}
                            </span>
                          </button>
                        </div>

                        {!fiberConfigured && (
                          <p className="text-[11px] text-amber-200/90">
                            FIBER_RPC_URL is not configured on the server; real
                            outbound payments cannot run until a testnet/devnet
                            Fiber node is connected.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Payment audit events */}
                    {paymentEvents.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-[#64756D]">
                          Payment ledger events
                        </div>
                        {paymentEvents.slice(0, 6).map((ev) => (
                          <div
                            key={ev.id}
                            className="flex items-start justify-between gap-2 rounded-lg border border-[rgba(160,200,180,0.08)] bg-[#151F1B] px-3 py-2 text-[11px]"
                          >
                            <div>
                              <span className="font-mono text-[#91E7C0]">
                                {ev.direction === "incoming_hold"
                                  ? "INCOMING"
                                  : "OUTBOUND"}
                              </span>{" "}
                              <span className="font-medium text-[#F2F7F3]">
                                {ev.event_type}
                              </span>
                              <div className="text-[#A0ADA6]">{ev.detail}</div>
                            </div>
                            <span className="font-mono text-[#64756D] shrink-0">
                              {ev.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>

          {/* Activity timeline */}
          <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-6">
            <h3 className="text-sm font-semibold text-[#F2F7F3]">
              Recorded bounty activity
            </h3>
            {bountyEvents.length === 0 ? (
              <p className="mt-3 text-xs text-[#A0ADA6]">
                No timeline events recorded for this bounty yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {bountyEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] p-3.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#F2F7F3]">
                        {ev.title}
                      </div>
                      <div className="mt-0.5 text-[#A0ADA6]">{ev.detail}</div>
                    </div>
                    <span className="font-mono text-[11px] text-[#91E7C0] shrink-0">
                      {formatDateTime(ev.at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#F2F7F3]">
              Status & next step
            </h3>
            <p className="text-xs leading-relaxed text-[#A0ADA6]">
              {nextAction(bounty)}
            </p>

            <div className="space-y-2 pt-2 border-t border-[rgba(160,200,180,0.12)]">
              {actionError && (
                <div className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-xs text-rose-200">
                  {actionError}
                </div>
              )}

              {bounty.source === "live" && bounty.status === "funded" && (
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => void runLiveEndpoint("claim")}
                  className="w-full rounded-xl bg-[#20B985] px-4 py-2.5 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0] disabled:opacity-50 cursor-pointer"
                >
                  Claim issue
                </button>
              )}

              {bounty.source === "live" &&
                !bounty.invoice &&
                (bounty.status === "awaiting_funding" ||
                  bounty.status === "draft") && (
                  <div className="space-y-2 rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 text-xs text-amber-200">
                    <div>
                      {integrations?.fiber.state === "connected"
                        ? "This bounty is persisted in SQLite and ready for a Fiber testnet hold invoice."
                        : "FIBER_RPC_URL is not configured yet. This bounty is safely preserved in SQLite without a fabricated invoice."}
                    </div>
                    <button
                      type="button"
                      disabled={
                        actionBusy ||
                        integrations?.fiber.state !== "connected"
                      }
                      onClick={() => void runLiveEndpoint("invoice")}
                      className="w-full rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0] disabled:opacity-45 cursor-pointer"
                    >
                      Generate Fiber hold invoice
                    </button>
                  </div>
                )}

              {bounty.source === "live" && bounty.invoice && (
                <>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void runLiveEndpoint("sync-invoice")}
                    className="w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-4 py-2.5 text-xs font-medium text-[#F2F7F3] hover:border-[#20B985]/40 disabled:opacity-50 cursor-pointer"
                  >
                    Sync Fiber invoice status
                  </button>
                  {bounty.status === "ready_for_settlement" &&
                    bounty.invoice.fundingConfirmed &&
                    !bounty.invoice.settlementObserved && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runLiveEndpoint("settle")}
                        className="w-full rounded-xl bg-[#20B985] px-4 py-2.5 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0] disabled:opacity-50 cursor-pointer"
                      >
                        Settle verified hold invoice
                      </button>
                    )}
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void runLiveEndpoint("verify")}
                    className="w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-4 py-2.5 text-xs font-medium text-[#91E7C0] hover:border-[#20B985]/40 disabled:opacity-50 cursor-pointer"
                  >
                    Run GitHub verification
                  </button>
                  {!bounty.invoice.settlementObserved &&
                    bounty.status !== "settled" && (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runLiveEndpoint("cancel")}
                        className="w-full rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-2.5 text-xs font-medium text-rose-200 hover:bg-rose-400/20 disabled:opacity-50 cursor-pointer"
                      >
                        Request invoice cancellation
                      </button>
                    )}
                </>
              )}

              {bounty.source === "demo" && bounty.status === "funded" && (
                <button
                  type="button"
                  onClick={() => claimDemoBounty(bounty.id)}
                  className="w-full rounded-xl bg-[#20B985] px-4 py-2.5 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0] cursor-pointer"
                >
                  Claim issue in demo mode
                </button>
              )}

              {bounty.receiptId && (
                <Link
                  href={`/receipt/${bounty.receiptId}`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#20B985]/35 bg-[#20B985]/15 px-4 py-2.5 text-xs font-semibold text-[#91E7C0] hover:bg-[#20B985]/25"
                >
                  <ReceiptText className="h-4 w-4" />
                  <span>Open public evidence receipt</span>
                </Link>
              )}

              <Link
                href="/app/verification"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-4 py-2.5 text-xs font-medium text-[#F2F7F3] hover:border-[#20B985]/40"
              >
                <ShieldCheck className="h-4 w-4 text-[#91E7C0]" />
                <span>Inspect in Verification Centre</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
