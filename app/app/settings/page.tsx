"use client";

import React, { useState } from "react";
import {
  Bell,
  CheckCircle2,
  GitBranch,
  Loader2,
  Lock,
  LogOut,
  Palette,
  RotateCcw,
  ShieldCheck,
  User,
  WifiOff,
} from "lucide-react";
import { useDemoStore } from "@/hooks/use-demo-store";
import { DemoBadge } from "@/components/shared/DemoBadge";

export default function SettingsPage() {
  const {
    settings,
    updateSettings,
    workspaces,
    integrations,
    authUser,
    githubConnected,
    oauthConfigured,
    disconnectGitHub,
    resetDemoData,
  } = useDemoStore();
  const [savedNotice, setSavedNotice] = useState(false);
  const [ghBusy, setGhBusy] = useState(false);
  const [ghError, setGhError] = useState<string | null>(null);

  const flashSaved = () => {
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <DemoBadge label="LOCAL SETTINGS" theme="light" />
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved locally
              </span>
            )}
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            Workspace settings
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Preferences persist in local demo state. Live GitHub OAuth and Fiber
            node credentials are managed strictly on the server.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            flashSaved();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs hover:border-slate-300 hover:bg-slate-50 cursor-pointer transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset demo data</span>
        </button>
      </div>

      {/* 1. Profile & 2. Workspace */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <User className="h-4 w-4 text-[#2563EB]" />
            <span>Profile</span>
          </div>
          <div>
            <label className="block text-xs text-slate-500">
              Demo display name
            </label>
            <input
              type="text"
              value={settings.displayName}
              onChange={(e) => {
                updateSettings({ displayName: e.target.value });
                flashSaved();
              }}
              className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <GitBranch className="h-4 w-4 text-[#2563EB]" />
            <span>Workspace</span>
          </div>
          <div>
            <label className="block text-xs text-slate-500">
              Active repository scope
            </label>
            <select
              value={settings.workspaceId}
              onChange={(e) => {
                updateSettings({ workspaceId: e.target.value });
                flashSaved();
              }}
              className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none cursor-pointer"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>

      {/* 3. GitHub connection & 4. Fiber network */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <GitBranch className="h-4 w-4 text-[#2563EB]" />
              <span>GitHub connection</span>
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                githubConnected
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {githubConnected ? "GitHub Connected" : "Disconnected"}
            </span>
          </div>

          {githubConnected && authUser ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 text-xs">
              <div className="font-medium text-slate-900">
                Signed in as{" "}
                <span className="font-mono text-emerald-700">
                  @{authUser.handle}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-slate-600">
                Encrypted OAuth token stored server-side with <code className="font-mono">repo</code> scope.
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-600">
              {oauthConfigured
                ? "Connect your GitHub account to browse accessible repositories, import open issues, and perform live bounty actions."
                : "GitHub OAuth is not configured on the server yet (missing GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, or 32+ char SESSION_SECRET)."}
            </p>
          )}

          {integrations?.github.detail && (
            <p className="text-[11px] text-slate-400">
              App / Webhooks: {integrations.github.detail}
            </p>
          )}

          {ghError && (
            <p className="text-xs text-rose-700">{ghError}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {githubConnected || authUser ? (
              <button
                type="button"
                disabled={ghBusy}
                onClick={async () => {
                  setGhBusy(true);
                  setGhError(null);
                  const res = await disconnectGitHub();
                  if (!res.ok) {
                    setGhError(res.error ?? "Failed to disconnect GitHub.");
                  }
                  setGhBusy(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 cursor-pointer transition-colors"
              >
                {ghBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogOut className="h-3.5 w-3.5" />
                )}
                <span>Disconnect GitHub</span>
              </button>
            ) : (
              <a
                href="/api/auth/github"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Connect GitHub</span>
              </a>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {(() => {
            const fiber = integrations?.fiber;
            const isFiberError =
              fiber?.state === "disconnected" &&
              (fiber.detail?.toLowerCase().includes("unreachable") ||
                fiber.detail?.toLowerCase().includes("rejected") ||
                fiber.detail?.toLowerCase().includes("error"));

            return (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <WifiOff className="h-4 w-4 text-slate-500" />
                    <span>Fiber network</span>
                  </div>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${
                      fiber?.state === "connected"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : isFiberError
                          ? "border-rose-200 bg-rose-50 text-rose-700"
                          : fiber?.state === "not_configured" || !fiber
                            ? "border-slate-200 bg-slate-100 text-slate-600"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {fiber?.state === "connected"
                      ? "Connected (Testnet)"
                      : isFiberError
                        ? "Error"
                        : fiber?.state === "not_configured" || !fiber
                          ? "Not configured"
                          : "Offline"}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {fiber?.detail ??
                    "No Fiber node RPC is connected. Mainnet is not supported or tested."}
                </p>
              </>
            );
          })()}
          <div>
            <label className="block text-xs text-slate-500">
              Planned backend RPC endpoint (saved locally only)
            </label>
            <input
              type="text"
              value={settings.fiberEndpoint}
              onChange={(e) => {
                updateSettings({ fiberEndpoint: e.target.value });
                flashSaved();
              }}
              placeholder="Not configured"
              className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </section>
      </div>

      {/* 5. Verification policies */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
          <span>Verification policies</span>
        </div>
        <textarea
          rows={3}
          value={settings.policyNote}
          onChange={(e) => {
            updateSettings({ policyNote: e.target.value });
            flashSaved();
          }}
          className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
        />
      </section>

      {/* 6. Notifications & 7. Theme & 8. Security */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Bell className="h-4 w-4 text-[#2563EB]" />
            <span>Notifications</span>
          </div>
          {[
            { key: "notifyFunding", label: "Funding updates" },
            { key: "notifyVerification", label: "Verification checks" },
            { key: "notifySettlement", label: "Settlement notices" },
          ].map((item) => {
            const k = item.key as
              | "notifyFunding"
              | "notifyVerification"
              | "notifySettlement";
            return (
              <label
                key={item.key}
                className="flex items-center justify-between text-xs text-slate-600 cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[k]}
                  onChange={(e) => {
                    updateSettings({ [k]: e.target.checked });
                    flashSaved();
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
            );
          })}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Palette className="h-4 w-4 text-[#2563EB]" />
            <span>Theme</span>
          </div>
          <p className="text-xs text-slate-600">
            Workspace and public pages share MergeMint&apos;s unified light
            fintech interface (#FFFFFF / #F8FAFC) with crisp charcoal
            typography.
          </p>
          <label className="flex items-center justify-between text-xs text-slate-600 cursor-pointer">
            <span>Prefer reduced motion</span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => {
                updateSettings({ reducedMotion: e.target.checked });
                flashSaved();
              }}
              className="accent-[#2563EB]"
            />
          </label>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Lock className="h-4 w-4 text-[#2563EB]" />
            <span>Security</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Payment preimages and GitHub credentials are never stored or
            exposed in frontend code. This browser only holds non-sensitive
            demo fixtures.
          </p>
        </section>
      </div>
    </div>
  );
}
