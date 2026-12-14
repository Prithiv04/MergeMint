import React from "react";

const items = [
  "FUNDED ISSUES",
  "VERIFIED CONTRIBUTIONS",
  "PASSED CI CHECKS",
  "FIBER SETTLEMENT",
  "PUBLIC EVIDENCE",
];

export function BrandTicker() {
  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div className="border-y border-[#123B32]/10 bg-[#EEF6F0] py-4 overflow-hidden">
      <div className="mm-marquee-track items-center gap-8">
        {repeated.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center gap-8 shrink-0">
            <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[#123B32]/85">
              {label}
            </span>
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#15966F]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
