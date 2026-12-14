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

const SERIES: SeriesConfig[] = [
  {
    key: "opened",
    label: "Opened",
    color: "#91E7C0",
    fill: "url(#mmOpenedGrad)",
  },
  {
    key: "verified",
    label: "Verified",
    color: "#50D29E",
  },
  {
    key: "settled",
    label: "Settled (demo)",
    color: "#20B985",
    fill: "url(#mmSettledGrad)",
  },
];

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
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-[rgba(160,200,180,0.22)] bg-[#101917]/95 px-3.5 py-2.5 shadow-xl backdrop-blur-xs">
      <div className="flex items-center justify-between gap-4 border-b border-[rgba(160,200,180,0.12)] pb-1.5">
        <span className="font-mono text-[11px] font-semibold text-[#91E7C0]">
          Week of {label}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-wider text-[#A0ADA6]">
          Demo
        </span>
      </div>
      <div className="mt-2 space-y-1">
        {payload.map((entry) => (
          <div
            key={String(entry.dataKey)}
            className="flex items-center justify-between gap-5 text-xs"
          >
            <span className="flex items-center gap-2 text-[#A0ADA6]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.name}</span>
            </span>
            <span className="font-mono font-semibold text-[#F2F7F3]">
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
}: {
  data: ActivityPoint[];
  empty?: boolean;
}) {
  const [visible, setVisible] = useState<Record<SeriesConfig["key"], boolean>>({
    opened: true,
    verified: true,
    settled: true,
  });

  const toggleSeries = (key: SeriesConfig["key"]) => {
    setVisible((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      if (!next.opened && !next.verified && !next.settled) return prev;
      return next;
    });
  };

  if (empty || data.length === 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[rgba(160,200,180,0.16)] bg-[#151F1B]/60 px-4 text-center">
        <p className="text-xs font-semibold text-[#F2F7F3]">
          No activity series recorded yet
        </p>
        <p className="mt-1 max-w-xs text-[11px] text-[#A0ADA6]">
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
        {SERIES.map((s) => {
          const on = visible[s.key];
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => toggleSeries(s.key)}
              aria-pressed={on}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                on
                  ? "border-[rgba(160,200,180,0.22)] bg-[#151F1B] text-[#F2F7F3]"
                  : "border-[rgba(160,200,180,0.08)] bg-[#101917] text-[#A0ADA6]/55"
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
                <stop offset="5%" stopColor="#91E7C0" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#91E7C0" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="mmSettledGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#20B985" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#20B985" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(160, 200, 180, 0.1)"
            />
            <XAxis
              dataKey="week"
              stroke="#A0ADA6"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#A0ADA6"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ stroke: "rgba(145, 231, 192, 0.28)", strokeWidth: 1 }}
            />
            {visible.opened && (
              <Area
                type="monotone"
                dataKey="opened"
                name="Opened"
                stroke="#91E7C0"
                strokeWidth={2}
                activeDot={{ r: 4, fill: "#91E7C0", stroke: "#0C1110" }}
                fill="url(#mmOpenedGrad)"
              />
            )}
            {visible.verified && (
              <Area
                type="monotone"
                dataKey="verified"
                name="Verified"
                stroke="#50D29E"
                strokeWidth={2}
                activeDot={{ r: 4, fill: "#50D29E", stroke: "#0C1110" }}
                fill="none"
              />
            )}
            {visible.settled && (
              <Area
                type="monotone"
                dataKey="settled"
                name="Settled (demo)"
                stroke="#20B985"
                strokeWidth={2}
                activeDot={{ r: 4, fill: "#20B985", stroke: "#0C1110" }}
                fill="url(#mmSettledGrad)"
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
