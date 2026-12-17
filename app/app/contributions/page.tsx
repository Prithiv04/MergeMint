"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  GitPullRequest,
  ShieldCheck,
} from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatBountyReward } from "@/lib/format";
import { invoiceStateLabel, nextAction } from "@/lib/status";
import type { Bounty } from "@/lib/types";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

function ContributionCard({ bounty }: { bounty: Bounty }) {
  const { getVerificationForBounty } = useDemoStore();
  const ver = getVerificationForBounty(bounty.id);
  const passedCount =
    ver?.checks.filter((c) => c.status === "passed").length ?? 0;
  const totalChecks = bounty.acceptance.requiredChecks.length;

  return (
      <div className="flex flex-col justify-between rounded-lg border border-[#222936] bg-[#141821] p-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium text-[#6385FF]">
                {bounty.repo} · #{bounty.issueNumber}
              </span>
              <StatusBadge status={bounty.status} theme="dark" />
          </div>

            <h4 className="mt-2.5 text-base font-semibold text-[#F5F6FA]">
              {bounty.issueTitle}
            </h4>

              <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-md border border-[#222936] bg-[#10141C] p-3 text-xs">
                <div>
                    <div className="text-[11px] text-[#929BAA]">Reward</div>
                    <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#F5F6FA]">
                      {formatBountyReward(bounty)}
                    </div>
                  </div>
                  <div>
                      <div className="text-[11px] text-[#929BAA]">Payment status</div>
                      <div className="mt-0.5 font-mono text-[#F5F6FA]">
                        {bounty.invoice
                          ? invoiceStateLabel[bounty.invoice.state]
                          : "Not created"}
                      </div>
                    </div>
                    <div>
                        <div className="text-[11px] text-[#929BAA]">Pull request</div>
                        <div className="mt-0.5 font-mono text-[#F5F6FA]">
                          {bounty.pullRequest
                            ? `PR #${bounty.pullRequest.number} (${bounty.pullRequest.state})`
                            : "Not submitted yet"}
                        </div>
                      </div>
                      <div>
                          <div className="text-[11px] text-[#929BAA]">Verification</div>
                          <div className="mt-0.5 font-mono text-[#F5F6FA]">
                            {ver ? `${passedCount}/${totalChecks} checks passed` : `0/${totalChecks} checks`}
                          </div>
                        </div>
                      </div>

                        <p className="mt-3 text-xs leading-relaxed text-[#929BAA]">
                          <strong className="text-[#F5F6FA]">What to do next:</strong>{" "}
                          {nextAction(bounty)}
                        </p>
                    </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#222936] pt-3">
                          <span className="font-mono text-[11px] text-[#929BAA]">
                            {bounty.contributor ? `@${bounty.contributor.handle}` : "Demo contributor"}
                          </span>
                          <div className="flex items-center gap-3">
                            {bounty.receiptId && (
                              <Link
                                href={`/receipt/${bounty.receiptId}`}
                                className="text-xs font-medium text-[#20C997] hover:underline"
                              >
                                Receipt
                              </Link>
                            )}
                            <Link
                              href={`/app/bounties/${bounty.id}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6385FF] hover:text-[#7A98FF]"
                            >
                              <span>Open</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                    </div>
                    );
}

                    export default function ContributionsPage() {
  const {
                      hydrated,
                      dataMode,
                      liveLoading,
                      liveError,
                      refreshLiveData,
                      bounties,
                      resetDemoData,
  } = useDemoStore();

  const sections = useMemo(() => {
    const claimed = bounties.filter((b) => b.status === "claimed");
    const submitted = bounties.filter((b) => b.status === "pr_submitted");
    const verifying = bounties.filter((b) => b.status === "verifying");
                    const completed = bounties.filter(
      (b) => b.status === "ready_for_settlement"
                    );
    const settled = bounties.filter((b) => b.status === "settled");

                    return [
                    {
                      title: "Claimed bounties",
                    subtitle:
                    dataMode === "live"
                    ? "Live claimed issues awaiting a pull request."
                    : "Issues claimed in demo mode awaiting a pull request.",
                    icon: Clock,
                    items: claimed,
      },
                    {
                      title: "Submitted pull requests",
                    subtitle: "Open PRs linked to bounties awaiting merge or failing checks.",
                    icon: GitPullRequest,
                    items: submitted,
      },
                    {
                      title: "Pending verification",
                    subtitle: "Merged PRs actively running required CI and snapshot checks.",
                    icon: ShieldCheck,
                    items: verifying,
      },
                    {
                      title: "Completed contributions (ready for settlement)",
                    subtitle: "Verification passed; awaiting Fiber settlement.",
                    icon: CheckCircle2,
                    items: completed,
      },
                    {
                      title:
                    dataMode === "live"
                    ? "Settled rewards"
                    : "Settled rewards (illustrative fixtures)",
                    subtitle:
                    dataMode === "live"
                    ? "Incoming hold invoices confirmed settled on Fiber."
                    : "Sample records marked settled in demo fixtures.",
                    icon: CheckCircle2,
                    items: settled,
      },
                    ];
  }, [bounties, dataMode]);

                    return (
                    <div className="space-y-6">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            {dataMode === "live" ? (
                                <span className="inline-flex items-center rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#20C997]">
                                  LIVE CONTRIBUTIONS
                                </span>
                                ) : (
                                <DemoBadge label="DEMO CONTRIBUTIONS" theme="dark" />
            )}
                                  <span className="font-mono text-xs text-[#929BAA]">
                                    {dataMode === "live"
                                      ? "Real SQLite contribution statuses"
                                      : "Contributor view across sample issues"}
                                  </span>
                                </div>
                                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F6FA]">
                                    Contributions
                                  </h2>
                                    <p className="mt-1 text-sm text-[#929BAA]">
                                      Track claimed issues, linked pull requests, CI verification progress,
                                      and payment state.
                                    </p>
                                  </div>
                                  <Link
                                    href="/app/discover"
                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#6385FF] px-4 py-2 text-xs font-semibold text-[#090B10] hover:bg-[#7A98FF] transition-colors"
                                  >
                                    <span>Discover open issues</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                  </Link>
                                </div>

                                {!hydrated || (dataMode === "live" && liveLoading && bounties.length === 0 && !liveError) ? (
                                  <AppLoadingSkeleton rows={4} />
                                ) : dataMode === "live" && liveError ? (
                                  <AppErrorState
                                    title="Unable to load live contributions"
                                    description={liveError}
                                    onRetry={() => void refreshLiveData()}
                                  />
                                ) : bounties.length === 0 ? (
                                  <AppEmptyState
                                    icon={GitPullRequest}
                                    title="No contributions in this workspace yet"
                                    description={
                                      dataMode === "live"
                                        ? "Claimed live bounties and linked pull requests will appear here once active."
                                        : "Claim a funded issue from Discover or restore sample fixtures to inspect claimed, verifying, and settled contribution stages."
                                    }
                                    actionLabel="Discover issues"
                                    actionHref="/app/discover"
                                    secondaryLabel={dataMode === "demo" ? "Restore sample data" : undefined}
                                    onSecondary={dataMode === "demo" ? resetDemoData : undefined}
                                  />
                                ) : (
                                  sections.map((section) => {
                                    const Icon = section.icon;
                                    return (
                                      <section key={section.title} className="space-y-3">
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="flex items-center gap-2">
                                              <Icon className="h-4 w-4 text-[#6385FF]" />
                                              <h3 className="text-base font-semibold text-[#F5F6FA]">
                                                {section.title}
                                              </h3>
                                                <span className="rounded border border-[#222936] bg-[#141821] px-2 py-0.5 font-mono text-[11px] font-medium text-[#F5F6FA]">
                                                  {section.items.length}
                                                </span>
                                              </div>
                                                <span className="hidden text-xs text-[#929BAA] sm:inline">
                                                  {section.subtitle}
                                                </span>
                                              </div>

                                              {section.items.length === 0 ? (
                                                  <div className="rounded-lg border border-dashed border-[#222936] bg-[#10141C] p-5 text-xs text-[#929BAA]">
                                                    No sample contributions currently in this stage.
                                                  </div>
                                                  ) : (
                                                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                                                    {section.items.map((b) => (
                                                      <ContributionCard key={b.id} bounty={b} />
                                                    ))}
                                                  </div>
              )}
                                                </section>
                                              );
        })
      )}
                                          </div>
                                          );
}
