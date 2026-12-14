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
          ? "border-[#91E7C0]/20 bg-[#91E7C0]/[0.08] text-[#91E7C0]"
          : "border-[#123B32]/15 bg-[#E8DDBB]/55 text-[#123B32]",
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          theme === "dark" ? "bg-[#91E7C0]" : "bg-[#15966F]"
        )}
      />
      {label}
    </span>
  );
}
