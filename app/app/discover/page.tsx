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
                <span className="inline-flex items-center rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#20C997]">
                  LIVE OPPORTUNITIES
                </span>
                ) : (
                <DemoBadge label="SAMPLE OPPORTUNITIES" theme="dark" />
            )}
                  <span className="font-mono text-xs text-[#929BAA]">
                    {dataMode === "live"
                      ? "Open bounties persisted in SQLite"
                      : "Illustrative demo feed — not a live public marketplace"}
                  </span>
                </div>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F6FA]">
                    Discover funded issues
                  </h2>
                    <p className="mt-1 text-sm text-[#929BAA]">
                      {dataMode === "live"
                        ? "Browse real open or funded bounties awaiting claims and Fiber hold-invoice confirmations."
                        : "Inspect sample issues with attached acceptance criteria and claim a funded demo bounty locally."}
                    </p>
                  </div>
                  <Link
                    href="/app/bounties/new"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#222936] bg-[#141821] px-4 py-2 text-xs font-semibold text-[#F5F6FA] hover:border-[#323C4F] hover:bg-[#181D27] transition-colors"
                  >
                    <span>{dataMode === "live" ? "Create bounty" : "Create sample bounty"}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#6385FF]" />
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
                        className="flex flex-col justify-between rounded-lg border border-[#222936] bg-[#141821] p-5"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-xs font-medium text-[#6385FF]">
                                {b.repo} · #{b.issueNumber}
                              </span>
                              <StatusBadge status={b.status} theme="dark" />
                          </div>

                            <h3 className="mt-3 text-lg font-semibold text-[#F5F6FA]">
                              {b.issueTitle}
                            </h3>
                              <p className="mt-2 text-xs leading-relaxed text-[#929BAA]">
                                {b.issueBody}
                              </p>

                              <div className="mt-4 flex flex-wrap gap-2">
                                {b.acceptance.requiredChecks.map((check) => (
                                  <span
                                    key={check}
                                    className="inline-flex items-center gap-1 rounded-md border border-[#222936] bg-[#10141C] px-2 py-1 font-mono text-[11px] text-[#929BAA]"
                                  >
                                    <ShieldCheck className="h-3 w-3 text-[#6385FF]" />
                                    {check}
                                  </span>
                                ))}
                              </div>
                            </div>

                              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#222936] pt-4">
                                <div>
                                    <div className="font-mono text-lg font-semibold tabular-nums text-[#F5F6FA]">
                                      {formatBountyReward(b)}
                                    </div>
                                      <div className="font-mono text-[11px] text-[#929BAA]">
                                        Deadline {formatDate(b.deadline)}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <Link
                                        href={`/app/bounties/${b.id}`}
                                        className="rounded-md border border-[#222936] bg-[#10141C] px-3.5 py-2 text-xs font-medium text-[#F5F6FA] hover:border-[#323C4F] hover:bg-[#181D27] transition-colors"
                                      >
                                        Inspect details
                                      </Link>
                                      {b.status === "funded" && (
                                        <button
                                          type="button"
                                          onClick={() => claimDemoBounty(b.id)}
                                          className="inline-flex items-center gap-1.5 rounded-md bg-[#6385FF] px-3.5 py-2 text-xs font-semibold text-[#090B10] hover:bg-[#7A98FF] cursor-pointer transition-colors"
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
