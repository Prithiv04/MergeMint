import { NextRequest, NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/server/auth";
import { createLiveBounty, ServiceError } from "@/lib/server/bounty-service";
import { listLiveBounties } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { handleApiError } from "@/lib/server/http";
import type { Person } from "@/lib/types";

export async function GET() {
  try {
    const bounties = listLiveBounties();
    return NextResponse.json({ bounties });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const env = getServerEnv();
    const session = await getCurrentSession();
    if (env.isGitHubOAuthConfigured && !session) {
      throw new ServiceError(
        "Sign in with GitHub before creating live bounties.",
        401,
        "UNAUTHORIZED"
      );
    }

    const body = (await req.json()) as {
      repo?: string;
      issueNumber?: number;
      issueTitle?: string;
      issueUrl?: string | null;
      issueBody?: string;
      rewardCents?: number;
      deadline?: string;
      requireMerge?: boolean;
      requiredChecks?: string[];
      protectedPaths?: string[];
      snapshotNote?: string;
      maintainerNotes?: string;
      mode?: "draft" | "awaiting_funding";
    };

    if (
      !body.repo?.trim() ||
      !Number.isInteger(body.issueNumber) ||
      (body.issueNumber ?? 0) <= 0 ||
      !body.issueTitle?.trim() ||
      !Number.isFinite(body.rewardCents) ||
      (body.rewardCents ?? 0) < 500 ||
      !body.deadline
    ) {
      throw new ServiceError(
        "Missing or invalid bounty fields (repo, issueNumber, issueTitle, rewardCents >= 500, deadline).",
        400,
        "VALIDATION_ERROR"
      );
    }

    const maintainer: Person = session
      ? {
          id: session.userId,
          name: session.name,
          handle: session.handle,
          role: "Maintainer",
          initials: session.name.slice(0, 2).toUpperCase(),
        }
      : {
          id: "usr-local-maintainer",
          name: "Local Maintainer",
          handle: "maintainer",
          role: "Maintainer",
          initials: "LM",
        };

    const bounty = await createLiveBounty({
      repo: body.repo,
      issueNumber: body.issueNumber!,
      issueTitle: body.issueTitle,
      issueUrl: body.issueUrl ?? null,
      issueBody: body.issueBody || "",
      rewardCents: Math.round(body.rewardCents!),
      deadline: body.deadline,
      requireMerge: body.requireMerge ?? true,
      requiredChecks: Array.isArray(body.requiredChecks)
        ? body.requiredChecks
        : [],
      protectedPaths: Array.isArray(body.protectedPaths)
        ? body.protectedPaths
        : [],
      snapshotNote: body.snapshotNote || "",
      maintainerNotes: body.maintainerNotes || "",
      mode: body.mode === "awaiting_funding" ? "awaiting_funding" : "draft",
      maintainer,
    });

    return NextResponse.json({ bounty }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
