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
      {/* Subtle neutral backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-10%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.06)_0%,transparent_70%)]"
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left copy */}
        <div className="lg:col-span-6">
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
          >
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
            <span>GitHub Bounties · Powered by Fiber</span>
          </motion.div>

          <motion.h1
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mt-6 text-4xl font-semibold tracking-tight text-[#0F172A] sm:text-5xl lg:text-[56px] lg:leading-[1.06]"
          >
            Fund the issue.{" "}
              <span className="text-[#2563EB]">
                Verify the merge.
              </span>{" "}
              Release the reward.
          </motion.h1>

          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg"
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
              className="group inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
            >
              <span>Launch MergeMint</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              Explore how it works
            </a>
          </motion.div>

          <motion.p
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.34 }}
            className="mt-5 text-sm text-[#64748B]"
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
            <div className="relative rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              {/* Story controls header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                  <div className="flex items-center gap-2">
                    <DemoBadge label="ILLUSTRATIVE JOURNEY" theme="light" />
                      <span className="font-mono text-xs text-[#64748B]">
                        acme/payments
                      </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!prefersReduced && (
                      <button
                        type="button"
                        onClick={() => setAutoPlay((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-[#FAFAFB] px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-100 cursor-pointer"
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
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-[#FAFAFB] px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-100 cursor-pointer"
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
                          "rounded-md border px-2 py-1.5 text-left font-mono text-[10px] font-medium transition-colors cursor-pointer",
                          active
                              ? "border-blue-300 bg-blue-50 text-[#1D4ED8]"
                              : reached
                                  ? "border-slate-200 bg-[#F8FAFC] text-[#0F172A]"
                                  : "border-slate-200/70 bg-white text-[#64748B]"
                    )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Animated progress bar + live stage caption */}
                    <div className="mt-2.5 rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-3 py-2">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-slate-200">
                        <motion.div
                          className="h-full rounded-full bg-[#2563EB]"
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
                          className="mt-2 text-xs text-[#0F172A]"
                        >
                            <span className="font-mono font-semibold text-[#2563EB]">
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
                              ? "border-slate-200 bg-[#F8FAFC]"
                              : "border-slate-200/70 bg-white opacity-60"
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                              <div className="flex items-center gap-2 font-mono text-xs text-[#64748B]">
                                <span>Issue #142</span>
                                <span>·</span>
                                <span className="text-[#2563EB]">Hold invoice active (demo)</span>
                              </div>
                                <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                                  Fix checkout timeout under retry jitter
                                </p>
                            </div>
                                <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-right">
                                  <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                                    $100.00
                                  </div>
                                    <div className="font-mono text-[10px] text-[#64748B]">
                                      inv-demo-142
                                    </div>
                                  </div>
                                </div>

                                {/* Contributor Claim Bar */}
                                <div
                                  className={cn(
                                    "mt-3 flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-all duration-300",
                                    stage >= 1
                                        ? "border-slate-200 bg-white opacity-100"
                                        : "border-dashed border-slate-300 bg-slate-50/70 opacity-60"
                                  )}
                                >
                                    <span className="flex items-center gap-2 text-[#0F172A]">
                                      <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                                      <span>
                                        {stage >= 1
                                          ? "Claimed by @sokafor"
                                          : "Waiting for contributor claim"}
                                      </span>
                                    </span>
                                      <span className="font-mono text-[11px] text-[#64748B]">
                                        {stage >= 1 ? "Claim locked" : "Open"}
                                      </span>
                                    </div>
                                </div>

                                {/* Animated SVG connector */}
                                <div className="flex items-center justify-center py-0.5" aria-hidden="true">
                                  <svg width="24" height="22" viewBox="0 0 24 22" fill="none">
                                    <path
                                      d="M12 0V20"
                                      stroke={stage >= 2 ? "#2563EB" : "#CBD5E1"}
                                      strokeWidth="2"
                                      strokeDasharray="3 3"
                                    />
                                    <circle
                                      cx="12"
                                      cy="11"
                                      r="3.2"
                                      fill={stage >= 2 ? "#2563EB" : "#CBD5E1"}
                                    />
                                  </svg>
                                </div>

                                {/* 2. PR + CI Verification Card */}
                                <div
                                  className={cn(
                                    "rounded-xl border p-3.5 transition-all duration-300",
                                    stage >= 2
                                        ? "border-slate-200 bg-white opacity-100"
                                        : "border-slate-200/70 bg-[#FAFAFB] opacity-55"
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      {stage >= 2 ? (
                      <GitMerge className="h-4 w-4 text-[#059669]" />
                                      ) : (
                      <GitPullRequest className="h-4 w-4 text-[#64748B]" />
                                      )}
                                        <span className="text-sm font-semibold text-[#0F172A]">
                                          PR #158 — Fix checkout timeout
                                        </span>
                                    </div>
                                    <span
                                      className={cn(
                                        "rounded-md px-2 py-0.5 font-mono text-[10px] font-medium",
                                        stage >= 2
                                            ? "bg-blue-50 text-blue-700"
                                            : "bg-slate-100 text-slate-600"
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
                                                ? "border-emerald-200 bg-emerald-50/70 text-[#0F172A]"
                                                : "border-slate-200 bg-[#FAFAFB] text-[#64748B]"
                                          )}
                                        >
                                          <Icon
                                            className={cn(
                                              "h-3.5 w-3.5 shrink-0",
                            passed ? "text-[#059669]" : "text-slate-400"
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
                                          ? "border-emerald-200 bg-emerald-50/70 text-slate-900"
                                          : "border-slate-200 bg-[#F8FAFC] text-slate-600"
                                    )}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                                        <Zap
                                          className={cn(
                                            "h-3.5 w-3.5",
                                            stage >= 4 ? "text-[#059669]" : "text-slate-400"
                                          )}
                                        />
                                        Reward Settled
                                      </span>
                                        <span className={cn("font-mono text-[10px]", stage >= 4 ? "text-emerald-700" : "text-slate-500")}>
                                          {stage >= 4 ? "Demo fixture" : "Held"}
                                        </span>
                                    </div>
                                    <p className="mt-1.5 text-xs text-slate-600">
                                      {stage >= 4
                                        ? "Illustrative full-invoice settlement after 3/3 checks passed."
                                        : "Held pending merge, CI checks, and snapshot match."}
                                    </p>
                                  </div>

                                  <div
                                    className={cn(
                                      "rounded-xl border p-3 transition-all duration-300",
                                      stage >= 5
                                          ? "border-blue-200 bg-blue-50/60 text-[#0F172A]"
                                          : "border-slate-200 bg-[#FAFAFB] text-[#64748B]"
                                    )}
                                  >
                                    <div className="flex items-center justify-between">
                                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                                        <ReceiptText
                                          className={cn(
                                            "h-3.5 w-3.5",
                                            stage >= 5 ? "text-[#2563EB]" : "text-slate-400"
                                          )}
                                        />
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
                                          className="font-medium text-[#2563EB] underline decoration-blue-300 underline-offset-2 hover:text-[#1D4ED8]"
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
