"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, FolderGit2, Plus, Search } from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { daysUntil, formatBountyReward, formatDate } from "@/lib/format";
import { statusLabel, statusOrder } from "@/lib/status";
import type { BountyStatus } from "@/lib/types";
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
    liveLoading,
    liveError,
    refreshLiveData,
    activeWorkspace,
  } = useDemoStore();

  const [query, setQuery] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState<BountyStatus | "all">("all");
  const [repoFilter, setRepoFilter] = useState<string>(
    activeWorkspace.repo ?? "all"
  );
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("updated_desc");

  const repoOptions = useMemo(() => {
    const set = new Set<string>();
    bounties.forEach((b) => set.add(b.repo));
    return Array.from(set).sort();
  }, [bounties]);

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
          <p className="text-sm text-[#929BAA]">
            Filter bounties across lifecycle stages, inspect acceptance rules, or launch a new CKB bounty.{" "}
            <span className="font-mono text-xs text-[#F5F6FA]">
              ({filtered.length} of {bounties.length})
            </span>
          </p>
        </div>

        <Link
          href="/app/bounties/new"
          className="inline-flex items-center gap-1.5 self-start rounded-md bg-[#6385FF] px-4 py-2 text-xs font-semibold text-[#090B10] transition-colors hover:bg-[#7A98FF]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Bounty</span>
        </Link>
      </div>

                {/* Filters bar */}
                  <div className="rounded-lg border border-[#222936] bg-[#141821] p-4 space-y-3">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                      <div className="relative md:col-span-4">
                        <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#929BAA]" />
                        <input
                          type="search"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder="Search issue #, title, repo, contributor..."
                          className="h-9 w-full rounded-md border border-[#222936] bg-[#10141C] pr-3 pl-9 text-xs text-[#F5F6FA] placeholder-[#929BAA]/70 focus:border-[#6385FF] focus:outline-none transition-colors"
                        />
                      </div>

                      <div className="md:col-span-3">
                        <select
                          value={repoFilter}
                          onChange={(e) => setRepoFilter(e.target.value)}
                          aria-label="Filter by repository"
                          className="h-9 w-full rounded-md border border-[#222936] bg-[#10141C] px-3 text-xs text-[#F5F6FA] focus:border-[#6385FF] focus:outline-none cursor-pointer transition-colors"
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
                          className="h-9 w-full rounded-md border border-[#222936] bg-[#10141C] px-3 text-xs text-[#F5F6FA] focus:border-[#6385FF] focus:outline-none cursor-pointer transition-colors"
                        >
                          <option value="all">Any deadline</option>
                          <option value="7d">Due in 7 days</option>
                          <option value="30d">Due in 30 days</option>
                          <option value="past">Past deadline</option>
                        </select>
                      </div>

                      <div className="md:col-span-3 flex items-center gap-2">
                        <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[#929BAA]" />
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as SortKey)}
                          aria-label="Sort bounties"
                          className="h-9 w-full rounded-md border border-[#222936] bg-[#10141C] px-3 text-xs text-[#F5F6FA] focus:border-[#6385FF] focus:outline-none cursor-pointer transition-colors"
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
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${statusFilter === "all"
                          ? "border-[#6385FF]/35 bg-[#6385FF]/12 text-[#9CB3FF]"
                          : "border-[#222936] bg-[#10141C] text-[#929BAA] hover:border-[#323C4F] hover:text-[#F5F6FA]"
                          }`}
                      >
                        All statuses
                      </button>
                      {statusOrder.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${statusFilter === st
                            ? "border-[#6385FF]/35 bg-[#6385FF]/12 text-[#9CB3FF]"
                            : "border-[#222936] bg-[#10141C] text-[#929BAA] hover:border-[#323C4F] hover:text-[#F5F6FA]"
                            }`}
                        >
                          {statusLabel[st]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Loading / Error / Empty / List states */}
                  {!hydrated || (liveLoading && bounties.length === 0 && !liveError) ? (
                    <AppLoadingSkeleton rows={4} />
                  ) : liveError ? (
                    <AppErrorState
                      title="Unable to load bounties"
                      description={liveError}
                      onRetry={() => void refreshLiveData()}
                    />
                  ) : filtered.length === 0 ? (
                    <AppEmptyState
                      icon={FolderGit2}
                      title={
                        bounties.length === 0
                          ? "No bounties created yet"
                          : "No bounties match these filters"
                      }
                      description={
                        bounties.length === 0
                          ? "Create your first native CKB bounty backed by GitHub issue metadata and deterministic acceptance rules."
                          : "Clear your search or status filters to inspect all bounties."
                      }
                      actionLabel={
                        bounties.length === 0 ? "New Bounty" : "Reset filters"
                      }
                      actionHref={bounties.length === 0 ? "/app/bounties/new" : undefined}
                      onAction={bounties.length === 0 ? undefined : clearFilters}
                    />
                  ) : (
                    <div className="space-y-3">
                      {filtered.map((b) => (
                        <Link
                          key={b.id}
                          href={`/app/bounties/${b.id}`}
                          className="group block rounded-lg border border-[#222936] bg-[#141821] p-4 sm:p-5 transition-colors hover:border-[#6385FF]/40"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#929BAA]">
                                  <span className="font-medium text-[#6385FF]">{b.repo}</span>
                                  <span>·</span>
                                  <span>Issue #{b.issueNumber}</span>
                                </div>
                  <h3 className="mt-1.5 text-base font-semibold text-[#F5F6FA] group-hover:text-[#6385FF] transition-colors">
                    {b.issueTitle}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#929BAA]">
                    <span>
                      Contributor:{" "}
                      <span className="font-mono text-[#F5F6FA]">
                        {b.contributor ? `@${b.contributor.handle}` : "Unclaimed"}
                      </span>
                    </span>
                    <span>
                      Deadline:{" "}
                      <span className="font-mono text-[#F5F6FA]">
                        {formatDate(b.deadline)}
                      </span>
                    </span>
                    {b.pullRequest && (
                      <span>
                        PR:{" "}
                        <span className="font-mono text-[#6385FF]">
                          #{b.pullRequest.number} ({b.pullRequest.state})
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <div className="font-mono text-lg font-semibold tabular-nums text-[#F5F6FA]">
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
          <div className="h-12 w-64 animate-pulse rounded-lg border border-[#222936] bg-[#141821]" />
          <div className="h-32 animate-pulse rounded-lg border border-[#222936] bg-[#141821]" />
        </div>
      }
    >
      <BountiesContent />
    </Suspense>
  );
}
