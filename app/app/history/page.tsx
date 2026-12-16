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
import { DemoBadge } from "@/components/shared/DemoBadge";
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
    dataMode,
    liveLoading,
    liveError,
    refreshLiveData,
    activity,
    resetDemoData,
  } = useDemoStore();
  const [category, setCategory] = useState<ActivityCategory | "all">("all");
  const [simulatedError, setSimulatedError] = useState(false);

  const items = useMemo(() => {
    if (category === "all") return activity;
    return activity.filter((ev) => ev.category === category);
  }, [activity, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {dataMode === "live" ? (
              <span className="inline-flex items-center rounded-full border border-[#3B82F6]/30 bg-[#3B82F6]/12 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#93C5FD]">
                LIVE TIMELINE
              </span>
            ) : (
              <DemoBadge label="DEMO TIMELINE" theme="dark" />
            )}
            <span className="font-mono text-xs text-[#9CA3AF]">
              {items.length} chronological events
            </span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#F3F4F6]">
            Activity history
          </h2>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            {dataMode === "live"
              ? "Chronological SQLite audit log across bounty state changes, GitHub verification runs, and Fiber invoice events."
              : "Chronological audit log across bounty state changes, GitHub events, verification runs, and Fiber invoice fixtures."}
          </p>
        </div>
        {dataMode === "demo" && (
          <button
            type="button"
            onClick={() => setSimulatedError((v) => !v)}
            className="self-start rounded-lg border border-white/[0.1] bg-[#191F2B] px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:border-white/[0.18] hover:text-[#F3F4F6] cursor-pointer transition-colors"
          >
            {simulatedError ? "Clear preview error" : "Preview error state"}
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setCategory(f.key)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              category === f.key
                ? "border-[#3B82F6]/35 bg-[#3B82F6]/15 text-[#93C5FD]"
                : "border-white/[0.08] bg-[#191F2B] text-[#9CA3AF] hover:border-white/[0.15] hover:text-[#F3F4F6]"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {!hydrated || (dataMode === "live" && liveLoading && activity.length === 0 && !liveError) ? (
        <AppLoadingSkeleton rows={4} />
      ) : dataMode === "live" && liveError ? (
        <AppErrorState
          title="Unable to fetch live event log"
          description={liveError}
          onRetry={() => void refreshLiveData()}
        />
      ) : dataMode === "demo" && simulatedError ? (
        <AppErrorState
          title="Unable to fetch event log"
          description="Preview of the error state when the backend event timeline cannot be queried."
          onRetry={() => setSimulatedError(false)}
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
              ? "Events are logged here whenever bounties are drafted, claimed, verified, or settled."
              : "Switch to All events or restore sample fixtures to view the timeline."
          }
          actionLabel={
            activity.length === 0
              ? dataMode === "demo"
                ? "Restore sample data"
                : "Create bounty"
              : "Show all events"
          }
          actionHref={
            activity.length === 0 && dataMode === "live"
              ? "/app/bounties/new"
              : undefined
          }
          onAction={
            activity.length === 0
              ? dataMode === "demo"
                ? resetDemoData
                : undefined
              : () => setCategory("all")
          }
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
                className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#141922] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-[#191F2B]",
                      ev.category === "payment" || ev.category === "verification"
                        ? "text-[#34D399]"
                        : "text-[#60A5FA]"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#F3F4F6]">
                        {ev.title}
                      </span>
                      <span className="rounded border border-white/[0.08] bg-[#0F131A] px-2 py-0.5 font-mono text-[10px] uppercase text-[#93C5FD]">
                        {ev.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9CA3AF]">{ev.detail}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end shrink-0">
                  <span className="font-mono text-[11px] text-[#8B949E]">
                    {formatDateTime(ev.at)}
                  </span>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "font-mono text-[11px]",
                        ev.category === "payment" || ev.category === "verification"
                          ? "text-[#34D399]"
                          : "text-[#93C5FD]"
                      )}
                    >
                      {ev.statusLabel}
                    </span>
                    {ev.bountyId && (
                      <Link
                        href={`/app/bounties/${ev.bountyId}`}
                        className="text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD]"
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
      )}
    </div>
  );
}
