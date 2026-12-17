import React from "react";
import { cn } from "@/lib/cn";
import { statusLabel, statusTone, type StatusTone } from "@/lib/status";
import type { BountyStatus } from "@/lib/types";

const darkToneClasses: Record<StatusTone, string> = {
  neutral: "border-[#222936] bg-[#181D27] text-[#929BAA]",
  blue: "border-[#6385FF]/25 bg-[#6385FF]/10 text-[#9CB3FF]",
  mint: "border-[#6385FF]/25 bg-[#6385FF]/10 text-[#9CB3FF]",
  emerald: "border-[#20C997]/25 bg-[#20C997]/10 text-[#20C997]",
  sand: "border-[#E9B65C]/25 bg-[#E9B65C]/10 text-[#E9B65C]",
  rose: "border-[#F07878]/25 bg-[#F07878]/10 text-[#F07878]",
};

const lightToneClasses: Record<StatusTone, string> = darkToneClasses;

const dotClasses: Record<StatusTone, string> = {
  neutral: "bg-[#929BAA]",
  blue: "bg-[#6385FF]",
  mint: "bg-[#6385FF]",
  emerald: "bg-[#20C997]",
  sand: "bg-[#E9B65C]",
  rose: "bg-[#F07878]",
};

export function StatusBadge({
  status,
  theme = "dark",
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
