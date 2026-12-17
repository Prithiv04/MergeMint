"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ReceiptText, XCircle } from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatDateTime } from "@/lib/format";
import { DemoBadge } from "@/components/shared/DemoBadge";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

export default function ReceiptsListPage() {
  const {
    hydrated,
    dataMode,
    liveLoading,
    liveError,
    refreshLiveData,
    receipts,
    getBountyById,
    resetDemoData,
  } = useDemoStore();
  const [simulatedError, setSimulatedError] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {dataMode === "live" ? (
                <span className="inline-flex items-center rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#20C997]">
                  LIVE RECEIPTS
                </span>
                ) : (
                <DemoBadge label="DEMO RECEIPTS" theme="dark" />
            )}
                  <span className="font-mono text-xs text-[#929BAA]">
                    {dataMode === "live"
                      ? "Persisted SQLite evidence receipts"
                      : "Sample evidence records — not network proofs"}
                  </span>
                </div>
                  <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F5F6FA]">
                    Public evidence receipts
                  </h2>
                    <p className="mt-1 text-sm text-[#929BAA]">
                      Select any receipt to open its shareable public evidence document.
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

                {!hydrated || (dataMode === "live" && liveLoading && receipts.length === 0 && !liveError) ? (
                  <AppLoadingSkeleton rows={3} />
                ) : dataMode === "live" && liveError ? (
                  <AppErrorState
                    title="Unable to load live receipts"
                    description={liveError}
                    onRetry={() => void refreshLiveData()}
                  />
                ) : dataMode === "demo" && simulatedError ? (
                  <AppErrorState
                    title="Unable to load receipt archive"
                    description="Preview of the error state when the backend receipt service is unreachable."
                    onRetry={() => setSimulatedError(false)}
                  />
                ) : receipts.length === 0 ? (
                  <AppEmptyState
                    icon={ReceiptText}
                    title="No receipts generated yet"
                    description="Evidence receipts are generated once a bounty pull request completes verification and settlement authorization."
                    actionLabel={dataMode === "demo" ? "Restore sample receipts" : "View bounties"}
                    actionHref={dataMode === "live" ? "/app/bounties" : undefined}
                    onAction={dataMode === "demo" ? resetDemoData : undefined}
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {receipts.map((rcpt) => {
                      const bounty = getBountyById(rcpt.bountyId);
                      return (
                        <Link
                          key={rcpt.id}
                          href={`/receipt/${rcpt.id}`}
                          className="group flex flex-col justify-between rounded-lg border border-[#222936] bg-[#141821] p-5 transition-colors hover:border-[#6385FF]/40"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#6385FF]">
                                  <ReceiptText className="h-4 w-4" />
                                  {rcpt.id}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${rcpt.verificationResult === "passed"
                                    ? "border-[#20C997]/25 bg-[#20C997]/10 text-[#20C997]"
                                    : "border-[#F07878]/25 bg-[#F07878]/10 text-[#F07878]"
                                    }`}
                                >
                                  {rcpt.verificationResult === "passed" ? (
                                    <CheckCircle2 className="h-3 w-3" />
                                  ) : (
                                    <XCircle className="h-3 w-3" />
                                  )}
                                  {rcpt.verificationResult}
                                </span>
                            </div>

                              <h3 className="mt-3 text-base font-semibold text-[#F5F6FA] group-hover:text-[#6385FF] transition-colors">
                                {bounty
                                  ? `${bounty.repo} #${bounty.issueNumber} — ${bounty.issueTitle}`
                                  : rcpt.bountyId}
                              </h3>

                                <dl className="mt-3 space-y-1.5 text-xs text-[#929BAA]">
                                  <div className="flex justify-between gap-2">
                                    <dt>Contributor</dt>
                                      <dd className="font-mono text-[#F5F6FA]">
                                        {bounty?.contributor
                                          ? `@${bounty.contributor.handle}`
                                          : "—"}
                                      </dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt>Payment state</dt>
                                      <dd className="font-mono text-right text-[#F5F6FA]">
                                        {rcpt.paymentState}
                                      </dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt>Timestamp</dt>
                                    <dd className="font-mono">
                                      {formatDateTime(rcpt.timestamp)}
                                    </dd>
                                  </div>
                                </dl>
                              </div>

                                <div className="mt-4 flex items-center justify-between border-t border-[#222936] pt-3 text-xs font-semibold text-[#6385FF]">
                                  <span>Open public receipt</span>
                                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                                </div>
                              </Link>
                              );
          })}
                          </div>
      )}
                        </div>
                      );
                    }
