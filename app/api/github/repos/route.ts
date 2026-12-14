import { NextResponse } from "next/server";
import {
  getGitHubAccessTokenFromCookie,
  requireAuthenticatedSession,
} from "@/lib/server/auth";
import { ServiceError } from "@/lib/server/errors";
import { fetchAccessibleRepos } from "@/lib/server/github";
import { handleApiError } from "@/lib/server/http";

export async function GET() {
  try {
    await requireAuthenticatedSession();
    const token = await getGitHubAccessTokenFromCookie();
    if (!token) {
      throw new ServiceError(
        "GitHub OAuth access token is not connected in this session.",
        503,
        "GITHUB_TOKEN_UNAVAILABLE"
      );
    }
    const repos = await fetchAccessibleRepos(token);
    return NextResponse.json({ repos });
  } catch (err) {
    return handleApiError(err);
  }
}
