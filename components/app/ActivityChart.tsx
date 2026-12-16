"use client";

import React, { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/cn";
import type { ActivityPoint } from "@/lib/types";

interface SeriesConfig {
  key: "opened" | "verified" | "settled";
  label: string;
  color: string;
  fill?: string;
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

function CustomTooltip({
  active,
  payload,
  label,
  mode,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
  mode: "live" | "demo";
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
          <div className="rounded-lg border border-white/[0.12] bg-[#0F131A]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xs">
            <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-1.5">
              <span className="font-mono text-[11px] font-medium text-[#F3F4F6]">
                {label}
              </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#8B949E]">
                  {mode === "live" ? "Live SQLite" : "Demo"}
                </span>
            </div>
            <div className="mt-2 space-y-1">
              {payload.map((entry) => (
                <div
                  key={String(entry.dataKey)}
                  className="flex items-center justify-between gap-5 text-xs"
                >
                    <span className="flex items-center gap-2 text-[#9CA3AF]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span>{entry.name}</span>
                    </span>
                      <span className="font-mono font-semibold tabular-nums text-[#F3F4F6]">
                        {entry.value ?? 0}
                      </span>
                    </div>
        ))}
                </div>
    </div>
            );
}

            export function ActivityChart({
              data,
              empty = false,
              mode = "demo",
}: {
              data: ActivityPoint[];
            empty?: boolean;
            mode?: "live" | "demo";
}) {
  const [visible, setVisible] = useState<Record<SeriesConfig["key"], boolean>>({
              opened: true,
              verified: true,
              settled: true,
  });

              const series: SeriesConfig[] = [
              {
                key: "opened",
              label: "Opened",
              color: "#60A5FA",
              fill: "url(#mmOpenedGrad)",
    },
              {
                key: "verified",
              label: "Verified",
              color: "#A5B4FC",
    },
              {
                key: "settled",
              label: mode === "live" ? "Settled" : "Settled (demo)",
              color: "#10B981",
              fill: "url(#mmSettledGrad)",
    },
              ];

  const toggleSeries = (key: SeriesConfig["key"]) => {
                setVisible((prev) => {
                  const next = { ...prev, [key]: !prev[key] };
                  if (!next.opened && !next.verified && !next.settled) return prev;
                  return next;
                });
  };

              if (empty || data.length === 0) {
    return (
                  <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0F131A] px-4 text-center">
                    <p className="text-xs font-medium text-[#F3F4F6]">
                      No activity series recorded yet
                    </p>
                      <p className="mt-1 max-w-xs text-[11px] text-[#8B949E]">
                        Weekly opened, verified, and settled counts appear here once bounties
                        enter the workspace.
                      </p>
                  </div>
                  );
  }

                  return (
                  <div className="space-y-3">
                    {/* Interactive legend */}
                    <div className="flex flex-wrap items-center gap-2">
                        {
                          series.map((s) => {
                            const on = visible[s.key];
                            return (
                              <button
                                key={s.key}
                                type="button"
                                onClick={() => toggleSeries(s.key)}
                                aria-pressed={on}
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                                  on
                                      ? "border-white/[0.12] bg-[#191F2B] text-[#F3F4F6]"
                                      : "border-white/[0.06] bg-[#0F131A] text-[#8B949E]/60 hover:text-[#9CA3AF]"
                                )}
                              >
                                <span
                                  className="h-2 w-2 rounded-full transition-opacity"
                                  style={{
                                    backgroundColor: s.color,
                                    opacity: on ? 1 : 0.35,
                                  }}
                                />
                                <span>{s.label}</span>
                              </button>
                            );
                          })
                        }
      </div>

                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={data}
                          margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="mmOpenedGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.18} />
                              <stop offset="95%" stopColor="#60A5FA" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="mmSettledGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            vertical={false}
                            strokeDasharray="3 3"
                            stroke="rgba(148, 163, 184, 0.1)"
                          />
                          <XAxis
                            dataKey="week"
                            stroke="#8B949E"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            stroke="#8B949E"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                            allowDecimals={false}
                          />
                          <Tooltip
                            content={<CustomTooltip mode={mode} />}
                            cursor={{ stroke: "rgba(148, 163, 184, 0.24)", strokeWidth: 1 }}
                          />
                          {visible.opened && (
                            <Area
                              type="monotone"
                              dataKey="opened"
                              name="Opened"
                              stroke="#60A5FA"
                              strokeWidth={1.85}
                              activeDot={{ r: 4, fill: "#60A5FA", stroke: "#0A0D12" }}
                              fill="url(#mmOpenedGrad)"
                            />
                          )}
                          {visible.verified && (
                            <Area
                              type="monotone"
                              dataKey="verified"
                              name="Verified"
                              stroke="#A5B4FC"
                              strokeWidth={1.85}
                              activeDot={{ r: 4, fill: "#A5B4FC", stroke: "#0A0D12" }}
                              fill="none"
                            />
                          )}
                          {visible.settled && (
                            <Area
                              type="monotone"
                              dataKey="settled"
                              name={mode === "live" ? "Settled" : "Settled (demo)"}
                              stroke="#10B981"
                              strokeWidth={1.85}
                              activeDot={{ r: 4, fill: "#10B981", stroke: "#0A0D12" }}
                              fill="url(#mmSettledGrad)"
                            />
                          )}
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  );
}
