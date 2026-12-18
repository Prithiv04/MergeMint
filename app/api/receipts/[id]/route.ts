import { NextRequest, NextResponse } from "next/server";
import { getLiveReceiptBundle } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import { getPgReceiptById, isPgEnabled } from "@/lib/server/pg";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (isPgEnabled()) {
      const receipt = await getPgReceiptById(id);
      if (!receipt) {
        return NextResponse.json(
          { error: "Receipt not found." },
          { status: 404 }
        );
      }
      return NextResponse.json({ receipt, bounty: null, verification: null });
    }
    const bundle = getLiveReceiptBundle(id);
    if (!bundle) {
      return NextResponse.json(
        { error: "Receipt not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(bundle);
  } catch (err) {
    return handleApiError(err);
  }
}
