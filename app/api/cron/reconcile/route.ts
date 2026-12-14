import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import {
  reconcilePendingBountiesAndInvoices,
  verifyCronAuthorizationHeader,
} from "@/lib/server/reconcile";

async function handleReconcile(req: NextRequest) {
  const authResult = verifyCronAuthorizationHeader(
    req.headers.get("authorization")
  );
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error, code: authResult.code },
      { status: authResult.status }
    );
  }

  try {
    const summary = await reconcilePendingBountiesAndInvoices();
    return NextResponse.json({ summary });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  return handleReconcile(req);
}

export async function GET(req: NextRequest) {
  return handleReconcile(req);
}
