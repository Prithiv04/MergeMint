"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileWarning,
  ShieldCheck,
} from "lucide-react";
import { Reveal } from "@/components/shared/MotionPrimitives";

const painPoints = [
  "Maintainers need a reliable way to attach funding to issues.",
  "Contributors want confidence that funded rewards are real.",
  "Payment and contribution verification are often disconnected.",
  "Acceptance conditions can be unclear.",
  "Teams need evidence of what was delivered and why a reward was released.",
];

const traditionalSteps = [
  "Issue",
  "Contribution",
  "Manual confirmation",
  "Manual payment",
];

const mergemintSteps = [
  "Funded issue",
  "Pull request",
  "Verified CI",
  "Conditional settlement",
];

export function ProblemSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="py-20 sm:py-24 bg-[#090B10]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#6385FF]">
              Why bounties break down
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#F5F6FA] sm:text-4xl">
              Good contributions deserve reliable rewards.
            </h2>
            <ul className="mt-6 space-y-3.5">
              {painPoints.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm leading-relaxed text-[#929BAA] sm:text-base"
                >
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 text-[#6385FF]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="space-y-5">
              {/* Traditional workflow */}
              <div className="rounded-lg border border-[#222936] bg-[#141821] p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#929BAA]">
                    <FileWarning className="h-4 w-4 text-[#E9B65C]" />
                    Traditional workflow
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#E9B65C]/25 bg-[#E9B65C]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#E9B65C]">
                    <Clock className="h-3 w-3" />
                    Disconnected
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  {traditionalSteps.map((step, i) => (
                    <React.Fragment key={step}>
                      <div className="flex-1 rounded-md border border-[#222936] bg-[#10141C] px-3 py-2.5 text-center text-xs font-medium text-[#929BAA]">
                        {step}
                      </div>
                      {i < traditionalSteps.length - 1 && (
                        <ArrowRight className="mx-auto h-4 w-4 shrink-0 rotate-90 text-[#929BAA]/50 sm:rotate-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-[#929BAA]">
                  <AlertCircle className="h-3.5 w-3.5 text-[#E9B65C] shrink-0" />
                  Payout happens out-of-band without a shared audit trail linking merge commit, CI checks, and invoice state.
                </p>
              </div>

              {/* MergeMint workflow */}
              <div className="rounded-lg border border-[#6385FF]/30 bg-[#141821] p-5 text-[#F5F6FA] sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F6FA]">
                    <ShieldCheck className="h-4 w-4 text-[#20C997]" />
                    MergeMint workflow
                  </span>
                  <span className="rounded-md border border-[#20C997]/25 bg-[#20C997]/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#20C997]">
                    Verifiable pipeline
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  {mergemintSteps.map((step, i) => (
                    <React.Fragment key={step}>
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.08, duration: 0.4 }}
                        className="flex-1 rounded-md border border-[#6385FF]/30 bg-[#10141C] px-3 py-2.5 text-center text-xs font-semibold text-[#F5F6FA]"
                      >
                        {step}
                      </motion.div>
                      {i < mergemintSteps.length - 1 && (
                        <ArrowRight className="mx-auto h-4 w-4 shrink-0 rotate-90 text-[#6385FF] sm:rotate-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <p className="mt-3 text-xs text-[#929BAA]">
                  Every bounty pairs a Fiber hold invoice with explicit GitHub merge, CI, and acceptance-snapshot criteria, producing a public evidence receipt.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
