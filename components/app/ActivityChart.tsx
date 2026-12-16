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
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-md">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-1.5">
        <span className="font-mono text-[11px] font-medium text-slate-900">
          {label}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400">
          {mode === "live" ? "Live SQLite" : "Demo"}
        </span>
      </div>
      <div className="mt-2 space-y-1">
        {payload.map((entry) => (
          <div
            key={String(entry.dataKey)}
            className="flex items-center justify-between gap-5 text-xs"
          >
            <span className="flex items-center gap-2 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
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
      color: "#2563EB",
      fill: "url(#mmOpenedGrad)",
    },
    {
      key: "verified",
      label: "Verified",
      color: "#6366F1",
    },
    {
      key: "settled",
      label: mode === "live" ? "Settled" : "Settled (demo)",
      color: "#059669",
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
      <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 text-center">
        <p className="text-xs font-medium text-slate-900">
          No activity series recorded yet
        </p>
        <p className="mt-1 max-w-xs text-[11px] text-slate-500">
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
                  ? "border-slate-200 bg-white text-slate-900 shadow-2xs"
                  : "border-slate-200/70 bg-slate-50 text-slate-400 hover:text-slate-600"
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
                <stop offset="5%" stopColor="#2563EB" stopOpacity={0.14} />
                <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="mmSettledGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#059669" stopOpacity={0.16} />
                <stop offset="95%" stopColor="#059669" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke="#E2E8F0"
            />
            <XAxis
              dataKey="week"
              stroke="#64748B"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#64748B"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              content={<CustomTooltip mode={mode} />}
              cursor={{ stroke: "#CBD5E1", strokeWidth: 1 }}
            />
            {visible.opened && (
              <Area
                type="monotone"
                dataKey="opened"
                name="Opened"
                stroke="#2563EB"
                strokeWidth={1.85}
                activeDot={{ r: 4, fill: "#2563EB", stroke: "#FFFFFF" }}
                fill="url(#mmOpenedGrad)"
              />
            )}
            {visible.verified && (
              <Area
                type="monotone"
                dataKey="verified"
                name="Verified"
                stroke="#6366F1"
                strokeWidth={1.85}
                activeDot={{ r: 4, fill: "#6366F1", stroke: "#FFFFFF" }}
                fill="none"
              />
            )}
            {visible.settled && (
              <Area
                type="monotone"
                dataKey="settled"
                name={mode === "live" ? "Settled" : "Settled (demo)"}
                stroke="#059669"
                strokeWidth={1.85}
                activeDot={{ r: 4, fill: "#059669", stroke: "#FFFFFF" }}
                fill="url(#mmSettledGrad)"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
