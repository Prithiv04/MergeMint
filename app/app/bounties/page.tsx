"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, FolderGit2, Plus, Search } from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { demoRepositories } from "@/lib/demo-data";
import { daysUntil, formatBountyReward, formatDate } from "@/lib/format";
import { statusLabel, statusOrder } from "@/lib/status";
import type { BountyStatus } from "@/lib/types";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

type SortKey = "updated_desc" | "reward_desc" | "reward_asc" | "deadline_asc";
type DateFilter = "all" | "7d" | "30d" | "past";

function BountiesContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const {
    bounties,
    hydrated,
    dataMode,
    liveLoading,
    liveError,
    refreshLiveData,
    activeWorkspace,
    resetDemoData,
  } = useDemoStore();

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<BountyStatus | "all">("all");
  const [repoFilter, setRepoFilter] = useState<string>(
    activeWorkspace.repo ?? "all"
  );
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("updated_desc");
  const [simulatedError, setSimulatedError] = useState(false);

  const repoOptions = useMemo(() => {
    const set = new Set<string>(dataMode === "demo" ? demoRepositories : []);
    bounties.forEach((b) => set.add(b.repo));
    return Array.from(set);
  }, [bounties, dataMode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = bounties.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (repoFilter !== "all" && b.repo !== repoFilter) return false;

      if (dateFilter !== "all") {
        const d = daysUntil(b.deadline);
        if (dateFilter === "7d" && (d < 0 || d > 7)) return false;
        if (dateFilter === "30d" && (d < 0 || d > 30)) return false;
        if (dateFilter === "past" && d >= 0) return false;
      }

      if (!q) return true;
      return (
        b.issueTitle.toLowerCase().includes(q) ||
        b.repo.toLowerCase().includes(q) ||
        `#${b.issueNumber}`.includes(q) ||
        b.id.toLowerCase().includes(q) ||
        (b.contributor?.handle.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      const aAmt = BigInt(a.amountShannons || String(a.rewardCents));
      const bAmt = BigInt(b.amountShannons || String(b.rewardCents));
      if (sortBy === "reward_desc") return bAmt > aAmt ? 1 : bAmt < aAmt ? -1 : 0;
      if (sortBy === "reward_asc") return aAmt > bAmt ? 1 : aAmt < bAmt ? -1 : 0;
      if (sortBy === "deadline_asc")
        return Date.parse(a.deadline) - Date.parse(b.deadline);
      return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
    });
  }, [bounties, query, statusFilter, repoFilter, dateFilter, sortBy]);

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setRepoFilter("all");
    setDateFilter("all");
    setSortBy("updated_desc");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {dataMode === "live" ? (
              <span className="inline-flex items-center rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#93C5FD]">
                LIVE BOUNTIES
              </span>
            ) : (
              <DemoBadge label="DEMO BOUNTIES" theme="dark" />
            )}
            <span className="font-mono text-xs text-[#9CA3AF]">
              {filtered.length} of {bounties.length} records
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F3F4F6]">
            Bounty management
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {dataMode === "live"
              ? "Filter across persisted SQLite bounties, inspect acceptance criteria, or create a new native CKB bounty."
              : "Filter across all lifecycle states, inspect acceptance criteria, or draft a new sample bounty."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {dataMode === "demo" && (
            <button
              type="button"
              onClick={() => setSimulatedError((v) => !v)}
              className="rounded-lg border border-white/[0.1] bg-[#191F2B] px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:border-white/[0.18] hover:text-[#F3F4F6] cursor-pointer transition-colors"
            >
              {simulatedError ? "Clear preview error" : "Preview error state"}
            </button>
          )}
          <Link
            href="/app/bounties/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#3B82F6]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create bounty</span>
          </Link>
        </div>
      </div>

      {/* Filters bar */}
      <div className="rounded-xl border border-white/[0.08] bg-[#141922] p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#8B949E]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search issue #, title, repo, contributor..."
              className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#0F131A] pr-3 pl-9 text-xs text-[#F3F4F6] placeholder-[#8B949E] focus:border-[#3B82F6] focus:outline-none transition-colors"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={repoFilter}
              onChange={(e) => setRepoFilter(e.target.value)}
              aria-label="Filter by repository"
              className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#0F131A] px-3 text-xs text-[#F3F4F6] focus:border-[#3B82F6] focus:outline-none cursor-pointer transition-colors"
            >
              <option value="all">All repositories</option>
              {repoOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilter)}
              aria-label="Filter by deadline"
              className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#0F131A] px-3 text-xs text-[#F3F4F6] focus:border-[#3B82F6] focus:outline-none cursor-pointer transition-colors"
            >
              <option value="all">Any deadline</option>
              <option value="7d">Due in 7 days</option>
              <option value="30d">Due in 30 days</option>
              <option value="past">Past deadline</option>
            </select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[#8B949E]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort bounties"
              className="h-9 w-full rounded-lg border border-white/[0.1] bg-[#0F131A] px-3 text-xs text-[#F3F4F6] focus:border-[#3B82F6] focus:outline-none cursor-pointer transition-colors"
            >
              <option value="updated_desc">Recently updated</option>
              <option value="reward_desc">Highest reward</option>
              <option value="reward_asc">Lowest reward</option>
              <option value="deadline_asc">Earliest deadline</option>
            </select>
          </div>
        </div>

        {/* Status chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
              statusFilter === "all"
                ? "border-[#3B82F6]/35 bg-[#3B82F6]/15 text-[#93C5FD]"
                : "border-white/[0.08] bg-[#191F2B] text-[#9CA3AF] hover:border-white/[0.14] hover:text-[#F3F4F6]"
            }`}
          >
            All statuses
          </button>
          {statusOrder.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                statusFilter === st
                  ? "border-[#3B82F6]/35 bg-[#3B82F6]/15 text-[#93C5FD]"
                  : "border-white/[0.08] bg-[#191F2B] text-[#9CA3AF] hover:border-white/[0.14] hover:text-[#F3F4F6]"
              }`}
            >
              {statusLabel[st]}
            </button>
          ))}
        </div>
      </div>

      {/* Loading / Error / Empty / List states */}
      {!hydrated || (dataMode === "live" && liveLoading && bounties.length === 0 && !liveError) ? (
        <AppLoadingSkeleton rows={4} />
      ) : dataMode === "live" && liveError ? (
        <AppErrorState
          title="Unable to load live SQLite bounties"
          description={liveError}
          onRetry={() => void refreshLiveData()}
        />
      ) : dataMode === "demo" && simulatedError ? (
        <AppErrorState
          title="Sample backend connection error"
          description="Preview of the error state when GitHub or Fiber RPC endpoints are unreachable."
          onRetry={() => setSimulatedError(false)}
        />
      ) : filtered.length === 0 ? (
        <AppEmptyState
          icon={FolderGit2}
          title={
            bounties.length === 0
              ? dataMode === "live"
                ? "No live bounties persisted yet"
                : "No bounties in this workspace yet"
              : "No bounties match these filters"
          }
          description={
            bounties.length === 0
              ? dataMode === "live"
                ? "Create your first native CKB bounty backed by GitHub issue metadata and SQLite persistence."
                : "Create your first bounty or restore the sample fixtures to explore every lifecycle stage."
              : "Clear your search or status filters to inspect all records."
          }
          actionLabel={
            bounties.length === 0 ? "Create bounty" : "Reset filters"
          }
          actionHref={bounties.length === 0 ? "/app/bounties/new" : undefined}
          onAction={bounties.length === 0 ? undefined : clearFilters}
          secondaryLabel={dataMode === "demo" ? "Restore default fixtures" : undefined}
          onSecondary={dataMode === "demo" ? resetDemoData : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <Link
              key={b.id}
              href={`/app/bounties/${b.id}`}
              className="group block rounded-xl border border-white/[0.08] bg-[#141922] p-4 sm:p-5 transition-colors hover:border-[#3B82F6]/35 hover:bg-[#191F2B]/70"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#9CA3AF]">
                    <span className="text-[#93C5FD]">{b.repo}</span>
                    <span>·</span>
                    <span>Issue #{b.issueNumber}</span>
                    {b.localDraft && (
                      <span className="rounded border border-white/[0.08] bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
                        LOCAL DEMO
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[#F3F4F6] group-hover:text-[#60A5FA] transition-colors">
                    {b.issueTitle}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9CA3AF]">
                    <span>
                      Contributor:{" "}
                      <span className="font-mono text-[#F3F4F6]">
                        {b.contributor ? `@${b.contributor.handle}` : "Unclaimed"}
                      </span>
                    </span>
                    <span>
                      Deadline:{" "}
                      <span className="font-mono text-[#F3F4F6]">
                        {formatDate(b.deadline)}
                      </span>
                    </span>
                    {b.pullRequest && (
                      <span>
                        PR:{" "}
                        <span className="font-mono text-[#60A5FA]">
                          #{b.pullRequest.number} ({b.pullRequest.state})
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="font-mono text-lg font-semibold tabular-nums text-[#F3F4F6]">
                    {formatBountyReward(b)}
                  </div>
                  <StatusBadge status={b.status} theme="dark" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BountiesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-3">
          <div className="h-12 w-64 animate-pulse rounded-xl bg-[#141922]" />
          <div className="h-32 animate-pulse rounded-xl bg-[#141922]" />
        </div>
      }
    >
      <BountiesContent />
    </Suspense>
  );
}
