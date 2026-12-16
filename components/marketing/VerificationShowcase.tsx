"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  FileCheck2,
  GitCommitHorizontal,
  GitMerge,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/shared/MotionPrimitives";

const checkSteps = [
  { label: "Linked funded issue", value: "acme/payments #142 ($100.00)" },
  { label: "Merge status", value: "Merged into main" },
  { label: "Merge commit SHA", value: "9f3d41a8c20b7e14" },
  { label: "Required workflow", value: "checkout-ci.yml" },
  { label: "Test suite", value: "48/48 unit + checkout-e2e passed" },
  { label: "Acceptance snapshot", value: "2/2 protected files matched" },
  { label: "Final verification outcome", value: "Passed — settlement authorized (demo)" },
];

export function VerificationShowcase() {
  const prefersReduced = useReducedMotion();
  const [visibleCount, setVisibleCount] = useState(checkSteps.length);
  const [running, setRunning] = useState(false);

  const runSequence = () => {
    if (prefersReduced) {
      setVisibleCount(checkSteps.length);
      return;
    }
    setRunning(true);
    setVisibleCount(1);
    checkSteps.forEach((_, idx) => {
      if (idx === 0) return;
      window.setTimeout(() => {
        setVisibleCount(idx + 1);
        if (idx === checkSteps.length - 1) {
          setRunning(false);
        }
      }, idx * 240);
    });
  };

  return (
    <section id="verification" className="bg-[#FAFAFB] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              Deterministic verification
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
              Not just merged. Verified.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#64748B]">
              A merged pull request alone does not authorize a payout. MergeMint
              evaluates the merge commit, required CI check-runs, and the
              maintainer&apos;s acceptance snapshot rules.
            </p>
            <div className="mt-5 rounded-xl border border-slate-200 bg-[#F3F5F8] p-4 text-sm text-[#0F172A]">
              <strong>Maintainers configure the policy:</strong> you choose
              which protected acceptance files and workflows are snapshot-locked.
              Adding or updating normal unit tests is not automatically
              prohibited unless a specific file is explicitly protected.
            </div>
            <button
              type="button"
              onClick={runSequence}
              disabled={running}
              className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-[#2563EB]" />
              <span>{running ? "Evaluating checks..." : "Replay check sequence"}</span>
            </button>
          </Reveal>

          {/* GitHub-style verification panel */}
          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* PR Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-[#F8FAFC] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#059669]">
                    <GitMerge className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">
                      PR #158 — Fix checkout timeout
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#64748B]">
                      <GitCommitHorizontal className="h-3.5 w-3.5" />
                      <span>9f3d41a8c20b7e14</span>
                      <span>·</span>
                      <span>Sample fixture</span>
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#059669]" />
                  Verified
                </span>
              </div>

              {/* Check rows */}
              <div className="divide-y divide-slate-200/70 px-5">
                {checkSteps.map((row, idx) => {
                  const shown = idx < visibleCount;
                  return (
                    <motion.div
                      key={row.label}
                      animate={{ opacity: shown ? 1 : 0.25 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <span className="flex items-center gap-2 text-[#64748B]">
                        <CheckCircle2
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            shown ? "text-[#059669]" : "text-slate-300"
                          )}
                        />
                        <span>{row.label}</span>
                      </span>
                      <span className="font-mono text-xs font-medium text-[#0F172A]">
                        {row.value}
                      </span>
                    </motion.div>
                  );
                })}
              </div>

              {/* Expected snapshot vs evaluated result */}
              <div className="border-t border-slate-200/80 bg-[#F8FAFC] p-5">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A]">
                  <span className="flex items-center gap-1.5">
                    <FileCheck2 className="h-4 w-4 text-[#2563EB]" />
                    Acceptance snapshot comparison
                  </span>
                  <span className="font-mono text-[11px] text-[#059669]">
                    2 / 2 matched
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 font-mono text-[11px]">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <div className="text-[#64748B]">Expected baseline</div>
                    <div className="mt-1 text-[#0F172A]">
                      checkout-timeout.spec.ts → sha256:8a1f3c2e
                    </div>
                    <div className="text-[#0F172A]">
                      checkout-ci.yml → sha256:3d90b71a
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                    <div className="text-[#059669]">Evaluated on merge SHA</div>
                    <div className="mt-1 text-[#0F172A]">
                      checkout-timeout.spec.ts → sha256:8a1f3c2e ✓
                    </div>
                    <div className="text-[#0F172A]">
                      checkout-ci.yml → sha256:3d90b71a ✓
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
