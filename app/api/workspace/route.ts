import { applyCommand, DomainError, scopeWorkspace } from "../../../lib/domain";
import type { Command } from "../../../lib/domain";
import { getWorkspaceContext } from "../../../lib/server/workspace";
import { readJsonWrite } from "../../../lib/server/http";

export const dynamic = "force-dynamic";
function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
function failure(error: unknown) {
  if (error instanceof DomainError)
    return json({ error: error.message }, error.status);
  // Avoid logging request contents, signatures or research information.
  console.error(
    "Academic engagement workspace request failed",
    error instanceof Error ? error.name : "UnknownError",
  );
  return json(
    {
      error:
        "The record could not be loaded or saved. Try again; if this continues, contact the administrator.",
    },
    500,
  );
}
export async function GET(request: Request) {
  try {
    const c = await getWorkspaceContext(request);
    return json({
      ...scopeWorkspace(c.data, c.session),
      person: c.session.person,
      demo: c.session.demo,
      version: c.version,
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    const body = await readJsonWrite(request) as Command & { version?: number };
    const c = await getWorkspaceContext(request);
    if (body.version !== c.version)
      throw new DomainError(
        "The workspace changed in another window. Refresh before saving; your edits are still in this window.",
        409,
      );
    const result = await applyCommand(c.data, c.session, body);
    const token = crypto.randomUUID();
    const update = c.db
      .prepare(
        "UPDATE workspaces SET document = ?, version = version + 1, write_token = ? WHERE id = ? AND version = ?",
      )
      .bind(
        JSON.stringify({ ...result.data, meetings: [] }),
        token,
        c.key,
        c.version,
      );
    const changed = result.data.meetings.find((m) => m.id === result.meetingId);
    const statements = [update];
    if (changed) {
      const document = JSON.stringify(changed);
      if (new TextEncoder().encode(document).length > 1500000)
        throw new DomainError(
          "This record has reached its history limit. Contact the administrator.",
          413,
        );
      statements.push(
        c.db
          .prepare(
            "INSERT INTO records (id, workspace, student_id, supervisor_id, cycle_id, document) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id = ? AND write_token = ?) ON CONFLICT(id) DO UPDATE SET document = excluded.document WHERE records.workspace = excluded.workspace",
          )
          .bind(
            changed.id,
            c.key,
            changed.studentId,
            changed.supervisorId,
            changed.cycleId,
            document,
            c.key,
            token,
          ),
      );
    }
    // D1 batches are transactional. The unique token gates the record write on
    // a successful version check, preventing lost updates across concurrent tabs.
    const saved = await c.db.batch(statements);
    if (saved[0].meta.changes !== 1)
      throw new DomainError(
        "Someone saved another change. Refresh and try again.",
        409,
      );
    return json({
      ...scopeWorkspace(result.data, c.session),
      person: c.session.person,
      demo: c.session.demo,
      version: c.version + 1,
      meetingId: result.meetingId,
    });
  } catch (e) {
    return failure(e);
  }
}
