import { NextRequest, NextResponse } from "next/server";
import { verifyLiveBountyContribution } from "@/lib/server/bounty-service";
import { verifyGitHubWebhookSignature } from "@/lib/server/crypto";
import { getDb, listLiveBounties, logActivityEvent } from "@/lib/server/db";
import { getServerEnv } from "@/lib/server/env";
import { handleApiError } from "@/lib/server/http";
import { isPgEnabled, recordPgWebhookDelivery } from "@/lib/server/pg";

export async function POST(req: NextRequest) {
  try {
    const env = getServerEnv();
    if (!env.isGitHubWebhookConfigured) {
      return NextResponse.json(
        {
          error: "GITHUB_WEBHOOK_SECRET is not configured.",
          code: "WEBHOOK_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256");
    if (
      !verifyGitHubWebhookSignature(
        rawBody,
        signature,
        env.githubWebhookSecret
      )
    ) {
      return NextResponse.json(
        { error: "Invalid webhook signature.", code: "INVALID_SIGNATURE" },
        { status: 401 }
      );
    }

    const eventName = req.headers.get("x-github-event") || "unknown";
    const deliveryId = req.headers.get("x-github-delivery");
    if (!deliveryId || deliveryId.length > 128) {
      return NextResponse.json(
        { error: "Missing or invalid X-GitHub-Delivery header.", code: "BAD_DELIVERY_ID" },
        { status: 400 }
      );
    }

    let inserted = false;
    if (isPgEnabled()) {
      inserted = await recordPgWebhookDelivery(deliveryId, eventName);
    } else {
      const db = getDb();
      const insertDelivery = db
        .prepare(
          "INSERT OR IGNORE INTO webhook_deliveries (delivery_id, event_name, received_at) VALUES (?, ?, ?)"
        )
        .run(deliveryId, eventName, new Date().toISOString());
      inserted = insertDelivery.changes > 0;
    }

    if (!inserted) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }

    const payload = JSON.parse(rawBody) as {
      action?: string;
      repository?: { full_name?: string };
      pull_request?: {
        number: number;
        title: string;
        body?: string | null;
        state: "open" | "closed";
        merged?: boolean;
        head?: { sha: string };
        merge_commit_sha?: string | null;
      };
      check_suite?: {
        pull_requests?: Array<{ number: number }>;
      };
      check_run?: {
        pull_requests?: Array<{ number: number }>;
      };
    };

    const repoFullName = payload.repository?.full_name;
    if (!repoFullName) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const liveBounties = listLiveBounties().filter(
      (b) => b.repo.toLowerCase() === repoFullName.toLowerCase()
    );

    if (eventName === "pull_request" && payload.pull_request) {
      const db = getDb();
      const pr = payload.pull_request;
      const bodyText = `${pr.title}\n${pr.body ?? ""}`;
      const matched = liveBounties.filter(
        (b) =>
          b.pullRequest?.number === pr.number ||
          new RegExp(`#${b.issueNumber}\\b`).test(bodyText)
      );

      for (const bounty of matched) {
        db.prepare(
          `UPDATE bounties
           SET pull_request_json = ?,
               status = CASE WHEN status IN ('funded', 'claimed') THEN 'pr_submitted' ELSE status END,
               updated_at = ?
           WHERE id = ?`
        ).run(
          JSON.stringify({
            number: pr.number,
            title: `PR #${pr.number} — ${pr.title}`,
            state: pr.merged ? "merged" : pr.state,
            headSha: pr.head?.sha ?? "",
            mergeCommit: pr.merge_commit_sha ?? null,
          }),
          new Date().toISOString(),
          bounty.id
        );

        logActivityEvent({
          category: "github",
          title: `GitHub PR #${pr.number} (${payload.action ?? pr.state})`,
          detail: `${bounty.repo} #${bounty.issueNumber} · Webhook delivery ${deliveryId}.`,
          bountyId: bounty.id,
          statusLabel: pr.merged ? "PR merged" : "PR updated",
        });

        if (
          env.isGitHubAppConfigured &&
          (pr.merged || payload.action === "synchronize")
        ) {
          await verifyLiveBountyContribution(bounty.id, {
            trustedWebhook: true,
            prNumberOverride: pr.number,
          });
        }
      }
    }

    if (
      (eventName === "check_suite" || eventName === "check_run") &&
      env.isGitHubAppConfigured
    ) {
      const prs =
        payload.check_suite?.pull_requests ??
        payload.check_run?.pull_requests ??
        [];
      const prNumbers = new Set(prs.map((p) => p.number));
      for (const bounty of liveBounties) {
        if (bounty.pullRequest && prNumbers.has(bounty.pullRequest.number)) {
          await verifyLiveBountyContribution(bounty.id, {
            trustedWebhook: true,
            prNumberOverride: bounty.pullRequest.number,
          });
        }
      }
    }

    return NextResponse.json({ ok: true, event: eventName, deliveryId });
  } catch (err) {
    return handleApiError(err);
  }
}
