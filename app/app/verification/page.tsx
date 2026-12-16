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
import { DemoBadge } from "@/components/shared/DemoBadge";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

type VerFilter = "all" | "in_progress" | "passed" | "failed";

export default function VerificationCentrePage() {
  const {
    hydrated,
    dataMode,
    liveLoading,
    liveError,
    refreshLiveData,
    verifications,
    getBountyById,
    resetDemoData,
  } = useDemoStore();
  const [filter, setFilter] = useState<VerFilter>("all");
  const [selectedId, setSelectedId] = useState<string>(
    verifications[0]?.id ?? ""
  );
  const [simulatedError, setSimulatedError] = useState(false);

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {dataMode === "live" ? (
              <span className="inline-flex items-center rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#93C5FD]">
                LIVE VERIFIER
              </span>
            ) : (
              <DemoBadge label="DEMO VERIFIER" theme="dark" />
            )}
            <span className="font-mono text-xs text-[#9CA3AF]">
              {dataMode === "live"
                ? "Deterministic PR, CI & snapshot runs from SQLite"
                : "Deterministic GitHub + Snapshot evaluation fixtures"}
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F3F4F6]">
            Verification Centre
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Inspect pull request merge states, required CI runs, acceptance
            snapshot comparisons, and settlement authorization decisions.
          </p>
        </div>
        {dataMode === "demo" && (
          <button
            type="button"
            onClick={() => setSimulatedError((v) => !v)}
            className="self-start rounded-lg border border-white/[0.1] bg-[#191F2B] px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:border-white/[0.18] hover:text-[#F3F4F6] cursor-pointer transition-colors"
          >
            {simulatedError ? "Clear preview error" : "Preview error state"}
          </button>
        )}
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
      {!hydrated || (dataMode === "live" && liveLoading && verifications.length === 0 && !liveError) ? (
        <AppLoadingSkeleton rows={4} />
      ) : dataMode === "live" && liveError ? (
        <AppErrorState
          title="Unable to load live verification jobs"
          description={liveError}
          onRetry={() => void refreshLiveData()}
        />
      ) : dataMode === "demo" && simulatedError ? (
        <AppErrorState
          title="GitHub webhook verifier offline"
          description="Preview of the error state when GitHub check-run or merge payloads cannot be fetched."
          onRetry={() => setSimulatedError(false)}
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
              : "Try switching back to All jobs or inspect active bounties."
          }
          actionLabel={
            verifications.length === 0
              ? dataMode === "demo"
                ? "Restore sample data"
                : "View bounties"
              : "Show all jobs"
          }
          actionHref={
            verifications.length === 0 && dataMode === "live"
              ? "/app/bounties"
              : undefined
          }
          onAction={
            verifications.length === 0
              ? dataMode === "demo"
                ? resetDemoData
                : undefined
              : () => setFilter("all")
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Job list */}
        <div className="xl:col-span-4 space-y-3">
          {filtered.map((job) => {
            const b = getBountyById(job.bountyId);
            const isSelected = active?.id === job.id;
            return (
              <button
                key={job.id}
                type="button"
                onClick={() => setSelectedId(job.id)}
                className={cn(
                  "w-full rounded-xl border p-4 text-left transition-colors cursor-pointer",
                  isSelected
                    ? "border-[#3B82F6]/45 bg-[#191F2B]"
                    : "border-white/[0.08] bg-[#141922] hover:border-white/[0.16]"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#93C5FD]">
                    {b?.repo ?? job.bountyId}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                      job.outcome === "passed"
                        ? "bg-[#10B981]/15 text-[#34D399]"
                        : job.outcome === "failed"
                          ? "bg-rose-400/15 text-rose-300"
                          : "bg-amber-400/15 text-amber-200"
                    )}
                  >
                    {job.outcome.replace("_", " ")}
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-[#F3F4F6]">
                  {job.prTitle}
                </div>
                <div className="mt-1 font-mono text-[11px] text-[#9CA3AF]">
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
          <div className="xl:col-span-8 space-y-5">
            <div className="rounded-xl border border-white/[0.08] bg-[#141922] p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-xs text-[#93C5FD]">
                    {active.mergeState === "merged" ? (
                      <GitMerge className="h-4 w-4 text-[#10B981]" />
                    ) : (
                      <GitPullRequest className="h-4 w-4 text-amber-300" />
                    )}
                    <span>{active.prTitle}</span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-xs text-[#9CA3AF]">
                    <span>Workflow: {active.requiredWorkflow}</span>
                    <span>·</span>
                    <span>
                      Timestamp:{" "}
                      {active.timestamp
                        ? formatDateTime(active.timestamp)
                        : "In progress"}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#9CA3AF]">
                    Settlement authorization
                  </div>
                  <div
                    className={cn(
                      "mt-0.5 font-mono text-xs font-semibold",
                      active.settlement === "authorized"
                        ? "text-[#34D399]"
                        : "text-amber-200"
                    )}
                  >
                    {active.settlement === "authorized"
                      ? "Authorized (demo fixture)"
                      : "Not authorized"}
                  </div>
                </div>
              </div>

              {/* Failure explanation banner when applicable */}
              {active.failureSummary && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-400/10 p-4 text-xs leading-relaxed text-rose-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Why verification failed</div>
                    <p className="mt-1">{active.failureSummary}</p>
                  </div>
                </div>
              )}

              {/* 7-step deterministic sequence */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  7-step verification sequence
                </h3>
                <div className="mt-3 space-y-2">
                  {active.steps.map((step, i) => (
                    <div
                      key={step.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0F131A] px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {step.status === "passed" ? (
                          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                        ) : step.status === "failed" ? (
                          <XCircle className="h-4 w-4 text-rose-400" />
                        ) : step.status === "pending" ? (
                          <Clock className="h-4 w-4 text-amber-300" />
                        ) : (
                          <span className="h-3.5 w-3.5 rounded-full border border-[#6B7280]" />
                        )}
                        <span className="font-medium text-[#F3F4F6]">
                          {i + 1}. {step.label}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#9CA3AF]">
                        {step.detail}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Individual CI checks */}
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  Required CI results
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {active.checks.map((c) => (
                    <div
                      key={c.name}
                      className="rounded-lg border border-white/[0.07] bg-[#0F131A] p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-[#F3F4F6]">
                          {c.name}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-[11px]",
                            c.status === "passed"
                              ? "text-[#34D399]"
                              : c.status === "failed"
                                ? "text-rose-300"
                                : "text-amber-200"
                          )}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[#9CA3AF]">{c.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Snapshot comparison */}
              <div className="rounded-lg border border-white/[0.07] bg-[#0F131A] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-xs font-semibold text-[#F3F4F6]">
                    <FileCheck2 className="h-4 w-4 text-[#60A5FA]" />
                    Acceptance snapshot comparison
                  </span>
                  <span className="font-mono text-xs text-[#93C5FD]">
                    {active.snapshot.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#9CA3AF]">
                  {active.snapshot.summary}
                </p>

                <div className="mt-3 space-y-2">
                  {active.snapshot.paths.map((p) => (
                    <div
                      key={p.path}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#141922] px-3 py-2 font-mono text-[11px]"
                    >
                      <span className="text-[#F3F4F6]">{p.path}</span>
                      <div className="flex items-center gap-3 text-[#9CA3AF]">
                        <span>exp: {p.expected}</span>
                        <span>got: {p.actual ?? "pending"}</span>
                        <span
                          className={
                            p.matched === true
                              ? "text-[#34D399]"
                              : p.matched === false
                                ? "text-rose-300"
                                : "text-amber-200"
                          }
                        >
                          {p.matched === true
                            ? "MATCH"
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
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                  <Link
                    href={`/app/bounties/${linkedBounty.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] hover:underline"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>View linked bounty ({linkedBounty.id}) →</span>
                  </Link>
                  {linkedBounty.receiptId && (
                    <Link
                      href={`/receipt/${linkedBounty.receiptId}`}
                      className="text-xs font-medium text-[#34D399] hover:underline"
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
