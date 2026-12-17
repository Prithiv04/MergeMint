"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CircleDollarSign,
  FolderGit2,
  GitPullRequest,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useDemoStore } from "@/hooks/use-demo-store";
import { formatDateTime } from "@/lib/format";
import type { ActivityCategory } from "@/lib/types";
import {
  AppEmptyState,
  AppErrorState,
  AppLoadingSkeleton,
} from "@/components/app/StatePanels";

const filters: { key: ActivityCategory | "all"; label: string }[] = [
  { key: "all", label: "All events" },
  { key: "bounty", label: "Bounty events" },
  { key: "github", label: "GitHub events" },
  { key: "verification", label: "Verification events" },
  { key: "payment", label: "Payment events" },
];

export default function ActivityHistoryPage() {
  const {
    hydrated,
    liveLoading,
    liveError,
    refreshLiveData,
    activity,
  } = useDemoStore();
  const [category, setCategory] = useState<ActivityCategory | "all">("all");

  const items = useMemo(() => {
    if (category === "all") return activity;
    return activity.filter((ev) => ev.category === category);
  }, [activity, category]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#929BAA]">
          Chronological audit log across bounty state transitions, GitHub verification runs, and Fiber invoice events.{" "}
          <span className="font-mono text-xs text-[#F5F6FA]">
            ({items.length} events)
          </span>
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setCategory(f.key)}
            className={cn(
              "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              category === f.key
                ? "border-[#6385FF]/35 bg-[#6385FF]/12 text-[#9CB3FF]"
                : "border-[#222936] bg-[#141821] text-[#929BAA] hover:border-[#323C4F] hover:text-[#F5F6FA]"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

    {!hydrated || (liveLoading && activity.length === 0 && !liveError) ? (
      <AppLoadingSkeleton rows={4} />
    ) : liveError ? (
      <AppErrorState
        title="Unable to fetch activity log"
        description={liveError}
        onRetry={() => void refreshLiveData()}
      />
    ) : items.length === 0 ? (
      <AppEmptyState
        icon={Activity}
        title={
          activity.length === 0
            ? "No activity events yet"
            : "No events in this category"
        }
        description={
          activity.length === 0
            ? "Events are recorded here whenever bounties are drafted, claimed, verified, or settled."
            : "Switch to All events to inspect the full timeline."
        }
        actionLabel={
          activity.length === 0 ? "New Bounty" : "Show all events"
        }
        actionHref={activity.length === 0 ? "/app/bounties/new" : undefined}
        onAction={activity.length === 0 ? undefined : () => setCategory("all")}
      />
    ) : (
      <div className="space-y-3">
        {items.map((ev) => {
          const Icon =
            ev.category === "verification"
              ? ShieldCheck
              : ev.category === "github"
                ? GitPullRequest
                : ev.category === "payment"
                  ? CircleDollarSign
                  : ev.category === "bounty"
                    ? FolderGit2
                    : Activity;

          return (
            <div
              key={ev.id}
              className="flex flex-col gap-3 rounded-lg border border-[#222936] bg-[#141821] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#222936] bg-[#10141C]",
                    ev.category === "payment" || ev.category === "verification"
                      ? "text-[#20C997]"
                      : "text-[#6385FF]"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#F5F6FA]">
                      {ev.title}
                    </span>
                    <span className="rounded border border-[#222936] bg-[#10141C] px-2 py-0.5 font-mono text-[10px] uppercase text-[#9CB3FF]">
                      {ev.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#929BAA]">{ev.detail}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end shrink-0">
                <span className="font-mono text-[11px] text-[#929BAA]">
                  {formatDateTime(ev.at)}
                </span>
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "font-mono text-[11px]",
                      ev.category === "payment" || ev.category === "verification"
                        ? "text-[#20C997]"
                        : "text-[#9CB3FF]"
                    )}
                  >
                    {ev.statusLabel}
                  </span>
                  {ev.bountyId && (
                    <Link
                      href={`/app/bounties/${ev.bountyId}`}
                      className="text-xs font-medium text-[#6385FF] hover:text-[#7A98FF]"
                    >
                      Inspect →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    )
  }
    </div >
                );
}
