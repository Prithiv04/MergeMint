import { NextRequest, NextResponse } from "next/server";
import {
  getAuthCookieOptions,
  GH_TOKEN_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  shouldUseSecureCookie,
} from "@/lib/server/auth";
import { getServerEnv } from "@/lib/server/env";

export async function POST(req: NextRequest) {
  const env = getServerEnv();
  const res = NextResponse.json(
    { ok: true, disconnected: true },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );

  const expiredCookieOptions = getAuthCookieOptions(
    0,
    shouldUseSecureCookie(req.nextUrl.protocol, env.appUrl)
  );

  res.cookies.set(SESSION_COOKIE_NAME, "", expiredCookieOptions);
  res.cookies.set(GH_TOKEN_COOKIE_NAME, "", expiredCookieOptions);
  res.cookies.set("mergemint_oauth_state", "", expiredCookieOptions);
  res.cookies.set("mergemint_oauth_next", "", expiredCookieOptions);

  return res;
}
