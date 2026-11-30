import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../app/chatgpt-auth";
import { DomainError } from "../domain";
import type { WorkspaceData, Session, Meeting } from "../domain";
import { makeDemo } from "../seed";

export async function getWorkspaceContext(request: Request) {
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
