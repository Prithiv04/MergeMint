import { cookies } from "next/headers";
import {
  decryptGitHubTokenCookie,
  encryptGitHubTokenCookie,
  getAuthCookieOptions,
  shouldUseSecureCookie,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "@/lib/server/crypto";
import { ServiceError } from "@/lib/server/errors";

export const SESSION_COOKIE_NAME = "mergemint_session";
export const GH_TOKEN_COOKIE_NAME = "mergemint_gh_token";

export {
  encryptGitHubTokenCookie,
  getAuthCookieOptions,
  shouldUseSecureCookie,
};

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;
  return verifySessionToken(raw);
}

export async function requireAuthenticatedSession(): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session) {
    throw new ServiceError(
      "Authentication required for live workspace mutations.",
      401,
      "UNAUTHORIZED"
    );
  }
  return session;
}

export function createSessionCookieValue(user: {
  userId: string;
  handle: string;
  name: string;
  avatarUrl: string | null;
}) {
  return signSessionToken({
    ...user,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
}

export async function getGitHubAccessTokenFromCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(GH_TOKEN_COOKIE_NAME)?.value;
  if (!raw) return null;
  return decryptGitHubTokenCookie(raw);
}
