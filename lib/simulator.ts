/** Browser-only evaluation adapter. No database, credentials or network transport. */
import { applyCommand, DomainError, scopeWorkspace } from "./domain.ts";
import type { Command, Session, WorkspaceData } from "./domain.ts";
import { applyAbsence, canReadAbsence } from "./absence.ts";
import type { AbsenceCommand, AbsenceRequest } from "./absence.ts";
import { noticeKind, prepareNotice } from "./notifications.ts";
import type { CampaignView } from "./notifications.ts";
import { makeDemo } from "./seed.ts";

export async function createSimulator(origin: string, now = new Date()) {
  let workspace: WorkspaceData = await makeDemo(now);
  let version = 1;
  const absences = new Map<string, AbsenceRequest>();
  const campaigns: (CampaignView & { digest: string })[] = [];
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  const overview = () => ({ mode: "preview", sender: null,
    reason: "Simulator: notices are previews only. No email is sent.", campaigns });
  // Serialise local writes so rapid clicks preserve the application's version rules.
  let tail: Promise<unknown> = Promise.resolve();
  async function handle(path: string, options?: RequestInit) {
    try {
      const url = new URL(path, "https://simulator.invalid");
      if (url.origin !== "https://simulator.invalid") throw new DomainError("External requests are unavailable in the simulator.", 403);
      const role = url.searchParams.get("persona") || "admin";
      const person = workspace.people.find(p => p.id === role);
      if (!person || !["admin", "supervisor", "student"].includes(role)) throw new DomainError("Choose a simulator role.");
      const session: Session = { person, demo: true, identity: `fictional-simulator-${person.id}` };
      const method = options?.method || "GET";
      if (!["GET", "POST"].includes(method)) throw new DomainError("Unsupported simulator action.", 405);
      const body = method === "POST" ? JSON.parse(String(options?.body || "{}")) : null;
      const client = () => ({ ...scopeWorkspace(workspace, session), person, demo: true, version });
      const visibleAbsences = () => [...absences.values()].filter(r => canReadAbsence(r, session)).reverse();
      if (url.pathname === "/api/workspace") {
        if (method === "GET") return json(client());
        if (body.version !== version) throw new DomainError("The workspace changed. Refresh before continuing.", 409);
        const result = await applyCommand(workspace, session, body as Command);
        workspace = result.data;
        version++;
        return json({ ...client(), meetingId: result.meetingId });
      }
      if (url.pathname === "/api/absences") {
        if (method === "GET") return json({ requests: visibleAbsences() });
        const command = body as AbsenceCommand;
        const id = command.action === "create" ? command.requestId : command.id;
        const original = id ? absences.get(id) || null : null;
        if (command.action === "create" && original) {
          if (person.role !== "student" || original.studentId !== person.id) throw new DomainError("Absence request not found.", 404);
          return json({ requests: visibleAbsences(), requestId: original.id });
        }
        const updated = await applyAbsence(original, workspace.people, session, command);
        absences.set(updated.id, updated);
        return json({ requests: visibleAbsences(), requestId: updated.id });
      }
      if (url.pathname === "/api/notifications") {
        if (person.role !== "admin") throw new DomainError("Only an administrator can preview email notices.", 403);
        if (method === "GET") return json(overview());
        if (!["preview", "create"].includes(body.action)) throw new DomainError("Live email delivery is unavailable in the simulator.", 403);
        const kind = noticeKind(body.kind);
        const preview = await prepareNotice(workspace, body.cycleId, kind, origin);
        if (body.action === "preview") return json(preview);
        if (typeof body.requestId !== "string" || !/^[0-9a-f-]{36}$/i.test(body.requestId)) throw new DomainError("Invalid notice identifier.");
        const existing = campaigns.find(c => c.id === body.requestId);
        if (existing) {
          if (existing.digest !== body.digest || existing.cycleId !== body.cycleId || existing.kind !== kind) throw new DomainError("This request was used for another notice.", 409);
          return json({ campaignId: existing.id });
        }
        if (body.digest !== preview.digest) throw new DomainError("The notice changed. Preview it again.", 409);
        const campaign = { id: body.requestId, cycleId: body.cycleId, kind, digest: preview.digest,
          mode: "preview" as const, createdAt: new Date().toISOString(), createdBy: person.name,
          deliveries: preview.messages.map(m => ({ id: crypto.randomUUID(), name: m.name,
            recipient: m.recipient, role: m.role, status: "preview" as const,
            detail: "Fictional simulator preview. No message was sent." })) };
        campaigns.unshift(campaign);
        return json({ campaignId: campaign.id });
      }
      throw new DomainError("This action is unavailable in the simulator.", 404);
    } catch (error) {
      return json({ error: error instanceof Error ? error.message : "The simulated action failed." }, error instanceof DomainError ? error.status : 400);
    }
  }
  return {
    request(path: string, options?: RequestInit) {
      const result = tail.then(() => handle(path, options));
      tail = result.catch(() => undefined);
      return result;
    },
  };
}
