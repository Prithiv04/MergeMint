import { NextRequest, NextResponse } from "next/server";
import {
  getGitHubAccessTokenFromCookie,
  requireAuthenticatedSession,
  shouldUseSecureCookie,
} from "@/lib/server/auth";
import { getServerEnv } from "@/lib/server/env";
import { ServiceError } from "@/lib/server/errors";
import { fetchAccessibleRepos } from "@/lib/server/github";
import { handleGitHubRouteError } from "@/lib/server/http";

  export async function GET(req: NextRequest) {
    const secureCookie = shouldUseSecureCookie(
      req.nextUrl.protocol,
      getServerEnv().appUrl
    );
    try {
      await requireAuthenticatedSession();
      const token = await getGitHubAccessTokenFromCookie();
      if (!token) {
        throw new ServiceError(
          "GitHub authorization is not connected in this session. Please connect GitHub.",
          401,
          "GITHUB_TOKEN_UNAVAILABLE"
        );
      }
      const repos = await fetchAccessibleRepos(token);
      return NextResponse.json(
        { repos },
        { headers: { "Cache-Control": "no-store" } }
      );
    } catch (err) {
      return handleGitHubRouteError(err, secureCookie);
    }
  }
