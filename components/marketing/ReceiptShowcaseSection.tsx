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
      <section className="bg-[#FAFAFB] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
                    Public evidence
                  </span>
                  <DemoBadge label="SAMPLE RECEIPT DATA" theme="light" />
              </div>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
                  Auditable evidence for every verified bounty.
                </h2>
            </div>

            <Link
              href="/receipt/rcpt-142"
              className="group inline-flex items-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:bg-slate-50 hover:border-slate-300"
            >
              <span>View sample receipt</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Reveal>

          <Reveal
            delay={0.08}
            className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12"
          >
            {/* Evidence sidebar */}
                <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-[#F3F5F8] p-6">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
                    <FileText className="h-4 w-4 text-[#2563EB]" />
                    <span>Evidence summary</span>
                  </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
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
                          className="flex items-start gap-2.5 text-sm text-[#0F172A]"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>

                      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-[#64748B]">
                        <strong className="text-[#0F172A]">Demo notice:</strong>{" "}
                        `rcpt-142` is a sample fixture illustrating the receipt layout.
                      </div>
                    </div>

                    {/* Document-style receipt preview */}
                        <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-slate-200 pb-5">
                            <div>
                                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#64748B]">
                                  <span>MERGEMINT COMPLETED RECEIPT · SAMPLE</span>
                                  <CopyButton value="rcpt-142" theme="light" label="Copy ID" />
                                </div>
                                  <h3 className="mt-1.5 text-xl font-semibold text-[#0F172A]">
                                    Receipt #rcpt-142 — $100.00
                                  </h3>
                                    <p className="mt-1 text-xs text-[#64748B]">
                                      acme/payments #142 · Settled in sample fixture (no live Fiber
                                      transfer occurred)
                                    </p>
                                  </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-medium text-emerald-700">
                                      <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                                      Completed (demo fixture)
                                    </span>
                                  </div>

                                  {/* Verified Evidence Strip */}
                                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5">
                                          <div className="font-mono text-[10px] uppercase tracking-wider text-[#059669]">
                                            CI verification
                                          </div>
                                            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                                              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                                              <span>3 / 3 checks passed</span>
                                            </div>
                                          </div>
                                              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2.5">
                                                <div className="font-mono text-[10px] uppercase tracking-wider text-[#059669]">
                                                  Acceptance snapshot
                                                </div>
                                                  <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                                                    <FileCheck2 className="h-3.5 w-3.5 text-[#059669]" />
                                                    <span>2 / 2 paths matched</span>
                                                  </div>
                                                </div>
                                                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5">
                                                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                                                        Hold invoice ref
                                                      </div>
                                                        <div className="mt-1 font-mono text-xs font-semibold text-[#0F172A]">
                                                          inv-demo-142 (full)
                                                        </div>
                                                      </div>
                                                    </div>

                                                      <dl className="mt-5 divide-y divide-slate-200/70">
                                                        {receiptRows.map((row) => (
                                                          <div
                                                            key={row.label}
                                                            className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center"
                                                          >
                                                              <dt className="text-xs font-medium text-[#64748B]">
                                                                {row.label}
                                                              </dt>
                                                                <dd className="font-mono text-xs font-medium text-[#0F172A] sm:text-right">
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
