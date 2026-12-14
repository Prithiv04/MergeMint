import { NextRequest, NextResponse } from "next/server";
import { getLiveReceiptBundle } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
