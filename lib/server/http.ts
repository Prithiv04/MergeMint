import { NextResponse } from "next/server";
import { getAuthCookieOptions, GH_TOKEN_COOKIE_NAME } from "@/lib/server/auth";
import { ServiceError } from "@/lib/server/errors";
import { FiberRpcError } from "@/lib/server/fiber-rpc";
import {
  GitHubIntegrationError,
  mapGitHubIntegrationErrorPayload,
} from "@/lib/server/github";

export function handleApiError(err: unknown) {
  if (err instanceof ServiceError) {
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status: err.status }
    );
  }
  if (err instanceof FiberRpcError) {
    const status = err.code === "NOT_CONFIGURED" ? 503 : 502;
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status }
    );
  }
  if (err instanceof GitHubIntegrationError) {
    const mapped = mapGitHubIntegrationErrorPayload(err);
    return NextResponse.json(
      { error: mapped.error, code: mapped.code },
      { status: mapped.status }
    );
  }
  return NextResponse.json(
    {
      error: err instanceof Error ? err.message : "Internal server error",
      code: "INTERNAL_ERROR",
    },
    { status: 500 }
  );
}

export function handleGitHubRouteError(err: unknown, secureCookie: boolean) {
  if (err instanceof GitHubIntegrationError) {
    const mapped = mapGitHubIntegrationErrorPayload(err);
    const res = NextResponse.json(
      {
        error: mapped.error,
        code: mapped.code,
      },
      { status: mapped.status }
    );
    if (mapped.clearTokenCookie) {
      // Clear stale or revoked OAuth token cookie so session status updates cleanly
      res.cookies.set(
        GH_TOKEN_COOKIE_NAME,
        "",
        getAuthCookieOptions(0, secureCookie)
      );
    }
    return res;
  }
  return handleApiError(err);
}
