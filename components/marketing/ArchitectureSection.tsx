"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDown, Info, Layers, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/shared/MotionPrimitives";

interface ArchNode {
  id: string;
  label: string;
  actor: string;
  explanation: string;
}

const ARCH_NODES: ArchNode[] = [
  {
    id: "maintainer",
    label: "MAINTAINER",
    actor: "GitHub Repository Owner",
    explanation:
      "Selects an open GitHub issue and specifies the fixed reward amount, deadline, required CI checks, and protected acceptance file paths.",
  },
  {
    id: "bounty-service",
    label: "MERGEMINT BOUNTY SERVICE",
    actor: "MergeMint Backend",
    explanation:
      "Persists the bounty rules, generates the backend-only payment preimage, and derives the payment hash sent to the Fiber node.",
  },
  {
    id: "hold-invoice",
    label: "FIBER HOLD INVOICE",
    actor: "Nervos Fiber Payment Channel",
    explanation:
      "Creates a single fixed-amount hold invoice tied to the payment hash. One invoice is settled or cancelled in full — never partially.",
  },
  {
    id: "payer-funds",
    label: "PAYER FUNDS INVOICE",
    actor: "Maintainer / Sponsor Node",
    explanation:
      "Routes the fixed invoice amount over Fiber channels where the recipient node holds incoming HTLCs pending preimage release or cancellation.",
  },
  {
    id: "contributor-pr",
    label: "CONTRIBUTOR SUBMITS PR",
    actor: "GitHub Contributor",
    explanation:
      "Claims the funded issue and opens a pull request targeting the repository's base branch with code and tests.",
  },
  {
    id: "github-webhooks",
    label: "GITHUB WEBHOOKS AND CI RESULTS",
    actor: "GitHub Platform Events",
    explanation:
      "Delivers pull_request merge events, merge commit SHAs, check-run statuses, and file tree digests to MergeMint.",
  },
  {
    id: "verifier",
    label: "MERGEMINT VERIFIER",
    actor: "Deterministic Evaluator",
    explanation:
      "Evaluates merge state, checks required CI jobs on the merge commit, and compares protected acceptance files against the baseline snapshot.",
  },
  {
    id: "settlement-or-cancel",
    label: "SETTLEMENT AUTHORIZED OR CANCELLATION REQUESTED",
    actor: "Backend Preimage Controller",
    explanation:
      "If all conditions pass, the backend authorizes invoice settlement using its preimage. If failure or expiry rules apply, it requests invoice cancellation.",
  },
  {
    id: "public-receipt",
    label: "PUBLIC RECEIPT",
    actor: "Auditable Evidence Record",
    explanation:
      "Publishes the bounty, issue, PR, merge commit SHA, CI results, snapshot outcome, and recorded payment state without exposing private keys or preimages.",
  },
];

export function ArchitectureSection() {
  const prefersReduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>(ARCH_NODES[6].id);

  const selected =
    ARCH_NODES.find((n) => n.id === selectedId) ?? ARCH_NODES[0];

  return (
    <section
      id="fiber"
      className="border-t border-[#222936] bg-[#10141C] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#6385FF]">
            System architecture
          </span>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-[#F5F6FA] sm:text-4xl">
            Conditional payments, powered by Fiber.
          </h2>
          <p className="mt-3 text-base text-[#929BAA]">
            Click or focus any component in the execution flow to inspect its
            exact responsibility and trust boundary.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Interactive 9-node diagram */}
          <div className="lg:col-span-7 rounded-lg border border-[#222936] bg-[#141821] p-5 sm:p-6">
            <div className="flex flex-col items-stretch">
              {ARCH_NODES.map((node, idx) => {
                const active = node.id === selectedId;
                return (
                  <React.Fragment key={node.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      onMouseEnter={() => setSelectedId(node.id)}
                      className={cn(
                        "group flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-left transition-all cursor-pointer",
                        active
                          ? "border-[#6385FF]/45 bg-[#6385FF]/12"
                          : "border-[#222936] bg-[#10141C] hover:border-[#323C4F] hover:bg-[#181D27]"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-[11px] font-semibold",
                            active
                              ? "bg-[#6385FF] text-[#090B10]"
                              : "bg-[#141821] text-[#929BAA] border border-[#222936]"
                          )}
                        >
                          {idx + 1}
                        </span>
                        <span className="font-mono text-xs font-semibold tracking-wide text-[#F5F6FA] sm:text-[13px]">
                          {node.label}
                        </span>
                      </div>
                      <span className="hidden font-mono text-[11px] text-[#929BAA] sm:inline">
                        {node.actor}
                      </span>
                    </button>

                    {idx < ARCH_NODES.length - 1 && (
                      <div
                        className="relative flex h-5 items-center justify-center"
                        aria-hidden="true"
                      >
                        <div className="h-full w-px bg-[#222936]" />
                        {!prefersReduced && (
                          <motion.span
                            animate={{ y: [-6, 6], opacity: [0.25, 1, 0.25] }}
                            transition={{
                              duration: 1.4,
                              repeat: Infinity,
                              delay: idx * 0.12,
                              ease: "easeInOut",
                            }}
                            className="absolute h-1.5 w-1.5 rounded-full bg-[#6385FF]"
                          />
                        )}
                        <ArrowDown className="absolute -bottom-0.5 h-3 w-3 text-[#929BAA]" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Detail inspector + mandatory clarification */}
          <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
            <div className="rounded-lg border border-[#222936] bg-[#141821] p-6">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#6385FF]">
                <Layers className="h-4 w-4" />
                <span>Component detail</span>
              </div>
              <div className="mt-3 font-mono text-sm font-semibold text-[#F5F6FA]">
                {selected.label}
              </div>
              <div className="mt-1 text-xs font-medium text-[#929BAA]">
                Role: {selected.actor}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#F5F6FA]/90">
                {selected.explanation}
              </p>
            </div>

            <div className="rounded-lg border border-[#222936] bg-[#141821] p-6 text-[#F5F6FA]">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#6385FF]">
                <ShieldAlert className="h-4 w-4 text-[#20C997]" />
                <span>Technical boundary</span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#929BAA]">
                MergeMint&apos;s backend evaluates GitHub evidence and controls
                settlement authorization. Fiber provides the payment-channel
                infrastructure; it does not independently verify GitHub
                contributions.
              </p>
              <div className="mt-4 flex items-start gap-2 rounded-md border border-[#222936] bg-[#10141C] p-3 text-xs text-[#929BAA]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#6385FF]" />
                <span>
                  Payment preimages remain on MergeMint&apos;s backend and are
                  never exposed to the frontend.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
