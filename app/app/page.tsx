"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Activity,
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
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatCkbFromShannons } from "@/lib/ckb";
import {
  daysUntil,
  formatBountyReward,
  formatDate,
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

  const isEmptyWorkspace = hydrated && scopedBounties.length === 0;

  return (
    <div className="space-y-6">
      {/* Streamlined Workspace Header (primary +New bounty CTA lives once in Topbar) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[#F2F7F3] sm:text-3xl">
            Your bounty workspace
          </h2>
          <p className="mt-1 text-sm text-[#A0ADA6]">
            Track funded issues, contributions and verified rewards in{" "}
            <span className="font-mono text-xs text-[#91E7C0]">
              {activeWorkspace.name}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dataMode === "demo" ? (
            bounties.length > 0 ? (
              <button
                type="button"
                onClick={clearDemoData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(160,200,180,0.14)] bg-[#151F1B] px-3 py-2 text-xs font-medium text-[#A0ADA6] hover:border-[#20B985]/35 hover:text-[#F2F7F3] cursor-pointer"
              >
                <span>Preview empty state</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={resetDemoData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#20B985]/35 bg-[#20B985]/15 px-3.5 py-2 text-xs font-semibold text-[#91E7C0] hover:bg-[#20B985]/25 cursor-pointer"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(160,200,180,0.14)] bg-[#151F1B] px-3 py-2 text-xs font-medium text-[#91E7C0] hover:border-[#20B985]/35 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{liveLoading ? "Refreshing..." : "Refresh live data"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Loading skeleton */}
      {!hydrated || (dataMode === "live" && liveLoading && bounties.length === 0 && !liveError) ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-[rgba(160,200,180,0.1)] bg-[#18241F]"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8 h-80 animate-pulse rounded-2xl border border-[rgba(160,200,180,0.1)] bg-[#18241F]" />
            <div className="xl:col-span-4 h-80 animate-pulse rounded-2xl border border-[rgba(160,200,180,0.1)] bg-[#18241F]" />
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
          {/* New-user onboarding empty state banner when workspace has 0 bounties */}
          {isEmptyWorkspace && (
            <div className="rounded-2xl border border-[#20B985]/30 bg-gradient-to-br from-[#151F1B] to-[#18241F] p-6 sm:p-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#20B985]/30 bg-[#20B985]/15 px-3 py-1 font-mono text-[11px] font-medium text-[#91E7C0]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {dataMode === "live"
                      ? "Live SQLite workspace ready"
                      : "New workspace ready"}
                  </span>
                  <h3 className="mt-3 text-xl font-semibold text-[#F2F7F3]">
                    {dataMode === "live"
                      ? "No live bounties persisted in SQLite yet"
                      : "No bounties in this workspace yet"}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#A0ADA6]">
                    {dataMode === "live"
                      ? "Create a real bounty backed by GitHub issue metadata and native CKB accounting, or switch to demo fixtures to explore pre-populated examples."
                      : "Start by attaching acceptance criteria and a fixed hold-invoice target to a GitHub issue, or load the illustrative demo fixtures to explore the verification and receipt flows."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <Link
                    href="/app/bounties/new"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#20B985] px-4 py-2.5 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create your first bounty</span>
                  </Link>
                  {dataMode === "live" ? (
                    <button
                      type="button"
                      onClick={() => setDataMode("demo")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(160,200,180,0.18)] bg-[#101917] px-4 py-2.5 text-xs font-medium text-[#F2F7F3] hover:border-[#20B985]/40 cursor-pointer"
                    >
                      <span>View demo fixtures</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={resetDemoData}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(160,200,180,0.18)] bg-[#101917] px-4 py-2.5 text-xs font-medium text-[#F2F7F3] hover:border-[#20B985]/40 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-[#91E7C0]" />
                      <span>Load sample fixtures</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4 Stat cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              dataMode === "live"
                ? {
                    label: "Total funded (CKB)",
                    value: formatCkbFromShannons(stats.fundedShannons),
                    note: "Real SQLite native CKB volume",
                    icon: CircleDollarSign,
                  }
                : {
                    label: "Total funded (demo)",
                    value: formatUsd(stats.fundedCents),
                    note: "Illustrative hold-invoice volume",
                    icon: CircleDollarSign,
                  },
              {
                label: "Active bounties",
                value: String(stats.activeCount),
                note: "Open, claimed, or verifying",
                icon: FolderGit2,
              },
              {
                label: "Contributions in progress",
                value: String(stats.inProgressCount),
                note: "Claimed issues & active PRs",
                icon: GitPullRequest,
              },
              dataMode === "live"
                ? {
                    label: "Rewards settled (CKB)",
                    value: formatCkbFromShannons(stats.settledShannons),
                    note: "Confirmed settled hold invoices",
                    icon: CheckCircle2,
                  }
                : {
                    label: "Rewards settled (demo)",
                    value: formatUsd(stats.settledCents),
                    note: "Sample settled fixture total",
                    icon: CheckCircle2,
                  },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#A0ADA6]">
                      {card.label}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#20B985]/15 text-[#91E7C0]">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-2xl font-semibold text-[#F2F7F3]">
                    {card.value}
                  </div>
                  <div className="mt-1 text-xs text-[#A0ADA6]">{card.note}</div>
                </div>
              );
            })}
          </div>

          {/* Chart + Informative Fiber status */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8 rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#F2F7F3]">
                    Bounty activity
                  </h3>
                  <p className="text-xs text-[#A0ADA6]">
                    Weekly lifecycle counts — click legend items to toggle series
                  </p>
                </div>
                {dataMode === "live" ? (
                  <span className="inline-flex items-center rounded-full border border-[#20B985]/35 bg-[#20B985]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#91E7C0]">
                    LIVE SERIES
                  </span>
                ) : (
                  <DemoBadge label="SAMPLE SERIES" theme="dark" />
                )}
              </div>
              <ActivityChart data={activitySeries} empty={isEmptyWorkspace} />
            </div>

            {/* Fiber network status */}
            <div className="xl:col-span-4 flex flex-col justify-between rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#F2F7F3]">
                    Fiber network status
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${
                      integrations?.fiber.state === "connected"
                        ? "border-[#20B985]/35 bg-[#20B985]/15 text-[#91E7C0]"
                        : "border-amber-300/25 bg-amber-300/10 text-amber-200"
                    }`}
                  >
                    {integrations?.fiber.state === "connected" ? (
                      <Wifi className="h-3 w-3" />
                    ) : (
                      <WifiOff className="h-3 w-3" />
                    )}
                    {integrations?.fiber.state === "connected"
                      ? "Connected (Testnet)"
                      : integrations?.fiber.state === "not_configured"
                        ? "Not configured"
                        : "Disconnected"}
                  </span>
                </div>

                <dl className="mt-4 space-y-2.5 rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#A0ADA6]">Node RPC</dt>
                    <dd
                      className={`font-mono ${
                        integrations?.fiber.state === "connected"
                          ? "text-[#91E7C0]"
                          : "text-amber-200"
                      }`}
                    >
                      {integrations?.fiber.state === "connected"
                        ? integrations.fiber.nodeId
                          ? `${integrations.fiber.nodeId.slice(0, 14)}…`
                          : "Connected"
                        : "Not connected (offline)"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#A0ADA6]">Environment</dt>
                    <dd className="font-mono text-[#F2F7F3]">
                      {dataMode === "live"
                        ? "Testnet (Fibt) · Mainnet disallowed"
                        : "Demo · Mainnet unsupported"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#A0ADA6]">Invoice model</dt>
                    <dd className="font-mono text-[#F2F7F3]">
                      Fixed hold · Full settle
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#A0ADA6]">Preimage custody</dt>
                    <dd className="font-mono text-[#91E7C0]">
                      Backend-only (hidden)
                    </dd>
                  </div>
                </dl>

                {/* Breakdown */}
                <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-[11px]">
                  <div className="rounded-lg border border-[rgba(160,200,180,0.1)] bg-[#151F1B] py-2">
                    <div className="text-sm font-semibold text-[#91E7C0]">
                      {invoiceSummary.held}
                    </div>
                    <div className="text-[10px] text-[#A0ADA6]">
                      {dataMode === "live" ? "Held" : "Held (demo)"}
                    </div>
                  </div>
                  <div className="rounded-lg border border-[rgba(160,200,180,0.1)] bg-[#151F1B] py-2">
                    <div className="text-sm font-semibold text-[#F2F7F3]">
                      {invoiceSummary.awaiting}
                    </div>
                    <div className="text-[10px] text-[#A0ADA6]">Awaiting</div>
                  </div>
                  <div className="rounded-lg border border-[rgba(160,200,180,0.1)] bg-[#151F1B] py-2">
                    <div className="text-sm font-semibold text-[#20B985]">
                      {invoiceSummary.settled}
                    </div>
                    <div className="text-[10px] text-[#A0ADA6]">Settled</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="text-xs font-semibold text-[#F2F7F3]">
                    {dataMode === "live"
                      ? "Recent live Fiber invoices"
                      : "Recent invoice fixtures"}
                  </div>
                  {invoiceSummary.recent.length === 0 ? (
                    <p className="mt-2 rounded-xl border border-dashed border-[rgba(160,200,180,0.14)] bg-[#151F1B]/60 p-3 text-xs text-[#A0ADA6]">
                      {dataMode === "live"
                        ? "No Fiber hold invoices generated for live bounties yet."
                        : "No invoice fixtures in this workspace."}
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {invoiceSummary.recent.map((b) => (
                        <Link
                          key={b.id}
                          href={`/app/bounties/${b.id}`}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] px-3 py-2 text-xs hover:border-[#20B985]/35"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-[#F2F7F3]">
                              {b.invoice?.id}
                            </div>
                            <div className="font-mono text-[10px] text-[#A0ADA6]">
                              {b.invoice ? invoiceStateLabel[b.invoice.state] : ""}
                            </div>
                          </div>
                          <span className="font-mono font-semibold text-[#91E7C0] shrink-0">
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
                className="mt-4 inline-flex items-center justify-between rounded-xl border border-[rgba(160,200,180,0.14)] bg-[#151F1B] px-3.5 py-2.5 text-xs font-medium text-[#91E7C0] hover:border-[#20B985]/40"
              >
                <span>Inspect integration settings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Active bounties + Recent activity */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Active bounties */}
            <div className="xl:col-span-8 rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#F2F7F3]">
                  Active bounties
                </h3>
                <Link
                  href="/app/bounties"
                  className="text-xs font-medium text-[#91E7C0] hover:underline"
                >
                  View all →
                </Link>
              </div>

              {activeList.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[rgba(160,200,180,0.16)] bg-[#151F1B]/60 px-4 py-10 text-center">
                  <FolderGit2 className="h-7 w-7 text-[#91E7C0]" />
                  <p className="mt-3 text-sm font-semibold text-[#F2F7F3]">
                    No active bounties
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-[#A0ADA6]">
                    Create a bounty for an issue or restore sample data to inspect
                    all lifecycle states.
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="space-y-3 sm:hidden">
                    {activeList.map((b) => (
                      <Link
                        key={b.id}
                        href={`/app/bounties/${b.id}`}
                        className="block rounded-xl border border-[rgba(160,200,180,0.12)] bg-[#151F1B] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#91E7C0]">
                            {b.repo} #{b.issueNumber}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#91E7C0]">
                            {formatBountyReward(b)}
                          </span>
                        </div>
                        <div className="mt-1.5 text-sm font-medium text-[#F2F7F3]">
                          {b.issueTitle}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <StatusBadge status={b.status} theme="dark" />
                          <span className="font-mono text-[11px] text-[#A0ADA6]">
                            {b.timeline.reached.length}/7 steps
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>

                  {/* Tablet/Desktop table */}
                  <div className="hidden sm:block overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-[rgba(160,200,180,0.12)] font-mono text-[11px] uppercase tracking-wider text-[#A0ADA6]">
                          <th className="pb-3 pr-4">Issue</th>
                          <th className="pb-3 pr-4">Repository</th>
                          <th className="pb-3 pr-4">Reward</th>
                          <th className="pb-3 pr-4">Contributor</th>
                          <th className="pb-3 pr-4">Status</th>
                          <th className="pb-3 pr-4">Deadline</th>
                          <th className="pb-3">Progress</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[rgba(160,200,180,0.08)]">
                        {activeList.map((b) => {
                          const pct = Math.min(
                            100,
                            Math.round((b.timeline.reached.length / 7) * 100)
                          );
                          const d = daysUntil(b.deadline);
                          return (
                            <tr key={b.id} className="group hover:bg-[#151F1B]/70">
                              <td className="py-3 pr-4">
                                <Link
                                  href={`/app/bounties/${b.id}`}
                                  className="font-medium text-[#F2F7F3] group-hover:text-[#91E7C0]"
                                >
                                  #{b.issueNumber} {b.issueTitle}
                                </Link>
                              </td>
                              <td className="py-3 pr-4 font-mono text-[#A0ADA6]">
                                {b.repo}
                              </td>
                              <td className="py-3 pr-4 font-mono font-semibold text-[#91E7C0]">
                                {formatBountyReward(b)}
                              </td>
                              <td className="py-3 pr-4 font-mono text-[#A0ADA6]">
                                {b.contributor
                                  ? `@${b.contributor.handle}`
                                  : "Unclaimed"}
                              </td>
                              <td className="py-3 pr-4">
                                <StatusBadge status={b.status} theme="dark" />
                              </td>
                              <td className="py-3 pr-4 font-mono text-[#A0ADA6]">
                                {formatDate(b.deadline)}{" "}
                                <span className="text-[10px]">
                                  ({d >= 0 ? `${d}d` : "past"})
                                </span>
                              </td>
                              <td className="py-3">
                                <div className="flex items-center gap-2">
                                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#101917]">
                                    <div
                                      className="h-full rounded-full bg-[#20B985]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="font-mono text-[10px] text-[#A0ADA6]">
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
            <div className="xl:col-span-4 rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#F2F7F3]">
                  Recent activity
                </h3>
                <Link
                  href="/app/history"
                  className="text-xs font-medium text-[#91E7C0] hover:underline"
                >
                  History →
                </Link>
              </div>

              {activity.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[rgba(160,200,180,0.16)] bg-[#151F1B]/60 px-4 py-10 text-center">
                  <Activity className="h-7 w-7 text-[#91E7C0]" />
                  <p className="mt-3 text-xs font-semibold text-[#F2F7F3]">
                    No events recorded yet
                  </p>
                  <p className="mt-1 text-[11px] text-[#A0ADA6]">
                    Bounty, GitHub, verification, and invoice events appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {activity.slice(0, 6).map((ev) => (
                    <div
                      key={ev.id}
                      className="relative flex gap-3 rounded-xl border border-[rgba(160,200,180,0.1)] bg-[#151F1B] p-3"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#20B985]/15 text-[#91E7C0]">
                        {ev.category === "verification" ? (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        ) : (
                          <Activity className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-[#F2F7F3]">
                          {ev.title}
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#A0ADA6]">
                          {ev.detail}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#91E7C0]">
                          <span>{ev.statusLabel}</span>
                          {ev.bountyId && (
                            <Link
                              href={`/app/bounties/${ev.bountyId}`}
                              className="hover:underline"
                            >
                              Inspect →
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
