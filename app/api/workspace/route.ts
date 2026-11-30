import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { applyCommand, DomainError, scopeWorkspace } from "../../../lib/domain";
import type {
  WorkspaceData,
  Session,
  Command,
  Meeting,
} from "../../../lib/domain";
import { makeDemo } from "../../../lib/seed";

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
async function context(request: Request) {
  const user = await getChatGPTUser();
  if (!user) throw new DomainError("Sign in to open your workspace.", 401);
  if (!env.DB) throw new DomainError("The database is not configured.", 503);
  const db = env.DB;
  const mode = env.CONTACT_POINT_MODE ?? "demo";
  if (mode !== "demo" && mode !== "department")
    throw new DomainError(
      "Invalid workspace mode. Ask the operator to check configuration.",
      503,
    );
  const demo = mode === "demo";
  let key: string, personId: string;
  if (demo) {
    key = `demo:${user.userId}`;
    personId = new URL(request.url).searchParams.get("persona") || "admin";
    if (!["admin", "student", "supervisor"].includes(personId))
      throw new DomainError("Unknown demo view.");
  } else {
    const membership = await db
      .prepare(
        "SELECT workspace, person_id FROM memberships WHERE identity = ?",
      )
      .bind(user.userId)
      .first<{ workspace: string; person_id: string }>();
    if (!membership)
      throw new DomainError(
        "Your account has not been invited to this department. Ask the department administrator to add you.",
        403,
      );
    key = membership.workspace;
    personId = membership.person_id;
  }
  let row = await db
    .prepare("SELECT document, version FROM workspaces WHERE id = ?")
    .bind(key)
    .first<{ document: string; version: number }>();
  if (!row && demo) {
    const data = await makeDemo();
    const token = crypto.randomUUID();
    await db.batch([
      db
        .prepare(
          "INSERT OR IGNORE INTO workspaces (id, document, version, write_token) VALUES (?, ?, 0, ?)",
        )
        .bind(key, JSON.stringify({ ...data, meetings: [] }), token),
      ...data.meetings.map((m) =>
        db
          .prepare(
            "INSERT INTO records (id, workspace, student_id, supervisor_id, cycle_id, document) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM workspaces WHERE id = ? AND write_token = ?)",
          )
          .bind(
            m.id,
            key,
            m.studentId,
            m.supervisorId,
            m.cycleId,
            JSON.stringify(m),
            key,
            token,
          ),
      ),
    ]);
    row = await db
      .prepare("SELECT document, version FROM workspaces WHERE id = ?")
      .bind(key)
      .first<{ document: string; version: number }>();
  }
  if (!row)
    throw new DomainError(
      "The department workspace has not been provisioned.",
      503,
    );
  const data = JSON.parse(row.document) as WorkspaceData;
  const person = data.people.find((p) => p.id === personId);
  if (!person)
    throw new DomainError("Your membership is no longer active.", 403);
  const condition =
    person.role === "student"
      ? " AND student_id = ?"
      : person.role === "supervisor"
        ? " AND supervisor_id = ?"
        : "";
  const statement = db.prepare(
    `SELECT document FROM records WHERE workspace = ?${condition}`,
  );
  const recordRows = await (
    condition ? statement.bind(key, person.id) : statement.bind(key)
  ).all<{ document: string }>();
  data.meetings = recordRows.results.map(
    (r) => JSON.parse(r.document) as Meeting,
  );
  const session: Session = { person, identity: user.userId, demo };
  return { db, key, data, session, version: row.version };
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
    const c = await context(request);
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
    // Browser writes require an exact same-origin JSON request, even when signed in.
    if (request.headers.get("origin") !== new URL(request.url).origin)
      throw new DomainError("Cross-site writes are not allowed.", 403);
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      throw new DomainError("Send a JSON request.", 415);
    if (Number(request.headers.get("content-length") || 0) > 250000)
      throw new DomainError("The request is too large.", 413);
    const reader = request.body?.getReader();
    if (!reader) throw new DomainError("The request is empty.");
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 250000) {
        await reader.cancel();
        throw new DomainError("The request is too large.", 413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    let body: Command & { version?: number };
    try {
      body = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      throw new DomainError("The request contains invalid JSON.");
    }
    if (!body || typeof body !== "object")
      throw new DomainError("Invalid request.");
    const c = await context(request);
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
