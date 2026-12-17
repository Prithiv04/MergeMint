import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  decryptGitHubTokenCookie,
  encryptGitHubTokenCookie,
  getAuthCookieOptions,
  shouldUseSecureCookie,
} from "@/lib/server/crypto";
import {
  assertUserCanMaintainRepo,
  exchangeOAuthCodeForUser,
  fetchAccessibleRepos,
  fetchOpenIssuesForRepo,
  GitHubIntegrationError,
  mapGitHubIntegrationErrorPayload,
} from "@/lib/server/github";

const originalFetch = globalThis.fetch;
const originalSessionSecret = process.env.SESSION_SECRET;
const originalClientId = process.env.GITHUB_CLIENT_ID;
const originalClientSecret = process.env.GITHUB_CLIENT_SECRET;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSessionSecret === undefined) {
    delete process.env.SESSION_SECRET;
  } else {
    process.env.SESSION_SECRET = originalSessionSecret;
  }
  if (originalClientId === undefined) {
    delete process.env.GITHUB_CLIENT_ID;
  } else {
    process.env.GITHUB_CLIENT_ID = originalClientId;
  }
  if (originalClientSecret === undefined) {
    delete process.env.GITHUB_CLIENT_SECRET;
  } else {
    process.env.GITHUB_CLIENT_SECRET = originalClientSecret;
  }
});

describe("GitHub OAuth token lifecycle, 401 Bad credentials handling, and reconnect", () => {
  it("encrypts/decrypts tokens, replaces old token values, and rejects tampered or blank tokens", () => {
    process.env.SESSION_SECRET = "a".repeat(32);

    assert.throws(() => encryptGitHubTokenCookie("   "), /cannot be empty/i);

    const oldCookie = encryptGitHubTokenCookie("gho_old_revoked_token");
    assert.equal(decryptGitHubTokenCookie(oldCookie), "gho_old_revoked_token");

    // Reconnecting replaces cookie ciphertext with fresh token
    const newCookie = encryptGitHubTokenCookie("  gho_fresh_reconnected_token  ");
    assert.notEqual(newCookie, oldCookie);
    assert.equal(
      decryptGitHubTokenCookie(newCookie),
      "gho_fresh_reconnected_token"
    );

    // Wrong secret or tampered ciphertext returns null instead of throwing
    process.env.SESSION_SECRET = "b".repeat(32);
    assert.equal(decryptGitHubTokenCookie(newCookie), null);
    assert.equal(decryptGitHubTokenCookie("malformed-cookie"), null);
  });

  it("maps GitHub 401 Bad credentials cleanly to UNAUTHORIZED without exposing raw API responses", async () => {
    await assert.rejects(
      () => fetchAccessibleRepos("   "),
      (err: unknown) =>
        err instanceof GitHubIntegrationError && err.code === "UNAUTHORIZED"
    );

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          message: "Bad credentials",
          documentation_url: "https://docs.github.com/rest",
        }),
        { status: 401, statusText: "Unauthorized" }
      )) as typeof fetch;

    await assert.rejects(
      () => fetchAccessibleRepos("gho_revoked_token"),
      (err: unknown) =>
        err instanceof GitHubIntegrationError &&
        err.code === "UNAUTHORIZED" &&
        !err.message.includes("Bad credentials") &&
        /reconnect github/i.test(err.message)
    );

    await assert.rejects(
      () => fetchOpenIssuesForRepo("gho_revoked_token", "acme/mergemint"),
      (err: unknown) =>
        err instanceof GitHubIntegrationError &&
        err.code === "UNAUTHORIZED" &&
        !err.message.includes("Bad credentials") &&
        /reconnect github/i.test(err.message)
    );

    await assert.rejects(
      () => assertUserCanMaintainRepo("gho_revoked_token", "acme/mergemint"),
      (err: unknown) =>
        err instanceof GitHubIntegrationError && err.code === "UNAUTHORIZED"
    );
  });

  it("maps UNAUTHORIZED to HTTP 401 GITHUB_TOKEN_INVALID with clearTokenCookie flag", () => {
    const err = new GitHubIntegrationError(
      "Your GitHub authorization has expired or was revoked. Please reconnect GitHub.",
      "UNAUTHORIZED"
    );
    const payload = mapGitHubIntegrationErrorPayload(err);
    assert.equal(payload.status, 401);
    assert.equal(payload.code, "GITHUB_TOKEN_INVALID");
    assert.equal(payload.clearTokenCookie, true);
    assert.match(payload.error, /reconnect github/i);
  });

  it("builds httpOnly cookie options and derives Secure flag safely across HTTP localhost and HTTPS", () => {
    assert.equal(shouldUseSecureCookie("http:", "http://localhost:3000"), false);
    assert.equal(
      shouldUseSecureCookie("https:", "https://mergemint.example"),
      true
    );

    const clearOpts = getAuthCookieOptions(0, false);
    assert.equal(clearOpts.httpOnly, true);
    assert.equal(clearOpts.sameSite, "lax");
    assert.equal(clearOpts.path, "/");
    assert.equal(clearOpts.maxAge, 0);
    assert.equal(clearOpts.secure, false);
  });

  it("passes Bearer Authorization header for repos, issues, and OAuth token exchange", async () => {
    process.env.GITHUB_CLIENT_ID = "client_id_test";
    process.env.GITHUB_CLIENT_SECRET = "client_secret_test";

    const authHeaders: string[] = [];
    globalThis.fetch = (async (input, init) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      if (headers.get("Authorization")) {
        authHeaders.push(headers.get("Authorization") ?? "");
      }

      if (url === "https://github.com/login/oauth/access_token") {
        return new Response(
          JSON.stringify({ access_token: "  gho_fresh_oauth_token  " }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url === "https://api.github.com/user") {
        return new Response(
          JSON.stringify({
            id: 42,
            login: "maintainer",
            name: "Maintainer",
            avatar_url: "https://avatars.githubusercontent.com/u/42",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.startsWith("https://api.github.com/user/repos")) {
        return new Response(
          JSON.stringify([
            {
              name: "mergemint",
              full_name: "acme/mergemint",
              html_url: "https://github.com/acme/mergemint",
              default_branch: "main",
              private: false,
              owner: { login: "acme" },
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.startsWith("https://api.github.com/repos/acme/mergemint/issues")) {
        return new Response(
          JSON.stringify([
            {
              number: 7,
              title: "Fix refresh token handling",
              body: "Details",
              html_url: "https://github.com/acme/mergemint/issues/7",
              state: "open",
              labels: [{ name: "bug", color: "f07878" }],
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    }) as typeof fetch;

    const oauthUser = await exchangeOAuthCodeForUser("oauth_code_123");
    assert.equal(oauthUser.accessToken, "gho_fresh_oauth_token");
    assert.equal(oauthUser.handle, "maintainer");

    const repos = await fetchAccessibleRepos(`  ${oauthUser.accessToken}  `);
    assert.equal(repos.length, 1);
    assert.equal(repos[0].fullName, "acme/mergemint");

    const issues = await fetchOpenIssuesForRepo(
      oauthUser.accessToken,
      "acme/mergemint"
    );
    assert.equal(issues.length, 1);
    assert.equal(issues[0].number, 7);

    assert.deepEqual(authHeaders, [
      "Bearer gho_fresh_oauth_token",
      "Bearer gho_fresh_oauth_token",
      "Bearer gho_fresh_oauth_token",
    ]);
  });
});
