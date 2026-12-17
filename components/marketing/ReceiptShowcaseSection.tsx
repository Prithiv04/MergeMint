"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { CopyButton } from "@/components/shared/CopyButton";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { Reveal } from "@/components/shared/MotionPrimitives";

const receiptRows = [
  { label: "Bounty ID", value: "bty-142" },
  { label: "GitHub repository", value: "acme/payments" },
  { label: "Issue number", value: "#142 — Fix checkout timeout" },
  { label: "Contributor", value: "Sara Okafor (@sokafor)" },
  { label: "Pull request", value: "PR #158 (Merged)" },
  { label: "Merge commit SHA", value: "9f3d41a8c20b7e14" },
  { label: "Required CI checks", value: "ci/unit-tests, ci/checkout-e2e, lint/typecheck (3/3)" },
  { label: "Snapshot verification", value: "Matched (2/2 protected paths)" },
  { label: "Verification timestamp", value: "Dec 10, 2026, 4:40 PM UTC" },
  { label: "Fiber payment reference", value: "inv-demo-142 (illustrative)" },
  { label: "Payment status", value: "Illustrative settled (demo fixture)" },
];

export function ReceiptShowcaseSection() {
  return (
      <section className="bg-[#090B10] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#6385FF]">
                    Public evidence
                  </span>
                  <DemoBadge label="SAMPLE RECEIPT DATA" theme="dark" />
              </div>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#F5F6FA] sm:text-4xl">
                  Auditable evidence for every verified bounty.
                </h2>
            </div>

            <Link
              href="/receipt/rcpt-142"
              className="group inline-flex items-center gap-2 self-start rounded-md border border-[#222936] bg-[#141821] px-5 py-3 text-sm font-semibold text-[#F5F6FA] transition-colors hover:border-[#323C4F] hover:bg-[#181D27]"
            >
              <span>View sample receipt</span>
              <ArrowRight className="h-4 w-4 text-[#6385FF] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>

          <Reveal
            delay={0.08}
            className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            {/* Evidence sidebar */}
                <div className="lg:col-span-4 rounded-lg border border-[#222936] bg-[#10141C] p-6">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F6FA]">
                    <FileText className="h-4 w-4 text-[#6385FF]" />
                    <span>Evidence summary</span>
                  </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#929BAA]">
                      Receipts translate GitHub webhooks, CI check-runs, and Fiber
                      invoice records into one readable document anyone on the team can
                      audit without Fiber expertise.
                    </p>

                    <div className="mt-6 space-y-3">
                      {[
                        "Links issue, PR, and exact merge commit",
                        "Records CI outcomes & snapshot digests",
                        "Excludes secret payment preimages",
                        "Clearly marks demo vs live environment",
                      ].map((item) => (
                        <div
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-[#F5F6FA]"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#20C997]" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                      <div className="mt-6 rounded-md border border-[#222936] bg-[#141821] p-3.5 text-xs text-[#929BAA]">
                        <strong className="text-[#F5F6FA]">Demo notice:</strong>{" "}
                        `rcpt-142` is a sample fixture illustrating the receipt layout.
                      </div>
                    </div>

                    {/* Document-style receipt preview */}
                        <div className="lg:col-span-8 rounded-lg border border-[#222936] bg-[#141821] p-6 sm:p-8">
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-[#222936] pb-5">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#929BAA]">
                                  <span>MERGEMINT COMPLETED RECEIPT · SAMPLE</span>
                                  <CopyButton value="rcpt-142" theme="dark" label="Copy ID" />
                                </div>
                                  <h3 className="mt-1.5 text-xl font-semibold text-[#F5F6FA]">
                                    Receipt #rcpt-142 — $100.00
                                  </h3>
                                    <p className="mt-1 text-xs text-[#929BAA]">
                                      acme/payments #142 · Settled in sample fixture (no live Fiber
                                      transfer occurred)
                                    </p>
                                  </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-2.5 py-1 font-mono text-xs font-medium text-[#20C997]">
                                      <ShieldCheck className="h-3.5 w-3.5 text-[#20C997]" />
                                      Completed (demo fixture)
                                    </span>
                                  </div>

                                  {/* Verified Evidence Strip */}
                                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                        <div className="rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-3 py-2.5">
                                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#20C997]">
                                            CI verification
                                          </div>
                                            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#F5F6FA]">
                                              <CheckCircle2 className="h-3.5 w-3.5 text-[#20C997]" />
                                              <span>3 / 3 checks passed</span>
                                            </div>
                                          </div>
                                              <div className="rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-3 py-2.5">
                                                <div className="font-mono text-[10px] uppercase tracking-wider text-[#20C997]">
                                                  Acceptance snapshot
                                                </div>
                                                  <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#F5F6FA]">
                                                    <FileCheck2 className="h-3.5 w-3.5 text-[#20C997]" />
                                                    <span>2 / 2 paths matched</span>
                                                  </div>
                                                </div>
                                                    <div className="rounded-md border border-[#222936] bg-[#10141C] px-3 py-2.5">
                                                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#929BAA]">
                                                        Hold invoice ref
                                                      </div>
                                                        <div className="mt-1 font-mono text-xs font-semibold text-[#F5F6FA]">
                                                          inv-demo-142 (full)
                                                        </div>
                                                      </div>
                                                    </div>

                                                      <dl className="mt-5 divide-y divide-[#222936]">
                                                        {receiptRows.map((row) => (
                                                          <div
                                                            key={row.label}
                                                            className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center"
                                                          >
                                                              <dt className="text-xs font-medium text-[#929BAA]">
                                                                {row.label}
                                                              </dt>
                                                                <dd className="font-mono text-xs font-medium text-[#F5F6FA] sm:text-right">
                                                                  {row.value}
                                                                </dd>
                                                              </div>
              ))}
                                                            </dl>
                                                          </div>
        </Reveal>
                                                  </div>
                                                </section>
                                                );
}
