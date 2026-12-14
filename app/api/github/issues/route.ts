import { NextRequest, NextResponse } from "next/server";
import {
  getGitHubAccessTokenFromCookie,
  requireAuthenticatedSession,
} from "@/lib/server/auth";
import { ServiceError } from "@/lib/server/errors";
import { fetchOpenIssuesForRepo } from "@/lib/server/github";
import { handleApiError } from "@/lib/server/http";
import { assertValidRepo } from "@/lib/server/validation";

export async function GET(req: NextRequest) {
  try {
    await requireAuthenticatedSession();
    const repoParam = req.nextUrl.searchParams.get("repo") || "";
    const repo = assertValidRepo(repoParam);

    const token = await getGitHubAccessTokenFromCookie();
    if (!token) {
      throw new ServiceError(
        "GitHub OAuth access token is not connected in this session.",
        503,
        "GITHUB_TOKEN_UNAVAILABLE"
      );
    }

    const issues = await fetchOpenIssuesForRepo(token, repo);
    return NextResponse.json({ issues });
  } catch (err) {
    return handleApiError(err);
  }
}
