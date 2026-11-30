import { DomainError } from "../domain.ts";
import type { Session } from "../domain.ts";
import type {
  CampaignView,
  DeliveryStatus,
  MailMessage,
  MailMode,
  NoticeKind,
  NoticePreview,
} from "../notifications.ts";

type CampaignRow = {
  id: string;
  cycle_id: string;
  kind: NoticeKind;
  mode: MailMode;
  digest: string;
  created_at: string;
  created_by: string;
};
type DeliveryRow = {
  id: string;
  campaign_id: string;
  document: string;
  status: DeliveryStatus;
  detail: string | null;
  claimed_at: string | null;
};
export async function getCampaign(
  db: D1Database,
  workspace: string,
  id: string,
) {
  return db
    .prepare("SELECT * FROM email_campaigns WHERE workspace = ? AND id = ?")
    .bind(workspace, id)
    .first<CampaignRow>();
}
export async function queueCampaign(
  db: D1Database,
  workspace: string,
  preview: NoticePreview,
  session: Session,
  mode: MailMode,
  id: string,
  now = new Date(),
) {
  if (session.person.role !== "admin")
    throw new DomainError(
      "Only an administrator can issue email notices.",
      403,
    );
  if (mode === "disabled")
    throw new DomainError("Email delivery is disabled.", 503);
  if (!preview.messages.length)
    throw new DomainError("There are no participants to notify.");
  const existing = await getCampaign(db, workspace, id);
  if (existing) {
    if (existing.digest !== preview.digest)
      throw new DomainError(
        "This request was already used for a different notice.",
        409,
      );
    return id;
  }
  const created = now.toISOString();
  const cutoff = new Date(now.getTime() - 10 * 60000).toISOString();
  // The atomic INSERT prevents two administrators creating the same kind of
  // notice within ten minutes. A repeated request ID returns its existing batch.
  await db.batch([
    db
      .prepare(
        "INSERT OR IGNORE INTO email_campaigns (id, workspace, cycle_id, kind, mode, digest, created_at, created_by, identity) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM email_campaigns WHERE workspace = ? AND cycle_id = ? AND kind = ? AND created_at > ?)",
      )
      .bind(
        id,
        workspace,
        preview.cycleId,
        preview.kind,
        mode,
        preview.digest,
        created,
        session.person.name,
        session.identity,
        workspace,
        preview.cycleId,
        preview.kind,
        cutoff,
      ),
    ...preview.messages.map((message, index) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO email_deliveries (id, campaign_id, workspace, document, status, detail) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM email_campaigns WHERE workspace = ? AND id = ? AND digest = ?)",
        )
        .bind(
          `${id}:${index}`,
          id,
          workspace,
          JSON.stringify(message),
          mode === "preview" ? "preview" : "queued",
          mode === "preview" ? "Preview only. No email was submitted." : null,
          workspace,
          id,
          preview.digest,
        ),
    ),
  ]);
  const saved = await getCampaign(db, workspace, id);
  if (!saved)
    throw new DomainError(
      "A notice of this type was created for this month within the last ten minutes. Review its dispatch history before creating another.",
      409,
    );
  if (saved.digest !== preview.digest)
    throw new DomainError(
      "This request was already used for a different notice.",
      409,
    );
  return id;
}
export async function campaignHistory(
  db: D1Database,
  workspace: string,
): Promise<CampaignView[]> {
  const campaigns = await db
    .prepare(
      "SELECT * FROM email_campaigns WHERE workspace = ? AND (id IN (SELECT id FROM email_campaigns WHERE workspace = ? ORDER BY created_at DESC, id DESC LIMIT 10) OR EXISTS (SELECT 1 FROM email_deliveries WHERE campaign_id = email_campaigns.id AND workspace = email_campaigns.workspace AND status = 'queued')) ORDER BY created_at DESC, id DESC",
    )
    .bind(workspace, workspace)
    .all<CampaignRow>();
  const result: CampaignView[] = [];
  for (const c of campaigns.results) {
    const deliveries = await db
      .prepare(
        "SELECT id, document, status, detail, claimed_at FROM email_deliveries WHERE workspace = ? AND campaign_id = ? ORDER BY id",
      )
      .bind(workspace, c.id)
      .all<DeliveryRow>();
    result.push({
      id: c.id,
      cycleId: c.cycle_id,
      kind: c.kind,
      mode: c.mode,
      createdAt: c.created_at,
      createdBy: c.created_by,
      deliveries: deliveries.results.map((row) => {
        const m = JSON.parse(row.document) as MailMessage;
        const stale =
          row.status === "processing" &&
          Date.parse(row.claimed_at || "") < Date.now() - 120000;
        return {
          id: row.id,
          name: m.name,
          recipient: m.recipient,
          role: m.role,
          status: stale ? "uncertain" : row.status,
          detail: stale
            ? "Processing was interrupted. Check the sender mailbox or message trace before sending again."
            : row.detail,
        };
      }),
    });
  }
  return result;
}
export async function claimDelivery(
  db: D1Database,
  workspace: string,
  campaignId: string,
  now = new Date(),
) {
  const candidate = await db
    .prepare(
      "SELECT id, document FROM email_deliveries WHERE workspace = ? AND campaign_id = ? AND status = 'queued' ORDER BY id LIMIT 1",
    )
    .bind(workspace, campaignId)
    .first<DeliveryRow>();
  if (!candidate) return null;
  const claimed = await db
    .prepare(
      "UPDATE email_deliveries SET status = 'processing', claimed_at = ? WHERE workspace = ? AND id = ? AND status = 'queued'",
    )
    .bind(now.toISOString(), workspace, candidate.id)
    .run();
  if (claimed.meta.changes !== 1) return null;
  return {
    id: candidate.id,
    message: JSON.parse(candidate.document) as MailMessage,
  };
}
export async function finishDelivery(
  db: D1Database,
  workspace: string,
  id: string,
  result: {
    status: "accepted" | "failed" | "uncertain" | "cancelled";
    detail: string;
  },
) {
  await db
    .prepare(
      "UPDATE email_deliveries SET status = ?, detail = ?, finished_at = ? WHERE workspace = ? AND id = ? AND status = 'processing'",
    )
    .bind(result.status, result.detail, new Date().toISOString(), workspace, id)
    .run();
}
export async function cancelQueued(
  db: D1Database,
  workspace: string,
  campaignId: string,
) {
  await db
    .prepare(
      "UPDATE email_deliveries SET status = 'cancelled', detail = 'Cancelled by an administrator before submission.', finished_at = ? WHERE workspace = ? AND campaign_id = ? AND status = 'queued'",
    )
    .bind(new Date().toISOString(), workspace, campaignId)
    .run();
}
