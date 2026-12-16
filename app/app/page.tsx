"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  FolderGit2,
  GitPullRequest,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatCkbFromShannons } from "@/lib/ckb";
import {
  daysUntil,
  formatBountyReward,
  formatDate,
  formatDateTime,
  formatUsd,
} from "@/lib/format";
import { invoiceStateLabel } from "@/lib/status";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ActivityChart } from "@/components/app/ActivityChart";
import { AppErrorState } from "@/components/app/StatePanels";

export default function DashboardOverviewPage() {
  const {
    hydrated,
    dataMode,
    setDataMode,
    liveLoading,
    liveError,
    integrations,
    bounties,
    activity,
    activitySeries,
    activeWorkspace,
    refreshLiveData,
    clearDemoData,
    resetDemoData,
  } = useDemoStore();

  const scopedBounties = useMemo(() => {
    if (!activeWorkspace.repo) return bounties;
    return bounties.filter((b) => b.repo === activeWorkspace.repo);
  }, [bounties, activeWorkspace.repo]);

  const stats = useMemo(() => {
    const activeStatuses = new Set([
      "funded",
      "claimed",
      "pr_submitted",
      "verifying",
      "ready_for_settlement",
    ]);
    const inProgressStatuses = new Set(["claimed", "pr_submitted", "verifying"]);

    const fundedCents = scopedBounties
      .filter((b) => activeStatuses.has(b.status) || b.status === "settled")
      .reduce((acc, b) => acc + b.rewardCents, 0);

    const activeCount = scopedBounties.filter((b) =>
      activeStatuses.has(b.status)
    ).length;

    const inProgressCount = scopedBounties.filter((b) =>
      inProgressStatuses.has(b.status)
    ).length;

    const settledCents = scopedBounties
      .filter((b) => b.status === "settled")
      .reduce((acc, b) => acc + b.rewardCents, 0);

    let fundedShannons = BigInt(0);
    let settledShannons = BigInt(0);
    for (const b of scopedBounties) {
      const sh = BigInt(b.amountShannons || "0");
      if (activeStatuses.has(b.status) || b.status === "settled") {
        fundedShannons += sh;
      }
      if (b.status === "settled") {
        settledShannons += sh;
      }
    }

    return {
      fundedCents,
      fundedShannons: fundedShannons.toString(),
      activeCount,
      inProgressCount,
      settledCents,
      settledShannons: settledShannons.toString(),
    };
  }, [scopedBounties]);

  const invoiceSummary = useMemo(() => {
    const withInv = scopedBounties.filter((b) => b.invoice);
    return {
      held: withInv.filter((b) => b.invoice?.state === "illustrative_held")
        .length,
      settled: withInv.filter(
        (b) => b.invoice?.state === "illustrative_settled"
      ).length,
      awaiting: withInv.filter((b) => b.invoice?.state === "awaiting_funding")
        .length,
      recent: withInv.slice(0, 3),
    };
  }, [scopedBounties]);

  const activeList = useMemo(
    () =>
      scopedBounties
        .filter((b) => b.status !== "cancelled" && b.status !== "expired")
        .slice(0, 6),
    [scopedBounties]
  );

  const fiberStatus = useMemo(() => {
    const fiber = integrations?.fiber;
    if (fiber?.state === "connected") {
      return {
        label: "Connected (Testnet)",
        badgeClass: "border-[#10B981]/30 bg-[#10B981]/12 text-[#34D399]",
        rpcClass: "text-[#34D399]",
        rpcLabel: fiber.nodeId ? `${fiber.nodeId.slice(0, 14)}…` : "Connected",
        icon: Wifi,
      };
    }
    if (fiber?.state === "disconnected") {
      const isError =
        fiber.detail?.toLowerCase().includes("unreachable") ||
        fiber.detail?.toLowerCase().includes("rejected") ||
        fiber.detail?.toLowerCase().includes("error");
      if (isError) {
        return {
          label: "Error",
          badgeClass: "border-rose-500/25 bg-rose-500/10 text-rose-300",
          rpcClass: "text-rose-300",
          rpcLabel: "RPC unreachable / error",
          icon: AlertTriangle,
        };
      }
      return {
        label: "Offline",
        badgeClass: "border-amber-400/25 bg-amber-400/10 text-amber-200",
        rpcClass: "text-amber-200",
        rpcLabel: "Disconnected",
        icon: WifiOff,
      };
    }
    return {
      label: "Not configured",
      badgeClass: "border-white/[0.1] bg-white/[0.04] text-[#9CA3AF]",
      rpcClass: "text-[#9CA3AF]",
      rpcLabel: "FIBER_RPC_URL unset",
      icon: WifiOff,
    };
  }, [integrations?.fiber]);

  const isEmptyWorkspace = hydrated && scopedBounties.length === 0;
  const FiberIcon = fiberStatus.icon;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Workspace Header */}
      <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F3F4F6] sm:text-2xl">
            Bounty Workspace
          </h2>
          <p className="mt-1 text-xs text-[#8B949E] sm:text-sm">
            Track funded issues, verification checks, and Fiber hold-invoice
            settlement in{" "}
            <span className="rounded bg-[#191F2B] px-1.5 py-0.5 font-mono text-[11px] text-[#93C5FD]">
              {activeWorkspace.name}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dataMode === "demo" ? (
            bounties.length > 0 ? (
              <button
                type="button"
                onClick={clearDemoData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141922] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition-colors hover:border-white/[0.2] hover:text-[#F3F4F6] cursor-pointer"
              >
                <span>Preview empty state</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-3 py-1.5 text-xs font-medium text-[#93C5FD] transition-colors hover:bg-[#3B82F6]/20 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore sample data</span>
              </button>
            )
          ) : (
            <button
              type="button"
              disabled={liveLoading}
              onClick={() => void refreshLiveData()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#141922] px-3 py-1.5 text-xs font-medium text-[#93C5FD] transition-colors hover:border-[#3B82F6]/40 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{liveLoading ? "Refreshing..." : "Refresh live data"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {!hydrated ||
      (dataMode === "live" && liveLoading && bounties.length === 0 && !liveError) ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-xl border border-white/[0.07] bg-[#141922]"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8 h-80 animate-pulse rounded-xl border border-white/[0.07] bg-[#141922]" />
            <div className="xl:col-span-4 h-80 animate-pulse rounded-xl border border-white/[0.07] bg-[#141922]" />
          </div>
        </div>
      ) : dataMode === "live" && liveError ? (
        <AppErrorState
          title="Unable to load live SQLite workspace"
          description={liveError}
          onRetry={() => void refreshLiveData()}
        />
      ) : (
        <>
          {/* New-user onboarding empty state banner */}
          {isEmptyWorkspace && (
            <div className="rounded-xl border border-white/[0.1] bg-[#141922] p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#3B82F6]/25 bg-[#3B82F6]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#93C5FD]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {dataMode === "live"
                      ? "Live SQLite workspace ready"
                      : "New workspace ready"}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-[#F3F4F6]">
                    {dataMode === "live"
                      ? "No live bounties persisted in SQLite yet"
                      : "No bounties in this workspace yet"}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#8B949E] sm:text-sm">
                    {dataMode === "live"
                      ? "Create a real bounty backed by GitHub issue metadata and native CKB accounting, or switch to demo fixtures to inspect sample flows."
                      : "Attach acceptance criteria and a fixed hold-invoice target to a GitHub issue, or load illustrative demo fixtures to explore the verification and receipt flows."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    href="/app/bounties/new"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3B82F6]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create your first bounty</span>
                  </Link>
                  {dataMode === "live" ? (
                    <button
                      type="button"
                      onClick={() => setDataMode("demo")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#191F2B] px-4 py-2 text-xs font-medium text-[#E5E7EB] hover:border-white/[0.2] cursor-pointer"
                    >
                      <span>View demo fixtures</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetDemoData}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#191F2B] px-4 py-2 text-xs font-medium text-[#E5E7EB] hover:border-white/[0.2] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#60A5FA]" />
                      <span>Load sample fixtures</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4 Metric Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              dataMode === "live"
                ? {
                    label: "Total funded (CKB)",
                    value: formatCkbFromShannons(stats.fundedShannons),
                    note: "Active & settled SQLite CKB",
                    icon: CircleDollarSign,
                    accent: "blue" as const,
                  }
                : {
                    label: "Total funded (demo)",
                    value: formatUsd(stats.fundedCents),
                    note: "Illustrative hold-invoice volume",
                    icon: CircleDollarSign,
                    accent: "blue" as const,
                  },
              {
                label: "Active bounties",
                value: String(stats.activeCount),
                note: "Funded, claimed, or verifying",
                icon: FolderGit2,
                accent: "neutral" as const,
              },
              {
                label: "Contributions in progress",
                value: String(stats.inProgressCount),
                note: "Claimed issues & open PRs",
                icon: GitPullRequest,
                accent: "blue" as const,
              },
              dataMode === "live"
                ? {
                    label: "Rewards settled (CKB)",
                    value: formatCkbFromShannons(stats.settledShannons),
                    note: "Confirmed Fiber hold settlements",
                    icon: CheckCircle2,
                    accent: "emerald" as const,
                  }
                : {
                    label: "Rewards settled (demo)",
                    value: formatUsd(stats.settledCents),
                    note: "Sample settled fixture total",
                    icon: CheckCircle2,
                    accent: "emerald" as const,
                  },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-xl border border-white/[0.08] bg-[#141922] p-5 transition-colors hover:border-white/[0.14]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#8B949E]">
                      {card.label}
                    </span>
                    <span
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.07] bg-[#191F2B]",
                        card.accent === "emerald"
                          ? "text-[#10B981]"
                          : card.accent === "blue"
                            ? "text-[#60A5FA]"
                            : "text-[#9CA3AF]"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-2xl font-semibold tracking-tight tabular-nums text-[#F3F4F6]">
                    {card.value}
                  </div>
                  <div className="mt-1.5 text-[11px] text-[#8B949E]">
                    {card.note}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chart + Fiber status */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8 rounded-xl border border-white/[0.08] bg-[#141922] p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#F3F4F6]">
                    Bounty activity
                  </h3>
                  <p className="mt-0.5 text-xs text-[#8B949E]">
                    Weekly lifecycle counts — toggle series in the legend
                  </p>
                </div>
                {dataMode === "live" ? (
                  <span className="inline-flex items-center rounded-md border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#34D399]">
                    LIVE SERIES
                  </span>
                ) : (
                  <DemoBadge label="SAMPLE SERIES" theme="dark" />
                )}
              </div>
              <ActivityChart
                data={activitySeries}
                empty={isEmptyWorkspace}
                mode={dataMode}
              />
            </div>

            {/* Fiber network status */}
            <div className="xl:col-span-4 flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#141922] p-5 sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#F3F4F6]">
                    Fiber network status
                  </h3>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px]",
                      fiberStatus.badgeClass
                    )}
                  >
                    <FiberIcon className="h-3 w-3" />
                    {fiberStatus.label}
                  </span>
                </div>

                {integrations?.fiber.detail && (
                  <p className="mt-2.5 text-[11px] leading-relaxed text-[#8B949E]">
                    {integrations.fiber.detail}
                  </p>
                )}

                <dl className="mt-3.5 space-y-2 rounded-lg border border-white/[0.07] bg-[#0F131A] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#8B949E]">Node RPC</dt>
                    <dd className={cn("font-mono", fiberStatus.rpcClass)}>
                      {fiberStatus.rpcLabel}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#8B949E]">Environment</dt>
                    <dd className="font-mono text-[#E5E7EB]">
                      {dataMode === "live"
                        ? "Testnet (Fibt) · No mainnet"
                        : "Demo · No mainnet"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#8B949E]">Hold model</dt>
                    <dd className="font-mono text-[#E5E7EB]">
                      Fixed hold · Separate payout
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#8B949E]">Preimage custody</dt>
                    <dd className="font-mono text-[#34D399]">
                      Encrypted · Server-only
                    </dd>
                  </div>
                </dl>

                {/* Breakdown */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                  <div className="rounded-lg border border-white/[0.07] bg-[#0F131A] py-2">
                    <div className="text-sm font-semibold tabular-nums text-[#93C5FD]">
                      {invoiceSummary.held}
                    </div>
                    <div className="text-[10px] text-[#8B949E]">
                      {dataMode === "live" ? "Held" : "Held (demo)"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-[#0F131A] py-2">
                    <div className="text-sm font-semibold tabular-nums text-[#F3F4F6]">
                      {invoiceSummary.awaiting}
                    </div>
                    <div className="text-[10px] text-[#8B949E]">Awaiting</div>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-[#0F131A] py-2">
                    <div className="text-sm font-semibold tabular-nums text-[#34D399]">
                      {invoiceSummary.settled}
                    </div>
                    <div className="text-[10px] text-[#8B949E]">Settled</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-xs font-medium text-[#E5E7EB]">
                    {dataMode === "live"
                      ? "Recent live Fiber invoices"
                      : "Recent invoice fixtures"}
                  </div>
                  {invoiceSummary.recent.length === 0 ? (
                    <p className="mt-2 rounded-lg border border-dashed border-white/[0.09] bg-[#0F131A] p-3 text-xs text-[#8B949E]">
                      {dataMode === "live"
                        ? "No Fiber hold invoices generated for live bounties yet."
                        : "No invoice fixtures in this workspace."}
                    </p>
                  ) : (
                    <div className="mt-2 space-y-1.5">
                      {invoiceSummary.recent.map((b) => (
                        <Link
                          key={b.id}
                          href={`/app/bounties/${b.id}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-[#0F131A] px-3 py-2 text-xs transition-colors hover:border-[#3B82F6]/35"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[#F3F4F6]">
                              {b.invoice?.id}
                            </div>
                            <div className="font-mono text-[10px] text-[#8B949E]">
                              {b.invoice ? invoiceStateLabel[b.invoice.state] : ""}
                            </div>
                          </div>
                          <span className="font-mono font-semibold tabular-nums text-[#93C5FD] shrink-0">
                            {formatBountyReward(b)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <Link
                href="/app/settings"
                className="mt-4 inline-flex items-center justify-between rounded-lg border border-white/[0.09] bg-[#191F2B] px-3.5 py-2 text-xs font-medium text-[#93C5FD] transition-colors hover:border-[#3B82F6]/40"
              >
                <span>Integration settings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Active bounties + Recent activity */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Active bounties */}
            <div className="xl:col-span-8 rounded-xl border border-white/[0.08] bg-[#141922] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F3F4F6]">
                  Active bounties
                </h3>
                <Link
                  href="/app/bounties"
                  className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] hover:underline"
                >
                  View all →
                </Link>
              </div>

              {activeList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0F131A] px-4 py-10 text-center">
                  <FolderGit2 className="h-6 w-6 text-[#60A5FA]" />
                  <p className="mt-3 text-xs font-semibold text-[#F3F4F6]">
                    No active bounties
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[#8B949E]">
                    {dataMode === "live"
                      ? "Create a live bounty or switch to demo fixtures to inspect all lifecycle states."
                      : "Create a bounty for an issue or restore sample data to inspect all lifecycle states."}
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="space-y-2.5 sm:hidden">
                    {activeList.map((b) => (
                      <Link
                        key={b.id}
                        href={`/app/bounties/${b.id}`}
                        className="block rounded-lg border border-white/[0.07] bg-[#0F131A] p-3.5 transition-colors hover:border-[#3B82F6]/35"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#93C5FD]">
                            {b.repo} #{b.issueNumber}
                          </span>
                          <span className="font-mono text-xs font-semibold tabular-nums text-[#F3F4F6]">
                            {formatBountyReward(b)}
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-medium text-[#F3F4F6]">
                          {b.issueTitle}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <StatusBadge status={b.status} theme="dark" />
                          <span className="font-mono text-[11px] tabular-nums text-[#8B949E]">
                            {b.timeline.reached.length}/7 steps
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Tablet/Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full min-w-[660px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/[0.08] font-mono text-[10px] uppercase tracking-wider text-[#8B949E]">
                          <th className="pb-3 pr-4 font-medium">Issue</th>
                          <th className="pb-3 pr-4 font-medium">Repository</th>
                          <th className="pb-3 pr-4 font-medium">Reward</th>
                          <th className="pb-3 pr-4 font-medium">Contributor</th>
                          <th className="pb-3 pr-4 font-medium">Status</th>
                          <th className="pb-3 pr-4 font-medium">Deadline</th>
                          <th className="pb-3 font-medium">Progress</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        {activeList.map((b) => {
                          const pct = Math.min(
                            100,
                            Math.round((b.timeline.reached.length / 7) * 100)
                          );
                          const d = daysUntil(b.deadline);
                          const complete = b.status === "settled";
                          return (
                            <tr
                              key={b.id}
                              className="group transition-colors hover:bg-white/[0.025]"
                            >
                              <td className="py-3 pr-4 max-w-[230px]">
                                <Link
                                  href={`/app/bounties/${b.id}`}
                                  className="block truncate font-medium text-[#F3F4F6] group-hover:text-[#93C5FD]"
                                >
                                  <span className="font-mono text-[#8B949E] mr-1.5">
                                    #{b.issueNumber}
                                  </span>
                                  {b.issueTitle}
                                </Link>
                              </td>
                              <td className="py-3 pr-4 font-mono text-[11px] text-[#9CA3AF]">
                                {b.repo}
                              </td>
                              <td className="py-3 pr-4 font-mono font-semibold tabular-nums text-[#F3F4F6]">
                                {formatBountyReward(b)}
                              </td>
                              <td className="py-3 pr-4 font-mono text-[11px] text-[#9CA3AF]">
                                {b.contributor
                                  ? `@${b.contributor.handle}`
                                  : "Unclaimed"}
                              </td>
                              <td className="py-3 pr-4">
                                <StatusBadge status={b.status} theme="dark" />
                              </td>
                              <td className="py-3 pr-4 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                                {formatDate(b.deadline)}{" "}
                                <span className="text-[10px] text-[#8B949E]">
                                  ({d >= 0 ? `${d}d` : "past"})
                                </span>
                              </td>
                              <td className="py-3">
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/[0.07]">
                                    <div
                                      className={cn(
                                        "h-full rounded-full",
                                        complete ? "bg-[#10B981]" : "bg-[#3B82F6]"
                                      )}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="font-mono text-[10px] tabular-nums text-[#8B949E]">
                                    {b.timeline.reached.length}/7
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* Recent activity timeline */}
            <div className="xl:col-span-4 rounded-xl border border-white/[0.08] bg-[#141922] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F3F4F6]">
                  Recent activity
                </h3>
                <Link
                  href="/app/history"
                  className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] hover:underline"
                >
                  History →
                </Link>
              </div>

              {activity.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0F131A] px-4 py-10 text-center">
                  <Activity className="h-6 w-6 text-[#60A5FA]" />
                  <p className="mt-3 text-xs font-semibold text-[#F3F4F6]">
                    No events recorded yet
                  </p>
                  <p className="mt-1 text-[11px] text-[#8B949E]">
                    Bounty, GitHub, verification, and invoice events appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activity.slice(0, 6).map((ev) => {
                    const isPositive =
                      ev.category === "payment" || ev.category === "verification";
                    return (
                      <div
                        key={ev.id}
                        className="flex gap-3 rounded-lg border border-white/[0.07] bg-[#0F131A] p-3"
                      >
                        <span
                          className={cn(
                            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-[#141922]",
                            isPositive ? "text-[#10B981]" : "text-[#60A5FA]"
                          )}
                        >
                          {ev.category === "verification" ? (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          ) : ev.category === "payment" ? (
                            <CircleDollarSign className="h-3.5 w-3.5" />
                          ) : ev.category === "github" ? (
                            <GitPullRequest className="h-3.5 w-3.5" />
                          ) : (
                            <Activity className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="truncate text-xs font-medium text-[#F3F4F6]">
                              {ev.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[#8B949E]">
                              {formatDate(ev.at)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-[#8B949E]">
                            {ev.detail}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between font-mono text-[10px]">
                            <span
                              className={cn(
                                isPositive ? "text-[#34D399]" : "text-[#9CA3AF]"
                              )}
                              title={formatDateTime(ev.at)}
                            >
                              {ev.statusLabel}
                            </span>
                            {ev.bountyId && (
                              <Link
                                href={`/app/bounties/${ev.bountyId}`}
                                className="text-[#60A5FA] hover:text-[#93C5FD] hover:underline"
                              >
                                Inspect →
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
