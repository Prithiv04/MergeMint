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
              <span className="inline-flex items-center rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#20C997]">
                LIVE VERIFIER
              </span>
            ) : (
              <DemoBadge label="DEMO VERIFIER" theme="dark" />
            )}
            <span className="font-mono text-xs text-[#929BAA]">
              {dataMode === "live"
                ? "Deterministic PR, CI & snapshot runs from SQLite"
                : "Deterministic GitHub + Snapshot evaluation fixtures"}
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F6FA]">
            Verification Centre
          </h2>
          <p className="mt-1 text-sm text-[#929BAA]">
            Inspect pull request merge states, required CI runs, acceptance
            snapshot comparisons, and settlement authorization decisions.
          </p>
        </div>
        {dataMode === "demo" && (
          <button
            type="button"
            onClick={() => setSimulatedError((v) => !v)}
            className="self-start rounded-md border border-[#222936] bg-[#141821] px-3 py-2 text-xs font-medium text-[#929BAA] hover:border-[#323C4F] hover:bg-[#181D27] hover:text-[#F5F6FA] cursor-pointer transition-colors"
          >
            {simulatedError ? "Clear preview error" : "Preview error state"}
          </button>
        )}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setFilter("in_progress")}
          className="rounded-lg border border-[#222936] bg-[#141821] p-4 text-left hover:border-[#E9B65C]/40 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#929BAA]">
            <span>Pending verification jobs</span>
            <Clock className="h-4 w-4 text-[#E9B65C]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F5F6FA]">
            {counts.pending}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter("passed")}
          className="rounded-lg border border-[#222936] bg-[#141821] p-4 text-left hover:border-[#20C997]/40 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#929BAA]">
            <span>Successful verifications</span>
            <CheckCircle2 className="h-4 w-4 text-[#20C997]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#20C997]">
            {counts.passed}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter("failed")}
          className="rounded-lg border border-[#222936] bg-[#141821] p-4 text-left hover:border-[#F07878]/40 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-[#929BAA]">
            <span>Failed verifications</span>
            <XCircle className="h-4 w-4 text-[#F07878]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F07878]">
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
              "rounded-md border px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-colors",
              filter === tab.key
                ? "border-[#6385FF]/35 bg-[#6385FF]/12 text-[#9CB3FF]"
                : "border-[#222936] bg-[#141821] text-[#929BAA] hover:border-[#323C4F] hover:text-[#F5F6FA]"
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
                    "w-full rounded-lg border p-4 text-left transition-colors cursor-pointer",
                    isSelected
                      ? "border-[#6385FF]/45 bg-[#181D27]"
                      : "border-[#222936] bg-[#141821] hover:border-[#323C4F]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-[#6385FF]">
                      {b?.repo ?? job.bountyId}
                    </span>
                    <span
                      className={cn(
                        "rounded border px-2 py-0.5 font-mono text-[10px] font-medium",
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
                  <div className="mt-1.5 text-sm font-semibold text-[#F5F6FA]">
                    {job.prTitle}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-[#929BAA]">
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
              <div className="rounded-lg border border-[#222936] bg-[#141821] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#222936] pb-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs font-medium text-[#6385FF]">
                      {active.mergeState === "merged" ? (
                        <GitMerge className="h-4 w-4 text-[#20C997]" />
                      ) : (
                        <GitPullRequest className="h-4 w-4 text-[#E9B65C]" />
                      )}
                      <span>{active.prTitle}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-xs text-[#929BAA]">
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
                        ? "Authorized (demo fixture)"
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
                      <p className="mt-1 text-[#F5F6FA]/90">{active.failureSummary}</p>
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
                        <div className="flex items-center gap-2.5">
                          {step.status === "passed" ? (
                            <CheckCircle2 className="h-4 w-4 text-[#20C997]" />
                          ) : step.status === "failed" ? (
                            <XCircle className="h-4 w-4 text-[#F07878]" />
                          ) : step.status === "pending" ? (
                            <Clock className="h-4 w-4 text-[#E9B65C]" />
                          ) : (
                            <span className="h-3.5 w-3.5 rounded-full border border-[#222936]" />
                          )}
                          <span className="font-medium text-[#F5F6FA]">
                            {i + 1}. {step.label}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[#929BAA]">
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
                        className="rounded-md border border-[#222936] bg-[#10141C] p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-[#F5F6FA]">
                            {c.name}
                          </span>
                          <span
                            className={cn(
                              "font-mono text-[11px] font-medium",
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
                        <p className="mt-1 text-[#929BAA]">{c.detail}</p>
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
                    <span className="font-mono text-xs font-medium text-[#6385FF]">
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
                        className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#222936] bg-[#141821] px-3 py-2 font-mono text-[11px]"
                      >
                        <span className="text-[#F5F6FA]">{p.path}</span>
                        <div className="flex items-center gap-3 text-[#929BAA]">
                          <span>exp: {p.expected}</span>
                          <span>got: {p.actual ?? "pending"}</span>
                          <span
                            className={
                              p.matched === true
                                ? "font-semibold text-[#20C997]"
                                : p.matched === false
                                  ? "font-semibold text-[#F07878]"
                                  : "font-semibold text-[#E9B65C]"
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
