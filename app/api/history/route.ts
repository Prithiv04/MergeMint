import { NextResponse } from "next/server";
import { listLiveActivity } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET() {
  try {
    const activity = listLiveActivity();
    return NextResponse.json({ activity });
  } catch (err) {
    return handleApiError(err);
  }
}
