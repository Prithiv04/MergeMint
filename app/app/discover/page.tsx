"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Compass, ShieldCheck } from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatBountyReward, formatDate } from "@/lib/format";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

export default function DiscoverPage() {
  const {
    hydrated,
    dataMode,
    liveLoading,
    liveError,
    refreshLiveData,
    bounties,
    claimDemoBounty,
    resetDemoData,
  } = useDemoStore();
  const openOpportunities = bounties.filter(
    (b) => b.status === "funded" || b.status === "awaiting_funding"
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {dataMode === "live" ? (
                <span className="inline-flex items-center rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#93C5FD]">
                  LIVE OPPORTUNITIES
                </span>
                ) : (
                <DemoBadge label="SAMPLE OPPORTUNITIES" theme="dark" />
            )}
                  <span className="font-mono text-xs text-[#9CA3AF]">
                    {dataMode === "live"
                      ? "Open bounties persisted in SQLite"
                      : "Illustrative demo feed — not a live public marketplace"}
                  </span>
                </div>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F3F4F6]">
                    Discover funded issues
                  </h2>
                    <p className="mt-1 text-sm text-[#9CA3AF]">
                      {dataMode === "live"
                        ? "Browse real open or funded bounties awaiting claims and Fiber hold-invoice confirmations."
                        : "Inspect sample issues with attached acceptance criteria and claim a funded demo bounty locally."}
                    </p>
                  </div>
                  <Link
                    href="/app/bounties/new"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#191F2B] px-4 py-2 text-xs font-semibold text-[#93C5FD] hover:border-[#3B82F6]/40 transition-colors"
                  >
                    <span>{dataMode === "live" ? "Create bounty" : "Create sample bounty"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {!hydrated || (dataMode === "live" && liveLoading && bounties.length === 0 && !liveError) ? (
                  <AppLoadingSkeleton rows={3} />
                ) : dataMode === "live" && liveError ? (
                  <AppErrorState
                    title="Unable to load live open issues"
                    description={liveError}
                    onRetry={() => void refreshLiveData()}
                  />
                ) : openOpportunities.length === 0 ? (
                  <AppEmptyState
                    icon={Compass}
                    title={
                      dataMode === "live"
                        ? "No open live bounties yet"
                        : "No unclaimed sample bounties right now"
                    }
                    description={
                      dataMode === "live"
                        ? "Create a new bounty to publish it here once saved to SQLite."
                        : "Restore demo fixtures to browse open opportunities or inspect claimed bounties in Contributions."
                    }
                    actionLabel={dataMode === "live" ? "Create bounty" : "Go to Contributions"}
                    actionHref={dataMode === "live" ? "/app/bounties/new" : "/app/contributions"}
                    secondaryLabel={dataMode === "demo" ? "Restore sample data" : undefined}
                    onSecondary={dataMode === "demo" ? resetDemoData : undefined}
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {openOpportunities.map((b) => (
                      <div
                        key={b.id}
                        className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#141922] p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-xs text-[#93C5FD]">
                                {b.repo} · #{b.issueNumber}
                              </span>
                              <StatusBadge status={b.status} theme="dark" />
                          </div>

                            <h3 className="mt-3 text-lg font-semibold text-[#F3F4F6]">
                              {b.issueTitle}
                            </h3>
                              <p className="mt-2 text-xs leading-relaxed text-[#9CA3AF]">
                                {b.issueBody}
                              </p>

                              <div className="mt-4 flex flex-wrap gap-2">
                                {b.acceptance.requiredChecks.map((check) => (
                                  <span
                                    key={check}
                                    className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] bg-[#0F131A] px-2 py-1 font-mono text-[11px] text-[#9CA3AF]"
                                  >
                                    <ShieldCheck className="h-3 w-3 text-[#60A5FA]" />
                                    {check}
                                  </span>
                                ))}
                              </div>
                            </div>

                              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                                <div>
                                    <div className="font-mono text-lg font-semibold tabular-nums text-[#F3F4F6]">
                                      {formatBountyReward(b)}
                                    </div>
                                      <div className="font-mono text-[11px] text-[#9CA3AF]">
                                        Deadline {formatDate(b.deadline)}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <Link
                                        href={`/app/bounties/${b.id}`}
                                        className="rounded-lg border border-white/[0.1] bg-[#191F2B] px-3.5 py-2 text-xs font-medium text-[#F3F4F6] hover:border-white/[0.18] transition-colors"
                                      >
                                        Inspect details
                                      </Link>
                                      {b.status === "funded" && (
                                        <button
                                          type="button"
                                          onClick={() => claimDemoBounty(b.id)}
                                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] cursor-pointer transition-colors"
                                        >
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          <span>Claim in demo</span>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
          ))}
                              </div>
      )}
                            </div>
                            );
}
