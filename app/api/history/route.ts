import { NextResponse } from "next/server";
import { listLiveActivity } from "@/lib/server/db";
import { handleApiError } from "@/lib/server/http";
import { isPgEnabled, listPgActivityEvents } from "@/lib/server/pg";

export async function GET() {
  try {
    const activity = isPgEnabled()
      ? await listPgActivityEvents()
      : listLiveActivity();
    return NextResponse.json({ activity });
  } catch (err) {
    return handleApiError(err);
  }
}
