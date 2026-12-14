"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  CircleDollarSign,
  FileCheck2,
  GitMerge,
  GitPullRequest,
  Play,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DemoBadge } from "@/components/shared/DemoBadge";
import { Reveal } from "@/components/shared/MotionPrimitives";

interface DemoStage {
  id: string;
  label: string;
  summary: string;
  invoiceState: string;
  githubState: string;
  verifierState: string;
  receiptState: string;
}

const DEMO_STAGES: DemoStage[] = [
  {
    id: "created",
    label: "1. Bounty created",
    summary:
      "Maintainer @evance attaches a $100.00 bounty and acceptance rules to acme/payments #142.",
    invoiceState: "Hold invoice generated (awaiting funding)",
    githubState: "Issue #142 linked",
    verifierState: "Rules locked (3 CI checks + 2 protected paths)",
    receiptState: "Pending completion",
  },
  {
    id: "held",
    label: "2. Funds received and held",
    summary:
      "Illustrative demo state: Fiber hold invoice inv-demo-142 receives fixed $100.00 hold.",
    invoiceState: "Illustrative hold active (preimage held by backend)",
    githubState: "Issue #142 open for claim",
    verifierState: "Waiting for PR event",
    receiptState: "Pending completion",
  },
  {
    id: "claimed",
    label: "3. Contributor claims the issue",
    summary:
      "Contributor @sokafor claims #142 in MergeMint before starting the branch.",
    invoiceState: "Illustrative hold active",
    githubState: "Assigned to @sokafor",
    verifierState: "Waiting for PR submission",
    receiptState: "Pending completion",
  },
  {
    id: "pr",
    label: "4. PR submitted",
    summary:
      "PR #158 — Fix checkout timeout is opened against main and linked to issue #142.",
    invoiceState: "Illustrative hold active",
    githubState: "PR #158 open · head 4c92e1b7",
    verifierState: "Awaiting merge before final check",
    receiptState: "Pending completion",
  },
  {
    id: "ci-start",
    label: "5. CI verification starts",
    summary:
      "PR #158 merges at commit 9f3d41a8. MergeMint Verifier fetches check-runs and snapshot digests.",
    invoiceState: "Illustrative hold active",
    githubState: "PR #158 merged · 9f3d41a8",
    verifierState: "Evaluating CI & acceptance snapshot...",
    receiptState: "Pending completion",
  },
  {
    id: "ci-pass",
    label: "6. Required checks pass",
    summary:
      "ci/unit-tests, ci/checkout-e2e, and lint/typecheck pass on 9f3d41a8; 2/2 protected files match.",
    invoiceState: "Illustrative hold active",
    githubState: "All 3 CI checks passed",
    verifierState: "Verification passed",
    receiptState: "Preparing evidence bundle",
  },
  {
    id: "authorized",
    label: "7. Settlement is authorized",
    summary:
      "MergeMint backend authorizes Fiber invoice settlement using its retained preimage (illustrative).",
    invoiceState: "Settlement authorized (demo fixture)",
    githubState: "Verification record ver-142 finalized",
    verifierState: "Settlement authorized",
    receiptState: "Finalizing receipt",
  },
  {
    id: "receipt",
    label: "8. Receipt is generated",
    summary:
      "Public evidence receipt rcpt-142 records the issue, PR, merge SHA, CI checks, snapshot match, and outcome.",
    invoiceState: "Illustrative settled (no live transfer)",
    githubState: "PR #158 · 9f3d41a8",
    verifierState: "Passed · ver-142",
    receiptState: "rcpt-142 available",
  },
];

export function InteractiveDemoSection() {
  const prefersReduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing || prefersReduced) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => {
        if (prev >= DEMO_STAGES.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1150);
    return () => window.clearInterval(timer);
  }, [playing, prefersReduced]);

  const handleReplay = () => {
    setIndex(0);
    setPlaying(true);
  };

  const current = DEMO_STAGES[index];

  return (
    <section className="bg-[#F8FAF8] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <DemoBadge label="ILLUSTRATIVE SAMPLE BOUNTY" theme="light" />
              <span className="font-mono text-xs text-[#66766E]">
                Simulated locally · no live payment
              </span>
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#123B32] sm:text-4xl">
              Walk through a complete bounty lifecycle.
            </h2>
          </div>

          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[#123B32] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15966F] cursor-pointer"
          >
            {playing ? (
              <RotateCcw className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            <span>Replay journey</span>
          </button>
        </Reveal>

        <div className="mt-10 rounded-2xl border border-[#123B32]/15 bg-white p-5 shadow-[0_24px_60px_-24px_rgba(18,59,50,0.18)] sm:p-7">
          {/* Sample bounty header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123B32]/10 pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#66766E]">
                <span className="rounded bg-[#EEF6F0] px-2 py-0.5 font-medium text-[#123B32]">
                  acme/payments
                </span>
                <span>#142 — Fix checkout timeout</span>
              </div>
              <h3 className="mt-1.5 text-xl font-semibold text-[#16231E]">
                Sample Bounty: #142 — Fix checkout timeout
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-[#15966F]/25 bg-[#E9F7EF] px-4 py-2 text-right">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#66766E]">
                  Sample reward
                </div>
                <div className="font-mono text-lg font-semibold text-[#123B32]">
                  $100.00
                </div>
              </div>
            </div>
          </div>

          {/* Interactive 8-step stepper */}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {DEMO_STAGES.map((stage, i) => {
              const active = i === index;
              const passed = i < index;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setIndex(i);
                  }}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                    active
                      ? "border-[#15966F] bg-[#E9F7EF] shadow-xs"
                      : passed
                        ? "border-[#15966F]/30 bg-[#F8FAF8]"
                        : "border-[#123B32]/10 bg-white opacity-70 hover:opacity-100"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-semibold text-[#15966F]">
                      0{i + 1}
                    </span>
                    {passed && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#15966F]" />
                    )}
                  </div>
                  <span className="mt-1.5 text-xs font-medium leading-snug text-[#16231E]">
                    {stage.label.replace(/^\d+\.\s*/, "")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Animated active state detail */}
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={prefersReduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="mt-6 rounded-2xl border border-[#123B32]/10 bg-[#F8FAF8] p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#15966F]">
                  {current.label}
                </span>
                <span className="font-mono text-[11px] text-[#66766E]">
                  Illustrative state transition — no live funds moved
                </span>
              </div>
              <p className="mt-2 text-sm font-medium text-[#16231E] sm:text-base">
                {current.summary}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[#123B32]/10 bg-white p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#66766E]">
                    <CircleDollarSign className="h-4 w-4 text-[#15966F]" />
                    <span>Fiber invoice</span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-[#123B32]">
                    {current.invoiceState}
                  </p>
                </div>

                <div className="rounded-xl border border-[#123B32]/10 bg-white p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#66766E]">
                    {index >= 4 ? (
                      <GitMerge className="h-4 w-4 text-[#15966F]" />
                    ) : index >= 3 ? (
                      <GitPullRequest className="h-4 w-4 text-[#15966F]" />
                    ) : (
                      <UserCheck className="h-4 w-4 text-[#15966F]" />
                    )}
                    <span>GitHub workflow</span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-[#123B32]">
                    {current.githubState}
                  </p>
                </div>

                <div className="rounded-xl border border-[#123B32]/10 bg-white p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#66766E]">
                    <ShieldCheck className="h-4 w-4 text-[#15966F]" />
                    <span>Verifier</span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-[#123B32]">
                    {current.verifierState}
                  </p>
                </div>

                <div className="rounded-xl border border-[#123B32]/10 bg-white p-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#66766E]">
                    <ReceiptText className="h-4 w-4 text-[#15966F]" />
                    <span>Evidence receipt</span>
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-[#123B32]">
                    {current.receiptState}
                  </p>
                </div>
              </div>

              {index === DEMO_STAGES.length - 1 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#15966F]/25 bg-[#E9F7EF] px-4 py-3">
                  <span className="flex items-center gap-2 text-xs font-medium text-[#123B32]">
                    <FileCheck2 className="h-4 w-4 text-[#15966F]" />
                    Sample journey complete. Inspect the matching fixture in the workspace or public receipt viewer.
                  </span>
                  <div className="flex items-center gap-3">
                    <Link
                      href="/receipt/rcpt-142"
                      className="text-xs font-semibold text-[#123B32] underline decoration-[#15966F] underline-offset-2 hover:text-[#15966F]"
                    >
                      Open sample receipt →
                    </Link>
                    <Link
                      href="/app/bounties/bty-142"
                      className="text-xs font-semibold text-[#15966F] hover:text-[#123B32]"
                    >
                      Open in app →
                    </Link>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
