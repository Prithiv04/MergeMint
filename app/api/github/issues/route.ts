import { NextRequest, NextResponse } from "next/server";
import {
  getGitHubAccessTokenFromCookie,
  requireAuthenticatedSession,
  shouldUseSecureCookie,
} from "@/lib/server/auth";
import { getServerEnv } from "@/lib/server/env";
import { ServiceError } from "@/lib/server/errors";
import { fetchOpenIssuesForRepo } from "@/lib/server/github";
import { handleGitHubRouteError } from "@/lib/server/http";
import { assertValidRepo } from "@/lib/server/validation";

export async function GET(req: NextRequest) {
  const secureCookie = shouldUseSecureCookie(
    req.nextUrl.protocol,
    getServerEnv().appUrl
  );
  try {
    await requireAuthenticatedSession();
    const repoParam = req.nextUrl.searchParams.get("repo") || "";
    const repo = assertValidRepo(repoParam);

    const token = await getGitHubAccessTokenFromCookie();
    if (!token) {
      throw new ServiceError(
        "GitHub authorization is not connected in this session. Please connect GitHub.",
        401,
        "GITHUB_TOKEN_UNAVAILABLE"
      );
    }

    const issues = await fetchOpenIssuesForRepo(token, repo);
    return NextResponse.json(
      { issues },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleGitHubRouteError(err, secureCookie);
  }
}
