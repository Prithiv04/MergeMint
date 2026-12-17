"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  CircleDollarSign,
  FilePlus2,
  GitPullRequest,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";
import { Reveal } from "@/components/shared/MotionPrimitives";

const steps = [
  {
    num: "01",
    title: "Create a bounty",
    description:
      "The maintainer selects a GitHub issue, defines the reward, deadline and acceptance requirements.",
    status: "Drafted",
    icon: FilePlus2,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#111827]">
          <span>issue: #142</span>
          <span className="rounded border border-[#6385FF]/25 bg-[#6385FF]/10 px-1.5 py-0.5 text-[10px] text-[#4F6FE8]">
            100 CKB
          </span>
        </div>
        <div className="text-[#667085]">checks: unit-tests, e2e</div>
      </div>
    ),
  },
  {
    num: "02",
    title: "Fund through Fiber",
    description: "A Fiber hold invoice is created and funded.",
    status: "Held (fixed)",
    icon: CircleDollarSign,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#111827]">
          <span>inv-hold-142</span>
          <span className="text-[#4F6FE8]">Hold active</span>
        </div>
        <div className="truncate text-[#667085]">hash: 0x7f4a…2b3c</div>
      </div>
    ),
  },
  {
    num: "03",
    title: "Claim the issue",
    description: "A contributor claims the funded opportunity.",
    status: "Claimed",
    icon: UserCheck,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#111827]">
          <span>@sokafor</span>
          <span className="text-[#4F6FE8]">Active claim</span>
        </div>
        <div className="text-[#667085]">deadline: Dec 28</div>
      </div>
    ),
  },
  {
    num: "04",
    title: "Submit a pull request",
    description: "The contributor submits a PR linked to the original issue.",
    status: "PR #158",
    icon: GitPullRequest,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#111827]">
          <span>PR #158</span>
          <span className="rounded border border-[#E5E7EB] bg-white px-1.5 py-0.5 text-[10px] text-[#111827]">
            Linked #142
          </span>
        </div>
        <div className="text-[#667085]">head: 4c92e1b7</div>
      </div>
    ),
  },
  {
    num: "05",
    title: "Verify the contribution",
    description:
      "MergeMint evaluates merged status, required CI checks on the merge commit, and protected acceptance snapshot rules.",
    status: "3/3 Passed",
    icon: ShieldCheck,
    mockup: (
      <div className="space-y-1 font-mono text-[11px]">
        <div className="flex items-center gap-1.5 text-[#111827]">
          <CheckCircle2 className="h-3 w-3 text-[#0F9F75]" />
          <span>PR merged · 9f3d41a8</span>
        </div>
        <div className="flex items-center gap-1.5 text-[#111827]">
          <CheckCircle2 className="h-3 w-3 text-[#0F9F75]" />
          <span>CI & snapshot matched</span>
        </div>
      </div>
    ),
  },
  {
    num: "06",
    title: "Settle the reward",
    description:
      "Successful verification authorizes invoice settlement through Fiber. Applicable cancellation conditions can lead to invoice cancellation.",
    status: "Authorized",
    icon: Zap,
    mockup: (
      <div className="space-y-1.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-[#111827]">
          <span>preimage release</span>
          <span className="text-[#0F9F75]">Authorized</span>
        </div>
        <div className="text-[#667085]">receipt: rcpt-142</div>
      </div>
    ),
  },
];

export function HowItWorksSection() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="border-t border-[#E5E7EB] bg-[#F7F8FA] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#6385FF]">
            Six-step lifecycle
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#111827] sm:text-4xl">
            From an open issue to a verified reward.
          </h2>
          <p className="mt-3 text-base text-[#667085]">
            Each bounty advances through explicit GitHub and Fiber milestones so
            maintainers and contributors share one deterministic record.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.num}
                initial={prefersReduced ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className="group relative flex flex-col justify-between rounded-lg border border-[#E5E7EB] bg-white p-5 transition-colors hover:border-[#D0D5DD]"
              >
                {/* Connector indicator on desktop */}
                {idx % 3 !== 2 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 -right-3 hidden h-px w-5 bg-[#E5E7EB] lg:block"
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-md border border-[#6385FF]/25 bg-[#6385FF]/10 text-[#6385FF]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#6385FF]">
                        {step.num}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] px-2 py-0.5 font-mono text-[10px] font-medium text-[#111827]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          step.num === "05" || step.num === "06"
                            ? "bg-[#20C997]"
                            : "bg-[#6385FF]"
                        }`}
                      />
                      {step.status}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-[#111827]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                    {step.description}
                  </p>
                </div>

                {/* Miniature UI mockup */}
                <div className="mt-5 rounded-md border border-[#E5E7EB] bg-[#F7F8FA] p-3">
                  {step.mockup}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
