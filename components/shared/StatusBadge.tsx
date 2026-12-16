import React from "react";
import { cn } from "@/lib/cn";
import { statusLabel, statusTone, type StatusTone } from "@/lib/status";
import type { BountyStatus } from "@/lib/types";

const darkToneClasses: Record<StatusTone, string> = {
  neutral: "border-slate-200 bg-slate-100 text-slate-600",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  mint: "border-blue-200 bg-blue-50 text-blue-700",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  sand: "border-amber-200 bg-amber-50 text-amber-800",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
};

const lightToneClasses: Record<StatusTone, string> = {
  neutral: "border-slate-200 bg-slate-100 text-slate-600",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  mint: "border-blue-200 bg-blue-50 text-blue-700",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  sand: "border-amber-200 bg-amber-50 text-amber-800",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
};

const dotClasses: Record<StatusTone, string> = {
  neutral: "bg-slate-400",
  blue: "bg-blue-600",
  mint: "bg-blue-600",
  emerald: "bg-emerald-600",
  sand: "bg-amber-500",
  rose: "bg-rose-500",
};

export function StatusBadge({
  status,
  theme = "light",
  className,
}: {
  status: BountyStatus;
  theme?: "light" | "dark";
  className?: string;
}) {
  const tone = statusTone[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        theme === "dark" ? darkToneClasses[tone] : lightToneClasses[tone],
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotClasses[tone])} />
      {statusLabel[status]}
    </span>
  );
}
