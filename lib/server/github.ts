import crypto from "crypto";
import { getServerEnv } from "@/lib/server/env";
import { sha256Hex } from "@/lib/server/crypto";

export class GitHubIntegrationError extends Error {
  code: string;
  constructor(message: string, code = "GITHUB_ERROR") {
    super(message);
    this.name = "GitHubIntegrationError";
    this.code = code;
  }
}

export interface GitHubIssueData {
  number: number;
  title: string;
  body: string | null;
  html_url: string;
  state: string;
}

export interface GitHubPrData {
  number: number;
  title: string;
  body?: string | null;
  state: "open" | "closed";
  merged: boolean;
  merge_commit_sha: string | null;
  head: { sha: string };
  base: { ref: string; sha: string };
  user: { login: string; id: number; avatar_url?: string } | null;
}

export interface GitHubCheckRun {
  id: number;
  name: string;
  status: "queued" | "in_progress" | "completed";
  conclusion: string | null;
  html_url?: string;
}

export interface GitHubCommitStatus {
  context: string;
  state: "pending" | "success" | "failure" | "error";
  description?: string | null;
}

export type FileDigestLookup =
  | { status: "ok"; sha256: string }
  | { status: "missing" }
  | { status: "error"; message: string };

export interface GitHubVerificationProvider {
  getBranchHeadSha(repo: string, branch: string): Promise<string>;
  getPullRequest(repo: string, prNumber: number): Promise<GitHubPrData>;
  getCheckRunsForCommit(repo: string, commitSha: string): Promise<GitHubCheckRun[]>;
  getCommitStatuses(
    repo: string,
    commitSha: string
  ): Promise<GitHubCommitStatus[]>;
  getFileSha256AtRef(
    repo: string,
    filePath: string,
    ref: string
  ): Promise<FileDigestLookup>;
}

function createAppJwt(): string {
  const { githubAppId, githubPrivateKey } = getServerEnv();
  if (!githubAppId || !githubPrivateKey) {
    throw new GitHubIntegrationError(
      "GITHUB_APP_ID and GITHUB_PRIVATE_KEY are not configured.",
      "NOT_CONFIGURED"
    );
  }

  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(
    JSON.stringify({ alg: "RS256", typ: "JWT" }),
    "utf8"
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iat: now - 60,
      exp: now + 540,
      iss: githubAppId,
    }),
    "utf8"
  ).toString("base64url");

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(githubPrivateKey, "base64url");
  return `${signingInput}.${signature}`;
}

async function githubFetch<T>(
  url: string,
  token: string,
  init?: RequestInit
): Promise<T> {
  const cleanToken = token.trim();
  if (!cleanToken) {
    throw new GitHubIntegrationError(
      "Your GitHub authorization is missing or invalid. Please reconnect GitHub.",
      "UNAUTHORIZED"
    );
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${cleanToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "MergeMint-Server",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    if (res.status === 401) {
      throw new GitHubIntegrationError(
        "Your GitHub authorization has expired or was revoked. Please reconnect GitHub.",
        "UNAUTHORIZED"
      );
    }
    const body = await res.text().catch(() => "");
    if (res.status === 403) {
      const isRateLimit = body.toLowerCase().includes("rate limit");
      throw new GitHubIntegrationError(
        isRateLimit
          ? "GitHub API rate limit exceeded. Please try again shortly."
          : "GitHub permission denied for this resource. Ensure your OAuth connection has repository access.",
        "FORBIDDEN"
      );
    }
    if (res.status === 404) {
      throw new GitHubIntegrationError(
        "The requested GitHub repository or resource was not found.",
        "NOT_FOUND"
      );
    }
    throw new GitHubIntegrationError(
        `GitHub API request failed (HTTP ${res.status}).`,
      "API_ERROR"
    );
  }

  return (await res.json()) as T;
}

export async function getRepoInstallationToken(repo: string): Promise<string> {
  const jwt = createAppJwt();
  const installation = await githubFetch<{ id: number }>(
    `https://api.github.com/repos/${repo}/installation`,
    jwt
  );

  const tokenResp = await githubFetch<{ token: string }>(
    `https://api.github.com/app/installations/${installation.id}/access_tokens`,
    jwt,
    { method: "POST" }
  );

  return tokenResp.token;
}

export async function fetchIssueForRepo(
  repo: string,
  issueNumber: number
): Promise<GitHubIssueData> {
  const token = await getRepoInstallationToken(repo);
  return githubFetch<GitHubIssueData>(
    `https://api.github.com/repos/${repo}/issues/${issueNumber}`,
    token
  );
}

export async function fetchBranchHeadSha(
  repo: string,
  branch: string
): Promise<string> {
  const token = await getRepoInstallationToken(repo);
  const resp = await githubFetch<{ commit: { sha: string } }>(
    `https://api.github.com/repos/${repo}/branches/${encodeURIComponent(branch)}`,
    token
  );
  return resp.commit.sha;
}

export async function fetchPullRequestForRepo(
  repo: string,
  prNumber: number
): Promise<GitHubPrData> {
  const token = await getRepoInstallationToken(repo);
  return githubFetch<GitHubPrData>(
    `https://api.github.com/repos/${repo}/pulls/${prNumber}`,
    token
  );
}

export async function fetchCheckRunsForCommit(
  repo: string,
  commitSha: string
): Promise<GitHubCheckRun[]> {
  const token = await getRepoInstallationToken(repo);
  const collected: GitHubCheckRun[] = [];
  let page = 1;

  while (page <= 5) {
    const resp = await githubFetch<{
      total_count: number;
      check_runs: GitHubCheckRun[];
    }>(
      `https://api.github.com/repos/${repo}/commits/${commitSha}/check-runs?per_page=100&page=${page}`,
      token
    );
    collected.push(...resp.check_runs);
    if (collected.length >= resp.total_count || resp.check_runs.length < 100) {
      break;
    }
    page += 1;
  }

  return collected;
}

export async function fetchCommitStatuses(
  repo: string,
  commitSha: string
): Promise<GitHubCommitStatus[]> {
  const token = await getRepoInstallationToken(repo);
  const resp = await githubFetch<{
    statuses: GitHubCommitStatus[];
  }>(
    `https://api.github.com/repos/${repo}/commits/${commitSha}/status`,
    token
  );
  return resp.statuses ?? [];
}

export async function fetchFileSha256AtRef(
  repo: string,
  filePath: string,
  ref: string
): Promise<FileDigestLookup> {
  const token = await getRepoInstallationToken(repo);
  const encodedPath = filePath
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");

  try {
    const file = await githubFetch<{
      type: string;
      encoding?: string;
      content?: string;
    }>(
      `https://api.github.com/repos/${repo}/contents/${encodedPath}?ref=${encodeURIComponent(
        ref
      )}`,
      token
    );

    if (file.type !== "file" || typeof file.content !== "string") {
      return { status: "missing" };
    }
    const rawBuffer =
      file.encoding === "base64"
        ? Buffer.from(file.content.replace(/\n/g, ""), "base64")
        : Buffer.from(file.content, "utf8");
    return { status: "ok", sha256: sha256Hex(rawBuffer) };
  } catch (err) {
    if (err instanceof GitHubIntegrationError && err.code === "NOT_FOUND") {
      return { status: "missing" };
    }
    return {
      status: "error",
      message: err instanceof Error ? err.message : "Failed to fetch file.",
    };
  }
}

export const liveGitHubProvider: GitHubVerificationProvider = {
  getBranchHeadSha: fetchBranchHeadSha,
  getPullRequest: fetchPullRequestForRepo,
  getCheckRunsForCommit: fetchCheckRunsForCommit,
  getCommitStatuses: fetchCommitStatuses,
  getFileSha256AtRef: fetchFileSha256AtRef,
};

export function buildGitHubOAuthUrl(state: string): string {
  const { appUrl, githubClientId } = getServerEnv();
  if (!githubClientId) {
    throw new GitHubIntegrationError(
      "GITHUB_CLIENT_ID is not configured.",
      "NOT_CONFIGURED"
    );
  }
  const params = new URLSearchParams({
    client_id: githubClientId,
    redirect_uri: `${appUrl}/api/auth/callback`,
    scope: "read:user user:email repo",
    state,
  });
  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export interface GitHubRepoSummary {
  name: string;
  owner: string;
  fullName: string;
  url: string;
  defaultBranch: string;
  isPrivate: boolean;
}

export interface GitHubIssueSummary {
  number: number;
  title: string;
  body: string;
  url: string;
  state: string;
  labels: Array<{ name: string; color: string }>;
}

export async function fetchAccessibleRepos(
  userAccessToken: string
): Promise<GitHubRepoSummary[]> {
  const repos = await githubFetch<
    Array<{
      name: string;
      full_name: string;
      html_url: string;
      default_branch: string;
      private: boolean;
      owner: { login: string };
    }>
  >(
    "https://api.github.com/user/repos?sort=updated&per_page=50&affiliation=owner,collaborator,organization_member",
    userAccessToken
  );

  return repos.map((r) => ({
    name: r.name,
    owner: r.owner.login,
    fullName: r.full_name,
    url: r.html_url,
    defaultBranch: r.default_branch || "main",
    isPrivate: Boolean(r.private),
  }));
}

export async function fetchOpenIssuesForRepo(
  userAccessToken: string,
  repo: string
): Promise<GitHubIssueSummary[]> {
  const cleanRepo = repo.trim();
  if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(cleanRepo)) {
    throw new GitHubIntegrationError(
      "Repository must be in 'owner/repo' format.",
      "INVALID_REPO"
    );
  }
  const items = await githubFetch<
    Array<{
      number: number;
      title: string;
      body: string | null;
      html_url: string;
      state: string;
      labels: Array<{ name: string; color?: string }>;
      pull_request?: unknown;
    }>
  >(
    `https://api.github.com/repos/${cleanRepo}/issues?state=open&per_page=50`,
    userAccessToken
  );

  return items
    .filter((item) => !item.pull_request)
    .map((item) => ({
      number: item.number,
      title: item.title,
      body: item.body ?? "",
      url: item.html_url,
      state: item.state,
      labels: (item.labels ?? []).map((l) => ({
        name: l.name,
        color: l.color || "15966f",
      })),
    }));
}

export async function assertUserCanMaintainRepo(
  userAccessToken: string,
  repo: string
): Promise<{ fullName: string; defaultBranch: string; htmlUrl: string }> {
  const cleanRepo = repo.trim();
  if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(cleanRepo)) {
    throw new GitHubIntegrationError(
      "Repository must be in 'owner/repo' format.",
      "INVALID_REPO"
    );
  }

  let data: {
    full_name: string;
    default_branch: string;
    html_url: string;
    permissions?: {
      admin?: boolean;
      maintain?: boolean;
      push?: boolean;
      triage?: boolean;
      pull?: boolean;
    };
  };

  try {
    data = await githubFetch(
      `https://api.github.com/repos/${cleanRepo}`,
      userAccessToken
    );
  } catch (err) {
    if (err instanceof GitHubIntegrationError && err.code === "UNAUTHORIZED") {
      throw err;
    }
    if (
      err instanceof GitHubIntegrationError &&
      (err.code === "NOT_FOUND" ||
        err.code === "FORBIDDEN" ||
        err.message.startsWith("GitHub API 404:") ||
        err.message.startsWith("GitHub API 403:"))
    ) {
      throw new GitHubIntegrationError(
        `You are not authorized to access repository '${cleanRepo}' on GitHub.`,
        "FORBIDDEN"
      );
    }
    throw err;
  }

  if (
    data.permissions &&
    !data.permissions.admin &&
    !data.permissions.maintain &&
    !data.permissions.push
  ) {
    throw new GitHubIntegrationError(
      `Maintainer, admin, or push permission on '${data.full_name}' is required to create a bounty.`,
      "FORBIDDEN"
    );
  }

  return {
    fullName: data.full_name || cleanRepo,
    defaultBranch: data.default_branch || "main",
    htmlUrl: data.html_url,
  };
}

export async function exchangeOAuthCodeForUser(code: string) {
  const { githubClientId, githubClientSecret, appUrl } = getServerEnv();
  if (!githubClientId || !githubClientSecret) {
    throw new GitHubIntegrationError(
      "GitHub OAuth credentials are not configured.",
      "NOT_CONFIGURED"
    );
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: githubClientId,
      client_secret: githubClientSecret,
      code,
      redirect_uri: `${appUrl}/api/auth/callback`,
    }),
    cache: "no-store",
  });

  if (!tokenRes.ok) {
    throw new GitHubIntegrationError("OAuth token exchange failed.", "OAUTH_FAIL");
  }

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    error?: string;
  };
    const accessToken = tokenJson.access_token?.trim();
    if (!accessToken) {
      throw new GitHubIntegrationError(
        tokenJson.error || "Missing OAuth access token.",
        "OAUTH_FAIL"
      );
    }

    const user = await githubFetch<{
      id: number;
      login: string;
      name: string | null;
      avatar_url: string;
  }> ("https://api.github.com/user", accessToken);

  return {
    githubId: String(user.id),
    handle: user.login,
    name: user.name || user.login,
    avatarUrl: user.avatar_url,
    accessToken,
  };
}

export function mapGitHubIntegrationErrorPayload(err: GitHubIntegrationError): {
  status: number;
  error: string;
  code: string;
  clearTokenCookie: boolean;
} {
  if (err.code === "UNAUTHORIZED") {
    return {
      status: 401,
      error: err.message,
      code: "GITHUB_TOKEN_INVALID",
      clearTokenCookie: true,
    };
  }
  const status =
    err.code === "NOT_CONFIGURED"
      ? 503
      : err.code === "FORBIDDEN"
        ? 403
        : err.code === "INVALID_REPO"
          ? 400
          : err.code === "NOT_FOUND"
            ? 404
            : 502;
  return {
    status,
    error: err.message,
    code: err.code,
    clearTokenCookie: false,
  };
}
