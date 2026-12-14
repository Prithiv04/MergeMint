import { formatCkbFromShannons } from "@/lib/ckb";

export const DEMO_NOW = "2026-12-14T12:00:00.000Z";

export function formatUsd(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function formatBountyReward(bounty: {
  amountShannons?: string;
  displayCkb?: string;
  rewardCents: number;
}) {
  if (bounty.amountShannons) {
    return formatCkbFromShannons(bounty.amountShannons);
  }
  if (bounty.displayCkb) {
    return `${bounty.displayCkb} CKB`;
  }
  return formatUsd(bounty.rewardCents);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function shortId(value: string, head = 8, tail = 4) {
  if (value.length <= head + tail + 1) return value;
  return `${value.slice(0, head)}…${value.slice(-tail)}`;
}

export function daysUntil(iso: string) {
  const delta = Date.parse(iso) - Date.parse(DEMO_NOW);
  return Math.ceil(delta / 86_400_000);
}
