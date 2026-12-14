import { NextResponse } from "next/server";
import { listLiveVerifications } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";

export async function GET() {
  try {
    const verifications = listLiveVerifications();
    return NextResponse.json({ verifications });
  } catch (err) {
    return handleApiError(err);
  }
}
