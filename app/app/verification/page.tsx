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
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-emerald-700">
                LIVE VERIFIER
              </span>
            ) : (
              <DemoBadge label="DEMO VERIFIER" theme="light" />
            )}
            <span className="font-mono text-xs text-slate-500">
              {dataMode === "live"
                ? "Deterministic PR, CI & snapshot runs from SQLite"
                : "Deterministic GitHub + Snapshot evaluation fixtures"}
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Verification Centre
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Inspect pull request merge states, required CI runs, acceptance
            snapshot comparisons, and settlement authorization decisions.
          </p>
        </div>
        {dataMode === "demo" && (
          <button
            type="button"
            onClick={() => setSimulatedError((v) => !v)}
            className="self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-2xs hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 cursor-pointer transition-colors"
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
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-amber-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending verification jobs</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {counts.pending}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter("passed")}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-emerald-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Successful verifications</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {counts.passed}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilter("failed")}
          className="rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-rose-300 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Failed verifications</span>
            <XCircle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-rose-700">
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
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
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
                    "w-full rounded-xl border p-4 text-left shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors cursor-pointer",
                    isSelected
                      ? "border-blue-300 bg-blue-50/50"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-blue-700">
                      {b?.repo ?? job.bountyId}
                    </span>
                    <span
                      className={cn(
                        "rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium",
                        job.outcome === "passed"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : job.outcome === "failed"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                      )}
                    >
                      {job.outcome.replace("_", " ")}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-slate-900">
                    {job.prTitle}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500">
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
              <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs font-medium text-blue-700">
                      {active.mergeState === "merged" ? (
                        <GitMerge className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <GitPullRequest className="h-4 w-4 text-amber-600" />
                      )}
                      <span>{active.prTitle}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-xs text-slate-500">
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
                    <div className="text-[11px] text-slate-500">
                      Settlement authorization
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 font-mono text-xs font-semibold",
                        active.settlement === "authorized"
                          ? "text-emerald-700"
                          : "text-amber-700"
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
                  <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-relaxed text-rose-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <div className="font-semibold">Why verification failed</div>
                      <p className="mt-1">{active.failureSummary}</p>
                    </div>
                  </div>
                )}

                {/* 7-step deterministic sequence */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    7-step verification sequence
                  </h3>
                  <div className="mt-3 space-y-2">
                    {active.steps.map((step, i) => (
                      <div
                        key={step.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          {step.status === "passed" ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          ) : step.status === "failed" ? (
                            <XCircle className="h-4 w-4 text-rose-600" />
                          ) : step.status === "pending" ? (
                            <Clock className="h-4 w-4 text-amber-600" />
                          ) : (
                            <span className="h-3.5 w-3.5 rounded-full border border-slate-300" />
                          )}
                          <span className="font-medium text-slate-900">
                            {i + 1}. {step.label}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500">
                          {step.detail}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Individual CI checks */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Required CI results
                  </h3>
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {active.checks.map((c) => (
                      <div
                        key={c.name}
                        className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-slate-900">
                            {c.name}
                          </span>
                          <span
                            className={cn(
                              "font-mono text-[11px] font-medium",
                              c.status === "passed"
                                ? "text-emerald-700"
                                : c.status === "failed"
                                  ? "text-rose-700"
                                  : "text-amber-700"
                            )}
                          >
                            {c.status}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">{c.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Snapshot comparison */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                      <FileCheck2 className="h-4 w-4 text-[#2563EB]" />
                      Acceptance snapshot comparison
                    </span>
                    <span className="font-mono text-xs font-medium text-blue-700">
                      {active.snapshot.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {active.snapshot.summary}
                  </p>

                  <div className="mt-3 space-y-2">
                    {active.snapshot.paths.map((p) => (
                      <div
                        key={p.path}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-[11px]"
                      >
                        <span className="text-slate-900">{p.path}</span>
                        <div className="flex items-center gap-3 text-slate-500">
                          <span>exp: {p.expected}</span>
                          <span>got: {p.actual ?? "pending"}</span>
                          <span
                            className={
                              p.matched === true
                                ? "font-semibold text-emerald-700"
                                : p.matched === false
                                  ? "font-semibold text-rose-700"
                                  : "font-semibold text-amber-700"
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
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <Link
                      href={`/app/bounties/${linkedBounty.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>View linked bounty ({linkedBounty.id}) →</span>
                    </Link>
                    {linkedBounty.receiptId && (
                      <Link
                        href={`/receipt/${linkedBounty.receiptId}`}
                        className="text-xs font-medium text-emerald-700 hover:underline"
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
