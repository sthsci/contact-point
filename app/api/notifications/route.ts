import { env } from "cloudflare:workers";
import { DomainError } from "../../../lib/domain";
import { noticeKind, prepareNotice } from "../../../lib/notifications";
import { getWorkspaceContext } from "../../../lib/server/workspace";
import { privateJson, readJsonWrite } from "../../../lib/server/http";
import {
  mailConfiguration,
  dispatchMail,
} from "../../../lib/server/microsoft-mail";
import {
  campaignHistory,
  queueCampaign,
  claimDelivery,
  finishDelivery,
  cancelQueued,
  getCampaign,
} from "../../../lib/server/outbox";

export const dynamic = "force-dynamic";
async function adminContext(request: Request) {
  const c = await getWorkspaceContext(request);
  if (c.session.person.role !== "admin")
    throw new DomainError(
      "Only an administrator can issue email notices.",
      403,
    );
  return c;
}
function failure(error: unknown) {
  if (error instanceof DomainError)
    return privateJson({ error: error.message }, error.status);
  console.error(
    "Email notice request failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return privateJson(
    {
      error:
        "The email request could not be completed. Review the dispatch history before trying again.",
    },
    500,
  );
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function GET(request: Request) {
  try {
    const c = await adminContext(request);
    const { mode, reason, sender } = mailConfiguration(
      env,
      c.session.demo,
      new URL(request.url).origin,
    );
    return privateJson({
      mode,
      reason,
      sender,
      campaigns: await campaignHistory(c.db, c.key),
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    const body = await readJsonWrite(request, 10000);
    const c = await adminContext(request);
    const config = mailConfiguration(
      env,
      c.session.demo,
      new URL(request.url).origin,
    );
    const allowed: Record<string, string[]> = {
      preview: ["action", "cycleId", "kind"],
      create: ["action", "cycleId", "kind", "digest", "requestId"],
      process: ["action", "campaignId"],
      cancel: ["action", "campaignId"],
    };
    if (
      typeof body.action !== "string" ||
      !Object.hasOwn(allowed, body.action) ||
      Object.keys(body).some((k) => !allowed[body.action as string].includes(k))
    )
      throw new DomainError(
        "Invalid email request. Recipients and message text are selected by the server.",
      );
    if (body.action === "preview" || body.action === "create") {
      const kind = noticeKind(body.kind);
      if (typeof body.cycleId !== "string")
        throw new DomainError("Select a reporting month.");
      if (body.action === "create") {
        if (typeof body.requestId !== "string" || !uuid.test(body.requestId))
          throw new DomainError("Invalid request identifier.");
        const previous = await getCampaign(c.db, c.key, body.requestId);
        if (previous) {
          if (
            previous.digest !== body.digest ||
            previous.cycle_id !== body.cycleId ||
            previous.kind !== kind
          )
            throw new DomainError(
              "This request was already used for a different notice.",
              409,
            );
          return privateJson({ campaignId: previous.id });
        }
      }
      const preview = await prepareNotice(
        c.data,
        body.cycleId,
        kind,
        config.origin,
      );
      if (body.action === "preview") return privateJson(preview);
      if (body.digest !== preview.digest)
        throw new DomainError(
          "The recipients or notice details have changed. Preview the notice again before sending.",
          409,
        );
      const campaignId = await queueCampaign(
        c.db,
        c.key,
        preview,
        c.session,
        config.mode,
        body.requestId as string,
      );
      return privateJson({ campaignId });
    }
    if (typeof body.campaignId !== "string" || !uuid.test(body.campaignId))
      throw new DomainError("Invalid notice identifier.");
    const campaign = await getCampaign(c.db, c.key, body.campaignId);
    if (!campaign) throw new DomainError("Notice not found.", 404);
    if (body.action === "cancel") {
      await cancelQueued(c.db, c.key, campaign.id);
      return privateJson({ ok: true });
    }
    if (config.mode !== "microsoft365" || campaign.mode !== "microsoft365")
      throw new DomainError(
        "Live email delivery is unavailable in this environment.",
        403,
      );
    // Recheck the current roster, assignment, deadline and reminder eligibility
    // before claiming an approved message. Changed messages require a new review.
    const current = await prepareNotice(
      c.data,
      campaign.cycle_id,
      campaign.kind,
      config.origin,
    );
    const next = await claimDelivery(c.db, c.key, campaign.id);
    if (!next) return privateJson({ processed: false });
    const currentMessage = current.messages.find(
      (m) => m.personId === next.message.personId,
    );
    const outcome =
      JSON.stringify(currentMessage) !== JSON.stringify(next.message)
        ? {
            status: "cancelled" as const,
            detail:
              "The participant, record or notice details changed after approval. Prepare a new preview if a notice is still needed.",
          }
        : await dispatchMail(env, next.message);
    await finishDelivery(c.db, c.key, next.id, outcome);
    return privateJson({ processed: true, ...outcome });
  } catch (e) {
    return failure(e);
  }
}
