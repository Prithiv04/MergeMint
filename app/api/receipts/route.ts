import { NextResponse } from "next/server";
import { listLiveReceipts } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET() {
  try {
    const receipts = listLiveReceipts();
    return NextResponse.json({ receipts });
  } catch (err) {
    return handleApiError(err);
  }
}
