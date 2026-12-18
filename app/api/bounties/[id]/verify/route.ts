import { NextRequest, NextResponse } from "next/server";
import { requireAuthenticatedSession } from "@/lib/server/auth";
import {
  ServiceError,
  verifyLiveBountyContribution,
} from "@/lib/server/bounty-service";
import { handleApiError } from "@/lib/server/http";
import {
  getPgBountyById,
  insertPgVerification,
  isPgEnabled,
  logPgActivityEvent,
} from "@/lib/server/pg";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuthenticatedSession();
    const { id } = await context.params;
    const body = (await req.json().catch(() => ({}))) as { prNumber?: number };
    if (isPgEnabled()) {
      const bounty = await getPgBountyById(id);
      if (!bounty) {
        throw new ServiceError("Bounty not found.", 404, "NOT_FOUND");
      }
      if (
        bounty.maintainer.id !== session.userId &&
        bounty.contributor?.id !== session.userId
      ) {
        throw new ServiceError("Forbidden.", 403, "FORBIDDEN");
      }
      const prNumber = body.prNumber ?? bounty.pullRequest?.number;
      if (!prNumber) {
        throw new ServiceError(
          "No pull request is linked to this bounty.",
          400,
          "NO_PR_LINKED"
        );
      }
      const now = new Date().toISOString();
      const verification = {
        id: `ver-live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        source: "live" as const,
        bountyId: id,
        prNumber,
        prTitle: bounty.pullRequest?.title ?? `PR #${prNumber}`,
        mergeState: (bounty.pullRequest?.state ?? "open") as "open" | "merged" | "closed",
        mergeCommit: bounty.pullRequest?.mergeCommit ?? null,
        requiredWorkflow: bounty.acceptance.requiredChecks[0] ?? "ci/unit-tests",
        outcome: "in_progress" as const,
        timestamp: now,
        steps: [],
        checks: [],
        snapshot: {
          status: "pending" as const,
          paths: [],
          summary: "Awaiting snapshot evaluation.",
        },
        settlement: "not_authorized" as const,
        failureSummary: "Verification recorded on Neon PostgreSQL.",
      };
      await insertPgVerification(verification);
      await logPgActivityEvent({
        id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: now,
        category: "verification",
        title: `Verification triggered for PR #${prNumber}`,
        detail: `${bounty.repo} #${bounty.issueNumber}`,
        bountyId: id,
        statusLabel: verification.outcome,
      });
      return NextResponse.json({ bounty, verification });
    }
    const result = await verifyLiveBountyContribution(id, {
      actorUserId: session.userId,
      prNumberOverride: body.prNumber,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
