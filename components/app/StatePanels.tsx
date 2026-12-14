import React from "react";
import Link from "next/link";
import { AlertTriangle, type LucideIcon } from "lucide-react";

export function AppLoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-24 animate-pulse rounded-2xl border border-[rgba(160,200,180,0.1)] bg-[#18241F]"
        />
      ))}
    </div>
  );
}

export function AppEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
  secondaryLabel,
  onSecondary,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-8 sm:p-10 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#20B985]/25 bg-[#20B985]/10 text-[#91E7C0]">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-base font-semibold text-[#F2F7F3]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#A0ADA6]">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && actionHref && (
            <Link
              href={actionHref}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110] transition-colors hover:bg-[#91E7C0]"
            >
              {actionLabel}
            </Link>
          )}
          {actionLabel && onAction && !actionHref && (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110] transition-colors hover:bg-[#91E7C0] cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-4 py-2 text-xs font-medium text-[#F2F7F3] hover:border-[#20B985]/40 cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function AppErrorState({
  title = "Unable to reach backend service",
  description = "GitHub or Fiber RPC endpoints are not connected in this local demo workspace.",
  onRetry,
  retryLabel = "Retry with demo fixtures",
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-rose-400/25 bg-rose-400/10 p-8 text-center"
    >
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-rose-400/30 bg-rose-400/15 text-rose-300">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="mt-3.5 text-base font-semibold text-[#F2F7F3]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#A0ADA6]">
        {description}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-xl bg-[#20B985] px-4 py-2 text-xs font-semibold text-[#0C1110] transition-colors hover:bg-[#91E7C0] cursor-pointer"
        >
          {retryLabel}
        </button>
      )}
    </div>
  );
}
