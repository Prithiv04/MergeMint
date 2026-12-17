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
          <div className="rounded-lg border border-[#222936] bg-[#141821] px-3.5 py-2.5 shadow-xl">
            <div className="flex items-center justify-between gap-4 border-b border-[#222936] pb-1.5">
              <span className="font-mono text-[11px] font-medium text-[#F5F6FA]">
                {label}
              </span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#929BAA]">
                  {mode === "live" ? "Live SQLite" : "Demo"}
                </span>
            </div>
            <div className="mt-2 space-y-1">
              {payload.map((entry) => (
                <div
                  key={String(entry.dataKey)}
                  className="flex items-center justify-between gap-5 text-xs"
                >
                    <span className="flex items-center gap-2 text-[#929BAA]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span>{entry.name}</span>
                    </span>
                      <span className="font-mono font-semibold tabular-nums text-[#F5F6FA]">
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
              color: "#6385FF",
              fill: "url(#mmOpenedGrad)",
    },
              {
                key: "verified",
              label: "Verified",
              color: "#E9B65C",
    },
              {
                key: "settled",
              label: mode === "live" ? "Settled" : "Settled (demo)",
              color: "#20C997",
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
                  <div className="flex h-64 flex-col items-center justify-center rounded-md border border-dashed border-[#222936] bg-[#10141C] px-4 text-center">
                    <p className="text-xs font-medium text-[#F5F6FA]">
                      No activity series recorded yet
                    </p>
                      <p className="mt-1 max-w-xs text-[11px] text-[#929BAA]">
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
                      {series.map((s) => {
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
                                  ? "border-[#222936] bg-[#10141C] text-[#F5F6FA]"
                                  : "border-[#222936]/60 bg-transparent text-[#929BAA]/50 hover:text-[#929BAA]"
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
                      })}
                    </div>

                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={data}
                          margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="mmOpenedGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6385FF" stopOpacity={0.14} />
                              <stop offset="95%" stopColor="#6385FF" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="mmSettledGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#20C997" stopOpacity={0.14} />
                              <stop offset="95%" stopColor="#20C997" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            vertical={false}
                            strokeDasharray="3 3"
                            stroke="#222936"
                          />
                          <XAxis
                            dataKey="week"
                            stroke="#929BAA"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                          />
                          <YAxis
                            stroke="#929BAA"
                            fontSize={11}
                            tickLine={false}
                            axisLine={false}
                            allowDecimals={false}
                          />
                          <Tooltip
                            content={<CustomTooltip mode={mode} />}
                            cursor={{ stroke: "#323C4F", strokeWidth: 1 }}
                          />
                          {visible.opened && (
                            <Area
                              type="monotone"
                              dataKey="opened"
                              name="Opened"
                              stroke="#6385FF"
                              strokeWidth={1.85}
                              activeDot={{ r: 4, fill: "#6385FF", stroke: "#090B10" }}
                              fill="url(#mmOpenedGrad)"
                            />
                          )}
                          {visible.verified && (
                            <Area
                              type="monotone"
                              dataKey="verified"
                              name="Verified"
                              stroke="#E9B65C"
                              strokeWidth={1.85}
                              activeDot={{ r: 4, fill: "#E9B65C", stroke: "#090B10" }}
                              fill="none"
                            />
                          )}
                          {visible.settled && (
                            <Area
                              type="monotone"
                              dataKey="settled"
                              name={mode === "live" ? "Settled" : "Settled (demo)"}
                              stroke="#20C997"
                              strokeWidth={1.85}
                              activeDot={{ r: 4, fill: "#20C997", stroke: "#090B10" }}
                              fill="url(#mmSettledGrad)"
                            />
                          )}
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  );
}
