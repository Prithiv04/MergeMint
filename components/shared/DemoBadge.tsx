import React from "react";
import { cn } from "@/lib/cn";

export function DemoBadge({
  label = "DEMO DATA",
  theme = "dark",
  className,
}: {
  label?: string;
  theme?: "light" | "dark";
  className?: string;
}) {
  return (
    <span
      title="Illustrative sample data. Not connected to live GitHub webhooks or a Fiber node."
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider whitespace-nowrap",
        theme === "dark"
          ? "border-[#222936] bg-[#181D27] text-[#929BAA]"
          : "border-[#222936] bg-[#181D27] text-[#929BAA]",
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#929BAA]" />
      {label}
    </span>
  );
}
