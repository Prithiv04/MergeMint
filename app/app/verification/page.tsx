"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck2,
  GitMerge,
  GitPullRequest,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatDateTime } from "@/lib/format";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

type VerFilter = "all" | "in_progress" | "passed" | "failed";

export default function VerificationCentrePage() {
  const {
    hydrated,
    liveLoading,
    liveError,
    refreshLiveData,
    verifications,
    getBountyById,
  } = useDemoStore();
  const [filter, setFilter] = useState<VerFilter>("all");
  const [selectedId, setSelectedId] = useState<string>(
    verifications[0]?.id ?? ""
  );

  const filtered = useMemo(() => {
    if (filter === "all") return verifications;
    return verifications.filter((v) => v.outcome === filter);
  }, [verifications, filter]);

  const active =
    filtered.find((v) => v.id === selectedId) ?? filtered[0] ?? null;
  const linkedBounty = active ? getBountyById(active.bountyId) : undefined;

  const counts = useMemo(
    () => ({
      pending: verifications.filter((v) => v.outcome === "in_progress").length,
      passed: verifications.filter((v) => v.outcome === "passed").length,
      failed: verifications.filter((v) => v.outcome === "failed").length,
    }),
    [verifications]
  );

  return (
    <div className="w-full max-w-full space-y-6 overflow-x-hidden">
      {/* Header */}
      <div>
        <p className="text-sm text-[#929BAA]">
          Inspect pull request merge states, required CI runs, acceptance
          snapshot comparisons, and settlement authorization decisions.
        </p>
      </div>

      {/* Summary pills */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setFilter("in_progress")}
          className="rounded-xl border border-white/[0.08] bg-[#141922] p-4 text-left hover:border-amber-400/35 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
            <span>Pending verification jobs</span>
            <Clock className="h-4 w-4 text-amber-300" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F3F4F6]">
            {counts.pending}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter("passed")}
          className="rounded-xl border border-white/[0.08] bg-[#141922] p-4 text-left hover:border-[#10B981]/35 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
            <span>Successful verifications</span>
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#34D399]">
            {counts.passed}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter("failed")}
          className="rounded-xl border border-white/[0.08] bg-[#141922] p-4 text-left hover:border-rose-400/35 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
            <span>Failed verifications</span>
            <XCircle className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-rose-300">
            {counts.failed}
          </div>
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "all", label: "All jobs" },
            { key: "in_progress", label: "Pending" },
            { key: "passed", label: "Passed" },
            { key: "failed", label: "Failed" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors",
              filter === tab.key
                ? "border-[#3B82F6]/35 bg-[#3B82F6]/15 text-[#93C5FD]"
                : "border-white/[0.08] bg-[#191F2B] text-[#9CA3AF] hover:border-white/[0.15] hover:text-[#F3F4F6]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Master-detail layout with loading / error / empty states */}
      {!hydrated || (liveLoading && verifications.length === 0 && !liveError) ? (
        <AppLoadingSkeleton rows={4} />
      ) : liveError ? (
        <AppErrorState
          title="Unable to load verification jobs"
          description={liveError}
          onRetry={() => void refreshLiveData()}
        />
      ) : filtered.length === 0 ? (
        <AppEmptyState
          icon={ShieldCheck}
          title={
            verifications.length === 0
              ? "No verification jobs yet"
              : "No verification jobs match this filter"
          }
          description={
            verifications.length === 0
              ? "Verification jobs appear here after a linked pull request triggers GitHub CI and snapshot checks."
              : "Switch back to All jobs or inspect active bounties."
          }
          actionLabel={
            verifications.length === 0 ? "View bounties" : "Show all jobs"
          }
          actionHref={
            verifications.length === 0 ? "/app/bounties" : undefined
          }
          onAction={
            verifications.length === 0 ? undefined : () => setFilter("all")
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Job list */}
          <div className="min-w-0 xl:col-span-4 space-y-3">
            {filtered.map((job) => {
              const b = getBountyById(job.bountyId);
              const isSelected = active?.id === job.id;
              return (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => setSelectedId(job.id)}
                  className={cn(
                    "w-full min-w-0 rounded-lg border p-4 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "border-[#6385FF]/45 bg-[#181D27]"
                      : "border-[#222936] bg-[#141821] hover:border-[#323C4F]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-medium text-[#6385FF]">
                      {b?.repo ?? job.bountyId}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium",
                        job.outcome === "passed"
                          ? "border-[#20C997]/25 bg-[#20C997]/10 text-[#20C997]"
                          : job.outcome === "failed"
                            ? "border-[#F07878]/25 bg-[#F07878]/10 text-[#F07878]"
                            : "border-[#E9B65C]/25 bg-[#E9B65C]/10 text-[#E9B65C]"
                      )}
                    >
                      {job.outcome.replace("_", " ")}
                    </span>
                  </div>
                  <div className="mt-1.5 truncate text-sm font-semibold text-[#F5F6FA]">
                    {job.prTitle}
                  </div>
                  <div className="mt-1 truncate font-mono text-[11px] text-[#929BAA]">
                    {job.mergeCommit
                      ? `Merge SHA ${job.mergeCommit}`
                      : "PR open (not merged)"}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected verification inspector */}
          {active && (
            <div className="min-w-0 xl:col-span-8 space-y-5">
              <div className="min-w-0 overflow-hidden rounded-lg border border-[#222936] bg-[#141821] p-4 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#222936] pb-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-xs text-[#6385FF]">
                      {active.mergeState === "merged" ? (
                        <GitMerge className="h-4 w-4 shrink-0 text-[#20C997]" />
                      ) : (
                        <GitPullRequest className="h-4 w-4 shrink-0 text-[#E9B65C]" />
                      )}
                      <span className="break-words">{active.prTitle}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[#929BAA]">
                      <span className="break-all">Workflow: {active.requiredWorkflow}</span>
                      <span>·</span>
                      <span>
                        Timestamp:{" "}
                        {active.timestamp
                          ? formatDateTime(active.timestamp)
                          : "In progress"}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 sm:text-right">
                    <div className="text-[11px] text-[#929BAA]">
                      Settlement authorization
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 font-mono text-xs font-semibold",
                        active.settlement === "authorized"
                          ? "text-[#20C997]"
                          : "text-[#E9B65C]"
                      )}
                    >
                      {active.settlement === "authorized"
                        ? "Authorized"
                        : "Not authorized"}
                    </div>
                  </div>
                </div>

                {/* Failure explanation banner when applicable */}
                {active.failureSummary && (
                  <div className="flex items-start gap-2.5 rounded-md border border-[#F07878]/30 bg-[#F07878]/10 p-4 text-xs leading-relaxed text-[#F07878]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <div className="font-semibold">Why verification failed</div>
                      <p className="mt-1 text-[#F5F6FA]/90">
                        {active.failureSummary}
                      </p>
                    </div>
                  </div>
                )}

                {/* 7-step deterministic sequence */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#929BAA]">
                    7-step verification sequence
                  </h3>
                  <div className="mt-3 space-y-2">
                    {active.steps.map((step, i) => (
                      <div
                        key={step.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#222936] bg-[#10141C] px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {step.status === "passed" ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#20C997]" />
                          ) : step.status === "failed" ? (
                            <XCircle className="h-4 w-4 shrink-0 text-[#F07878]" />
                          ) : step.status === "pending" ? (
                            <Clock className="h-4 w-4 shrink-0 text-[#E9B65C]" />
                          ) : (
                            <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#929BAA]/50" />
                          )}
                          <span className="font-medium text-[#F5F6FA]">
                            {i + 1}. {step.label}
                          </span>
                        </div>
                        <span className="min-w-0 break-words font-mono text-[11px] text-[#929BAA]">
                          {step.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Individual CI checks */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#929BAA]">
                    Required CI results
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {active.checks.map((c) => (
                      <div
                        key={c.name}
                        className="min-w-0 rounded-md border border-[#222936] bg-[#10141C] p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono font-semibold text-[#F5F6FA]">
                            {c.name}
                          </span>
                          <span
                            className={cn(
                              "shrink-0 font-mono text-[11px]",
                              c.status === "passed"
                                ? "text-[#20C997]"
                                : c.status === "failed"
                                  ? "text-[#F07878]"
                                  : "text-[#E9B65C]"
                            )}
                          >
                            {c.status}
                          </span>
                        </div>
                        <p className="mt-1 break-words text-[#929BAA]">{c.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Snapshot comparison */}
                <div className="rounded-md border border-[#222936] bg-[#10141C] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-semibold text-[#F5F6FA]">
                      <FileCheck2 className="h-4 w-4 text-[#6385FF]" />
                      Acceptance snapshot comparison
                    </span>
                    <span className="font-mono text-xs text-[#6385FF]">
                      {active.snapshot.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#929BAA]">
                    {active.snapshot.summary}
                  </p>

                  <div className="mt-3 space-y-2">
                    {active.snapshot.paths.map((p) => (
                      <div
                        key={p.path}
                        className="flex flex-col gap-1.5 rounded-md border border-[#222936] bg-[#141821] px-3 py-2.5 font-mono text-[11px] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
                      >
                        <span className="min-w-0 break-all font-medium text-[#F5F6FA]">
                          {p.path}
                        </span>
                        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[#929BAA]">
                          <span className="break-all">exp: {p.expected}</span>
                          <span className="break-all">got: {p.actual ?? "pending"}</span>
                          <span
                            className={cn(
                              "shrink-0 font-semibold",
                              p.matched === true
                                ? "text-[#20C997]"
                                : p.matched === false
                                  ? "text-[#F07878]"
                                  : "text-[#E9B65C]"
                            )}
                          >
                            {p.matched === true
                              ? "MATCHED"
                              : p.matched === false
                                ? "MISMATCH"
                                : "PENDING"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {linkedBounty && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#222936] pt-4">
                    <Link
                      href={`/app/bounties/${linkedBounty.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6385FF] hover:underline"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>View linked bounty ({linkedBounty.id}) →</span>
                    </Link>
                    {linkedBounty.receiptId && (
                      <Link
                        href={`/receipt/${linkedBounty.receiptId}`}
                        className="text-xs font-medium text-[#20C997] hover:underline"
                      >
                        Open public receipt ({linkedBounty.receiptId}) →
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
