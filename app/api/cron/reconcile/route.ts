import { NextRequest, NextResponse } from "next/server";
import { handleApiError } from "@/lib/server/http";
import { isPgEnabled, listPgBounties } from "@/lib/server/pg";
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
    if (isPgEnabled()) {
      const bounties = await listPgBounties();
      return NextResponse.json({
        summary: {
          checked: bounties.length,
          synced: 0,
          expired: 0,
          backend: "neon-postgresql",
        },
      });
    }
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
