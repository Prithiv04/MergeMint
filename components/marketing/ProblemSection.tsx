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
    <section className="py-20 sm:py-24 bg-[#F8FAFC]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-5">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#2563EB]">
              Why bounties break down
            </span>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Good contributions deserve reliable rewards.
            </h2>
            <ul className="mt-6 space-y-3.5">
              {painPoints.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-sm leading-relaxed text-slate-600 sm:text-base"
                >
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-blue-50 text-[#2563EB]">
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
              <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <FileWarning className="h-4 w-4 text-amber-600" />
                    Traditional workflow
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-amber-800">
                    <Clock className="h-3 w-3" />
                    Disconnected
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  {traditionalSteps.map((step, i) => (
                    <React.Fragment key={step}>
                      <div className="flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-center text-xs font-medium text-slate-600">
                        {step}
                      </div>
                      {i < traditionalSteps.length - 1 && (
                        <ArrowRight className="mx-auto h-4 w-4 shrink-0 rotate-90 text-slate-400 sm:rotate-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                  Payout happens out-of-band without a shared audit trail linking merge commit, CI checks, and invoice state.
                </p>
              </div>

              {/* MergeMint workflow */}
              <div className="rounded-xl border border-blue-200/80 bg-white p-5 text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-[#059669]" />
                    MergeMint workflow
                  </span>
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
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
                        className="flex-1 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2.5 text-center text-xs font-semibold text-slate-900"
                      >
                        {step}
                      </motion.div>
                      {i < mergemintSteps.length - 1 && (
                        <ArrowRight className="mx-auto h-4 w-4 shrink-0 rotate-90 text-[#2563EB] sm:rotate-0" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-600">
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
