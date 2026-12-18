import { NextRequest, NextResponse } from "next/server";
import {
  getGitHubAccessTokenFromCookie,
  requireAuthenticatedSession,
} from "@/lib/server/auth";
import {
  createLiveBountyWithFiberStatus,
  ServiceError,
} from "@/lib/server/bounty-service";
import { dedupeBounties } from "@/lib/dedupe";
import { listLiveBounties } from "@/lib/server/db";
import {
  insertPgBountyWithOptionalInvoice,
  isPgEnabled,
  listPgBounties,
  logPgActivityEvent,
} from "@/lib/server/pg";
import { parseCkbToShannons, shannonsToCkbString } from "@/lib/ckb";
import {
  assertUserCanMaintainRepo,
  GitHubIntegrationError,
} from "@/lib/server/github";
import { handleApiError } from "@/lib/server/http";
import { assertValidRepo } from "@/lib/server/validation";
import type { Person } from "@/lib/types";

export async function GET() {
  try {
    const raw = isPgEnabled() ? await listPgBounties() : listLiveBounties();
    const bounties = dedupeBounties(raw);
    return NextResponse.json({ bounties });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireAuthenticatedSession();
    const ghToken = await getGitHubAccessTokenFromCookie();
    if (!ghToken) {
      throw new ServiceError(
        "Connect your GitHub account with repo permissions before creating a real bounty.",
        401,
        "GITHUB_TOKEN_UNAVAILABLE"
      );
    }

    const body = (await req.json().catch(() => null)) as {
      repo?: string;
      issueNumber?: number;
      issueTitle?: string;
      issueUrl?: string | null;
      issueBody?: string;
      amountCkb?: string;
      deadline?: string;
      requireMerge?: boolean;
      baseBranch?: string;
      requiredChecks?: string[];
      protectedPaths?: string[];
      snapshotNote?: string;
      maintainerNotes?: string;
      mode?: "draft" | "awaiting_funding";
      idempotencyKey?: string;
    } | null;

    if (!body || typeof body !== "object") {
      throw new ServiceError("Invalid JSON request body.", 400, "VALIDATION_ERROR");
    }

    if (
      typeof body.repo !== "string" ||
      typeof body.issueNumber !== "number" ||
      typeof body.issueTitle !== "string" ||
      typeof body.amountCkb !== "string" ||
      typeof body.deadline !== "string"
    ) {
      throw new ServiceError(
        "Missing required fields: repo, issueNumber, issueTitle, amountCkb, deadline.",
        400,
        "VALIDATION_ERROR"
      );
    }

    const cleanRepo = assertValidRepo(body.repo);
    try {
      await assertUserCanMaintainRepo(ghToken, cleanRepo);
    } catch (err) {
      if (err instanceof GitHubIntegrationError) {
        const status =
          err.code === "FORBIDDEN"
            ? 403
            : err.code === "INVALID_REPO"
              ? 400
              : 502;
        throw new ServiceError(err.message, status, err.code);
      }
      throw err;
    }

    const maintainer: Person = {
      id: session.userId,
      name: session.name,
      handle: session.handle,
      role: "Maintainer",
      initials: session.name.slice(0, 2).toUpperCase(),
    };

    const idempotencyKey =
      typeof body.idempotencyKey === "string" ? body.idempotencyKey : undefined;

    if (isPgEnabled()) {
      const amountShannons = parseCkbToShannons(body.amountCkb);
      const displayCkb = shannonsToCkbString(amountShannons);
      const now = new Date().toISOString();
      const bountyId = `bty-live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const status =
        body.mode === "awaiting_funding" ? "awaiting_funding" : "draft";
      const bounty = await insertPgBountyWithOptionalInvoice({
        idempotencyKey,
        bounty: {
          id: bountyId,
          source: "live",
          localDraft: false,
          repo: cleanRepo,
          issueNumber: body.issueNumber,
          issueTitle: body.issueTitle,
          issueUrl: body.issueUrl ?? null,
          issueBody: body.issueBody || "",
          rewardCents: 0,
          amountShannons,
          displayCkb,
          currency: "CKB",
          deadline: body.deadline,
          status,
          maintainer,
          contributor: null,
          createdAt: now,
          updatedAt: now,
          acceptance: {
            requireMerge: body.requireMerge ?? true,
            baseBranch: body.baseBranch || "main",
            requiredChecks: Array.isArray(body.requiredChecks)
              ? body.requiredChecks.map(String)
              : [],
            protectedPaths: Array.isArray(body.protectedPaths)
              ? body.protectedPaths.map(String)
              : [],
            snapshotNote: body.snapshotNote || "",
            maintainerNotes: body.maintainerNotes || "",
          },
          pullRequest: null,
          invoice: null,
          verificationId: null,
          receiptId: null,
          timeline: {
            reached: ["created"],
            current: "created",
            terminal: null,
            terminalNote: null,
          },
          terminalConfirmed: false,
        },
      });
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "bounty",
        title: `Bounty created for ${cleanRepo} #${body.issueNumber}`,
        detail: `Saved ${status} (${displayCkb} CKB / ${amountShannons} Shannons).`,
        bountyId: bounty.id,
        statusLabel: status === "awaiting_funding" ? "Awaiting funding" : "Draft",
      });
      return NextResponse.json(
        {
          bounty,
          fiber: {
            configured: false,
            invoiceCreated: false,
            network: "testnet",
            code: "FIBER_NOT_CONFIGURED",
            message: "Bounty persisted to Neon PostgreSQL.",
          },
        },
        { status: 201 }
      );
    }

    const result = await createLiveBountyWithFiberStatus({
      repo: cleanRepo,
      issueNumber: body.issueNumber,
      issueTitle: body.issueTitle,
      issueUrl: body.issueUrl ?? null,
      issueBody: body.issueBody || "",
      amountCkb: body.amountCkb,
      deadline: body.deadline,
      requireMerge: body.requireMerge ?? true,
      baseBranch: body.baseBranch || "main",
      requiredChecks: Array.isArray(body.requiredChecks)
        ? body.requiredChecks.map(String)
        : [],
      protectedPaths: Array.isArray(body.protectedPaths)
        ? body.protectedPaths.map(String)
        : [],
      snapshotNote: body.snapshotNote || "",
      maintainerNotes: body.maintainerNotes || "",
      mode: body.mode === "awaiting_funding" ? "awaiting_funding" : "draft",
      maintainer,
      idempotencyKey,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
