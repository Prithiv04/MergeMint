"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  GitMerge,
  GitPullRequest,
  Pause,
  Play,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { DemoBadge } from "@/components/shared/DemoBadge";

const STAGES = [
  {
    key: "funded",
    label: "01 Funded",
    caption:
      "Maintainer locks $100.00 via a fixed-amount Fiber hold invoice (illustrative demo).",
  },
  {
    key: "claimed",
    label: "02 Claimed",
    caption:
      "Contributor @sokafor claims issue #142 with visible CI and snapshot rules.",
  },
  {
    key: "pr_merged",
    label: "03 PR Merged",
    caption:
      "PR #158 merges into main at commit 9f3d41a8, triggering GitHub webhook evaluation.",
  },
  {
    key: "verified",
    label: "04 Verified",
    caption:
      "MergeMint Verifier confirms 3/3 CI checks passed and 2/2 protected files match.",
  },
  {
    key: "settled",
    label: "05 Reward Settled",
    caption:
      "Backend authorizes full hold-invoice release with its preimage (demo fixture).",
  },
  {
    key: "receipt",
    label: "06 Public Receipt",
    caption:
      "Evidence receipt rcpt-142 records the PR, merge SHA, checks, and payment state.",
  },
] as const;

export function HeroSection() {
  const prefersReduced = useReducedMotion();
  const [stage, setStage] = useState<number>(prefersReduced ? 5 : 0);
  const [autoPlay, setAutoPlay] = useState(!prefersReduced);

  useEffect(() => {
    if (!autoPlay || prefersReduced) return;
    const timer = window.setInterval(() => {
      setStage((prev) => (prev >= 5 ? 0 : prev + 1));
    }, 2100);
    return () => window.clearInterval(timer);
  }, [autoPlay, prefersReduced]);

  const handleReplay = () => {
    setStage(0);
    setAutoPlay(true);
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-10 pb-20 sm:pt-14 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      {/* Subtle radial emerald glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(184,240,216,0.55)_0%,rgba(233,247,239,0.22)_45%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[-8%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(232,221,187,0.32)_0%,transparent_70%)]"
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left copy */}
        <div className="lg:col-span-6">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#15966F]/25 bg-[#E9F7EF] px-3.5 py-1.5 text-xs font-medium text-[#123B32]"
          >
            <span className="h-2 w-2 rounded-full bg-[#15966F]" />
            <span>GitHub Bounties · Powered by Fiber</span>
          </motion.div>

          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mt-6 text-4xl font-semibold tracking-tight text-[#123B32] sm:text-5xl lg:text-[56px] lg:leading-[1.06]"
          >
            Fund the issue.{" "}
            <span className="bg-gradient-to-r from-[#123B32] via-[#15966F] to-[#20B985] bg-clip-text text-transparent">
              Verify the merge.
            </span>{" "}
            Release the reward.
          </motion.h1>

          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-[#66766E] sm:text-lg"
          >
            MergeMint connects GitHub issues with Fiber-powered conditional
            payments. Fund contributions upfront, verify delivery automatically
            and release rewards when the work meets your requirements.
          </motion.p>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <Link
              href="/app"
              className="group inline-flex items-center gap-2 rounded-xl bg-[#123B32] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_28px_-10px_rgba(18,59,50,0.45)] transition-all hover:bg-[#15966F]"
            >
              <span>Launch MergeMint</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl border border-[#123B32]/15 bg-white px-5 py-3.5 text-sm font-semibold text-[#123B32] transition-colors hover:border-[#15966F]/40 hover:bg-[#EEF6F0]"
            >
              Explore how it works
            </a>
          </motion.div>

          <motion.p
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.34 }}
            className="mt-5 text-sm text-[#66766E]"
          >
            Built for maintainers, open-source teams and contributors.
          </motion.p>
        </div>

        {/* Right coordinated product journey illustration */}
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15 }}
          className="lg:col-span-6"
        >
          <div className="relative rounded-2xl border border-[#123B32]/12 bg-white p-4 shadow-[0_24px_60px_-22px_rgba(18,59,50,0.2)] sm:p-5">
            {/* Story controls header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#123B32]/10 pb-3">
              <div className="flex items-center gap-2">
                <DemoBadge label="ILLUSTRATIVE JOURNEY" theme="light" />
                <span className="font-mono text-xs text-[#66766E]">
                  acme/payments
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {!prefersReduced && (
                  <button
                    type="button"
                    onClick={() => setAutoPlay((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#123B32]/12 bg-[#F8FAF8] px-2.5 py-1 text-xs font-medium text-[#123B32] hover:bg-[#EEF6F0] cursor-pointer"
                    aria-label={autoPlay ? "Pause lifecycle animation" : "Play lifecycle animation"}
                  >
                    {autoPlay ? (
                      <>
                        <Pause className="h-3 w-3" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#123B32]/12 bg-[#F8FAF8] px-2.5 py-1 text-xs font-medium text-[#123B32] hover:bg-[#EEF6F0] cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Replay</span>
                </button>
              </div>
            </div>

            {/* Stage pills */}
            <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
              {STAGES.map((item, idx) => {
                const active = stage === idx;
                const reached = stage >= idx;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setAutoPlay(false);
                      setStage(idx);
                    }}
                    className={cn(
                      "rounded-md border px-2 py-1.5 text-left font-mono text-[10px] font-medium transition-all cursor-pointer",
                      active
                        ? "border-[#15966F] bg-[#E9F7EF] text-[#123B32] shadow-xs"
                        : reached
                          ? "border-[#15966F]/25 bg-[#F8FAF8] text-[#15966F]"
                          : "border-[#123B32]/10 bg-white text-[#66766E]"
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Animated progress bar + live stage caption */}
            <div className="mt-2.5 rounded-lg border border-[#123B32]/10 bg-[#F8FAF8] px-3 py-2">
              <div className="h-1 w-full overflow-hidden rounded-full bg-[#123B32]/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#123B32] via-[#15966F] to-[#20B985]"
                  initial={false}
                  animate={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                />
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={STAGES[stage].key}
                  initial={prefersReduced ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className="mt-2 text-xs text-[#123B32]"
                >
                  <span className="font-mono font-semibold text-[#15966F]">
                    {STAGES[stage].label}:
                  </span>{" "}
                  {STAGES[stage].caption}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Storyboard canvas */}
            <div className="mt-4 space-y-3">
              {/* 1. Funded Bounty Card */}
              <div
                className={cn(
                  "rounded-xl border p-3.5 transition-all duration-300",
                  stage >= 0
                    ? "border-[#15966F]/30 bg-[#F8FAF8]"
                    : "border-[#123B32]/10 bg-white opacity-60"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs text-[#66766E]">
                      <span>Issue #142</span>
                      <span>·</span>
                      <span className="text-[#15966F]">Hold invoice active (demo)</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#16231E]">
                      Fix checkout timeout under retry jitter
                    </p>
                  </div>
                  <div className="rounded-lg border border-[#15966F]/25 bg-[#E9F7EF] px-2.5 py-1 text-right">
                    <div className="font-mono text-sm font-semibold text-[#123B32]">
                      $100.00
                    </div>
                    <div className="font-mono text-[10px] text-[#15966F]">
                      inv-demo-142
                    </div>
                  </div>
                </div>

                {/* Contributor Claim Bar */}
                <div
                  className={cn(
                    "mt-3 flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-all duration-300",
                    stage >= 1
                      ? "border-[#15966F]/25 bg-white opacity-100"
                      : "border-dashed border-[#123B32]/15 bg-[#EEF6F0]/40 opacity-50"
                  )}
                >
                  <span className="flex items-center gap-2 text-[#16231E]">
                    <UserCheck className="h-3.5 w-3.5 text-[#15966F]" />
                    <span>
                      {stage >= 1
                        ? "Claimed by @sokafor"
                        : "Waiting for contributor claim"}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-[#66766E]">
                    {stage >= 1 ? "Claim locked" : "Open"}
                  </span>
                </div>
              </div>

              {/* Animated SVG connector */}
              <div className="flex items-center justify-center py-0.5" aria-hidden="true">
                <svg width="24" height="22" viewBox="0 0 24 22" fill="none">
                  <path
                    d="M12 0V20"
                    stroke={stage >= 2 ? "#15966F" : "#CBD5CF"}
                    strokeWidth="2"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx="12"
                    cy="11"
                    r="3.2"
                    fill={stage >= 2 ? "#20B985" : "#CBD5CF"}
                  />
                </svg>
              </div>

              {/* 2. PR + CI Verification Card */}
              <div
                className={cn(
                  "rounded-xl border p-3.5 transition-all duration-300",
                  stage >= 2
                    ? "border-[#15966F]/30 bg-white opacity-100"
                    : "border-[#123B32]/10 bg-[#F8FAF8] opacity-45"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {stage >= 2 ? (
                      <GitMerge className="h-4 w-4 text-[#15966F]" />
                    ) : (
                      <GitPullRequest className="h-4 w-4 text-[#66766E]" />
                    )}
                    <span className="text-sm font-semibold text-[#16231E]">
                      PR #158 — Fix checkout timeout
                    </span>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                      stage >= 2
                        ? "bg-[#E9F7EF] text-[#123B32]"
                        : "bg-[#EEF6F0] text-[#66766E]"
                    )}
                  >
                    {stage >= 2 ? "Merged · 9f3d41a8" : "Awaiting PR merge"}
                  </span>
                </div>

                {/* CI & Snapshot rows */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {[
                    { label: "ci/unit-tests", icon: CheckCircle2, activeAt: 3 },
                    { label: "ci/checkout-e2e", icon: ShieldCheck, activeAt: 3 },
                    { label: "Snapshot match", icon: FileCheck2, activeAt: 3 },
                  ].map((check) => {
                    const passed = stage >= check.activeAt;
                    const Icon = check.icon;
                    return (
                      <div
                        key={check.label}
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition-colors",
                          passed
                            ? "border-[#15966F]/25 bg-[#E9F7EF]/80 text-[#123B32]"
                            : "border-[#123B32]/10 bg-[#F8FAF8] text-[#66766E]"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            passed ? "text-[#15966F]" : "text-[#66766E]/60"
                          )}
                        />
                        <span className="truncate">{check.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Fiber Settlement & Receipt Row */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div
                  className={cn(
                    "rounded-xl border p-3 transition-all duration-300",
                    stage >= 4
                      ? "border-[#15966F]/40 bg-gradient-to-br from-[#123B32] to-[#15966F] text-white shadow-[0_12px_26px_-12px_rgba(21,150,111,0.65)]"
                      : "border-[#123B32]/10 bg-[#F8FAF8] text-[#66766E]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <Zap className="h-3.5 w-3.5" />
                      Reward Settled
                    </span>
                    <span className="font-mono text-[10px] opacity-85">
                      {stage >= 4 ? "Demo fixture" : "Held"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs opacity-90">
                    {stage >= 4
                      ? "Illustrative full-invoice settlement after 3/3 checks passed."
                      : "Held pending merge, CI checks, and snapshot match."}
                  </p>
                </div>

                <div
                  className={cn(
                    "rounded-xl border p-3 transition-all duration-300",
                    stage >= 5
                      ? "border-[#15966F]/35 bg-[#E9F7EF] text-[#123B32]"
                      : "border-[#123B32]/10 bg-[#F8FAF8] text-[#66766E]"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                      <ReceiptText className="h-3.5 w-3.5 text-[#15966F]" />
                      Public Receipt
                    </span>
                    <span className="font-mono text-[10px]">
                      {stage >= 5 ? "rcpt-142" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs">
                    {stage >= 5 ? (
                      <Link
                        href="/receipt/rcpt-142"
                        className="font-medium text-[#123B32] underline decoration-[#15966F]/50 underline-offset-2 hover:text-[#15966F]"
                      >
                        Inspect sample evidence receipt →
                      </Link>
                    ) : (
                      "Generated once verification & settlement conclude."
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
