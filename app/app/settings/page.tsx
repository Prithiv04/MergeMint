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
            <DemoBadge label="LOCAL SETTINGS" theme="dark" />
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs text-[#91E7C0]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved locally
              </span>
            )}
          </div>
          <h2 className="mt-2 text-2xl font-semibold text-[#F2F7F3]">
            Workspace settings
          </h2>
          <p className="mt-1 text-sm text-[#A0ADA6]">
            Preferences persist in local demo state. Live GitHub OAuth and Fiber
            node credentials are not connected in this preview.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoData();
            flashSaved();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-3.5 py-2 text-xs font-medium text-[#F2F7F3] hover:border-[#20B985]/40 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset demo data</span>
        </button>
      </div>

      {/* 1. Profile & 2. Workspace */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
            <User className="h-4 w-4 text-[#20B985]" />
            <span>Profile</span>
          </div>
          <div>
            <label className="block text-xs text-[#A0ADA6]">
              Demo display name
            </label>
            <input
              type="text"
              value={settings.displayName}
              onChange={(e) => {
                updateSettings({ displayName: e.target.value });
                flashSaved();
              }}
              className="mt-1.5 h-9 w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-3 text-xs text-[#F2F7F3] focus:border-[#20B985] focus:outline-none"
            />
          </div>
        </section>

        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
            <GitBranch className="h-4 w-4 text-[#20B985]" />
            <span>Workspace</span>
          </div>
          <div>
            <label className="block text-xs text-[#A0ADA6]">
              Active repository scope
            </label>
            <select
              value={settings.workspaceId}
              onChange={(e) => {
                updateSettings({ workspaceId: e.target.value });
                flashSaved();
              }}
              className="mt-1.5 h-9 w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-3 text-xs text-[#F2F7F3] focus:border-[#20B985] focus:outline-none cursor-pointer"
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
        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
              <GitBranch className="h-4 w-4 text-[#20B985]" />
              <span>GitHub connection</span>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                githubConnected
                  ? "border-[#20B985]/35 bg-[#20B985]/15 text-[#91E7C0]"
                  : "border-amber-300/25 bg-amber-300/10 text-amber-200"
              }`}
            >
              {githubConnected ? "GitHub Connected" : "Disconnected"}
            </span>
          </div>

          {githubConnected && authUser ? (
            <div className="rounded-xl border border-[#20B985]/25 bg-[#151F1B] px-3 py-2.5 text-xs">
              <div className="font-medium text-[#F2F7F3]">
                Signed in as{" "}
                <span className="font-mono text-[#91E7C0]">
                  @{authUser.handle}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#A0ADA6]">
                Encrypted OAuth token stored server-side with <code className="font-mono">repo</code> scope.
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[#A0ADA6]">
              {oauthConfigured
                ? "Connect your GitHub account to browse accessible repositories, import open issues, and perform live bounty actions."
                : "GitHub OAuth is not configured on the server yet (missing GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, or 32+ char SESSION_SECRET)."}
            </p>
          )}

          {integrations?.github.detail && (
            <p className="text-[11px] text-[#64756D]">
              App / Webhooks: {integrations.github.detail}
            </p>
          )}

          {ghError && (
            <p className="text-xs text-rose-300">{ghError}</p>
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/25 bg-rose-400/10 px-3.5 py-2 text-xs font-medium text-rose-200 hover:bg-rose-400/20 disabled:opacity-50 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#20B985] px-3.5 py-2 text-xs font-semibold text-[#0C1110] hover:bg-[#91E7C0]"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>Connect GitHub</span>
              </a>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
              <WifiOff className="h-4 w-4 text-amber-300" />
              <span>Fiber network</span>
            </div>
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                integrations?.fiber.state === "connected"
                  ? "border-[#20B985]/35 bg-[#20B985]/15 text-[#91E7C0]"
                  : "border-amber-300/25 bg-amber-300/10 text-amber-200"
              }`}
            >
              {integrations?.fiber.state === "connected"
                ? "Connected (Testnet)"
                : "Offline (Demo)"}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-[#A0ADA6]">
            {integrations?.fiber.detail ??
              "No Fiber node RPC is connected. Mainnet is not supported or tested."}
          </p>
          <div>
            <label className="block text-xs text-[#A0ADA6]">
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
              className="mt-1.5 h-9 w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] px-3 font-mono text-xs text-[#F2F7F3] focus:border-[#20B985] focus:outline-none"
            />
          </div>
        </section>
      </div>

      {/* 5. Verification policies */}
      <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
          <ShieldCheck className="h-4 w-4 text-[#20B985]" />
          <span>Verification policies</span>
        </div>
        <textarea
          rows={3}
          value={settings.policyNote}
          onChange={(e) => {
            updateSettings({ policyNote: e.target.value });
            flashSaved();
          }}
          className="w-full rounded-xl border border-[rgba(160,200,180,0.16)] bg-[#151F1B] p-3 text-xs text-[#F2F7F3] focus:border-[#20B985] focus:outline-none"
        />
      </section>

      {/* 6. Notifications & 7. Theme & 8. Security */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
            <Bell className="h-4 w-4 text-[#20B985]" />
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
                className="flex items-center justify-between text-xs text-[#A0ADA6] cursor-pointer"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={settings[k]}
                  onChange={(e) => {
                    updateSettings({ [k]: e.target.checked });
                    flashSaved();
                  }}
                  className="accent-[#20B985]"
                />
              </label>
            );
          })}
        </section>

        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
            <Palette className="h-4 w-4 text-[#20B985]" />
            <span>Theme</span>
          </div>
          <p className="text-xs text-[#A0ADA6]">
            Workspace uses MergeMint&apos;s dark developer theme (#0C1110) while
            the public site uses the light emerald theme (#F8FAF8).
          </p>
          <label className="flex items-center justify-between text-xs text-[#A0ADA6] cursor-pointer">
            <span>Prefer reduced motion</span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => {
                updateSettings({ reducedMotion: e.target.checked });
                flashSaved();
              }}
              className="accent-[#20B985]"
            />
          </label>
        </section>

        <section className="rounded-2xl border border-[rgba(160,200,180,0.12)] bg-[#18241F] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F2F7F3]">
            <Lock className="h-4 w-4 text-[#20B985]" />
            <span>Security</span>
          </div>
          <p className="text-xs leading-relaxed text-[#A0ADA6]">
            Payment preimages and GitHub credentials are never stored or
            exposed in frontend code. This browser only holds non-sensitive
            demo fixtures.
          </p>
        </section>
      </div>
    </div>
  );
}
