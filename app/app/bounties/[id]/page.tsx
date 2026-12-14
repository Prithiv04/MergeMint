"use client";

import React, { useState } from "react";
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
  ReceiptText,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatBountyReward, formatDate, formatDateTime } from "@/lib/format";
import { nextAction, timelineSteps } from "@/lib/status";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FiberPaymentPanel } from "@/components/app/FiberPaymentPanel";

export default function BountyDetailPage() {
  const params = useParams<{ id: string }>();
  const prefersReduced = useReducedMotion();
  const {
    getBountyById,
    getVerificationForBounty,
    activity,
    claimDemoBounty,
    refreshLiveData,
  } = useDemoStore();
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const bounty = getBountyById(params.id);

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
      await refreshLiveData();
    } catch {
      setActionError("Network error while contacting backend API.");
    } finally {
      setActionBusy(false);
    }
  };

  if (!bounty) {
    return (
      <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-10 text-center">
        <h2 className="text-lg font-semibold text-[#F2F7F3]">
          Bounty not found
        </h2>
        <p className="mt-1 text-xs text-[#A0ADA6]">
          The requested bounty ID ({params.id}) is not in the current demo
          fixtures.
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

          {/* Activity timeline */}
          <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-6">
            <h3 className="text-sm font-semibold text-[#F2F7F3]">
              Recorded bounty activity
            </h3>
            {bountyEvents.length === 0 ? (
              <p className="mt-3 text-xs text-[#A0ADA6]">
                No timeline events recorded for this fixture yet.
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
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void runLiveEndpoint("verify")}
                    className="w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-4 py-2.5 text-xs font-medium text-[#91E7C0] hover:border-[#20B985]/40 disabled:opacity-50 cursor-pointer"
                  >
                    Run GitHub verification
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void runLiveEndpoint("cancel")}
                    className="w-full rounded-xl border border-rose-400/25 bg-rose-400/10 px-4 py-2.5 text-xs font-medium text-rose-200 hover:bg-rose-400/20 disabled:opacity-50 cursor-pointer"
                  >
                    Request invoice cancellation
                  </button>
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
