"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ReceiptText, XCircle } from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatDateTime } from "@/lib/format";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

export default function ReceiptsListPage() {
  const {
    hydrated,
    liveLoading,
    liveError,
    refreshLiveData,
    receipts,
    getBountyById,
  } = useDemoStore();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#929BAA]">
          Evidence receipts generated after deterministic verification and hold-invoice settlement authorization.
        </p>
      </div>

      {!hydrated || (liveLoading && receipts.length === 0 && !liveError) ? (
        <AppLoadingSkeleton rows={3} />
      ) : liveError ? (
        <AppErrorState
          title="Unable to load receipts"
          description={liveError}
          onRetry={() => void refreshLiveData()}
        />
      ) : receipts.length === 0 ? (
        <AppEmptyState
          icon={ReceiptText}
          title="No receipts generated yet"
          description="Evidence receipts appear here once a bounty pull request passes verification and hold-invoice settlement is authorized."
          actionLabel="View bounties"
          actionHref="/app/bounties"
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
