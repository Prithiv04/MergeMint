import { NextResponse } from "next/server";
import { ServiceError } from "@/lib/server/bounty-service";
import { FiberRpcError } from "@/lib/server/fiber-rpc";
import { GitHubIntegrationError } from "@/lib/server/github";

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
    const status = err.code === "NOT_CONFIGURED" ? 503 : 502;
    return NextResponse.json(
      { error: err.message, code: err.code },
      { status }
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
