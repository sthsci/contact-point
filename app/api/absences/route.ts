import { DomainError } from "../../../lib/domain";
import { applyAbsence, canReadAbsence } from "../../../lib/absence";
import type { AbsenceCommand, AbsenceRequest } from "../../../lib/absence";
import { getWorkspaceContext } from "../../../lib/server/workspace";
import { privateJson, readJsonWrite } from "../../../lib/server/http";

export const dynamic = "force-dynamic";
type Context = Awaited<ReturnType<typeof getWorkspaceContext>>;
async function list(c: Context) {
  const role = c.session.person.role;
  const condition =
    role === "admin"
      ? ""
      : role === "student"
        ? " AND student_id = ?"
        : " AND supervisor_id = ?";
  const statement = c.db.prepare(
    `SELECT document FROM absence_requests WHERE workspace = ?${condition} ORDER BY rowid DESC`,
  );
  const rows = await (
    condition
      ? statement.bind(c.key, c.session.person.id)
      : statement.bind(c.key)
  ).all<{ document: string }>();
  return rows.results.map((row) => JSON.parse(row.document) as AbsenceRequest);
}
function failure(e: unknown) {
  if (e instanceof DomainError)
    return privateJson({ error: e.message }, e.status);
  console.error(
    "Absence request failed",
    e instanceof Error ? e.name : "UnknownError",
  );
  return privateJson(
    {
      error:
        "The absence request could not be loaded or saved. Refresh and contact the administrator if this continues.",
    },
    500,
  );
}
export async function GET(request: Request) {
  try {
    const c = await getWorkspaceContext(request);
    return privateJson({ requests: await list(c) });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    const command = (await readJsonWrite(request)) as AbsenceCommand;
    const c = await getWorkspaceContext(request);
    const id = command.action === "create" ? command.requestId : command.id;
    if (typeof id !== "string" || id.length > 80)
      throw new DomainError("Invalid absence identifier.");
    const row = await c.db
      .prepare(
        "SELECT document FROM absence_requests WHERE workspace = ? AND id = ?",
      )
      .bind(c.key, id)
      .first<{ document: string }>();
    const original = row ? (JSON.parse(row.document) as AbsenceRequest) : null;
    if (command.action === "create" && original) {
      if (
        c.session.person.role !== "student" ||
        original.studentId !== c.session.person.id
      )
        throw new DomainError("Absence request not found.", 404);
      return privateJson({ requests: await list(c), requestId: original.id });
    }
    const updated = await applyAbsence(
      original,
      c.data.people,
      c.session,
      command,
    );
    const document = JSON.stringify(updated);
    if (new TextEncoder().encode(document).length > 1500000)
      throw new DomainError(
        "The request has reached its history limit. Contact the administrator.",
        413,
      );
    if (command.action === "create") {
      await c.db
        .prepare(
          "INSERT OR IGNORE INTO absence_requests (id, workspace, student_id, supervisor_id, revision, document) VALUES (?, ?, ?, ?, ?, ?)",
        )
        .bind(
          updated.id,
          c.key,
          updated.studentId,
          updated.supervisorId,
          updated.revision,
          document,
        )
        .run();
      const saved = await c.db
        .prepare(
          "SELECT document FROM absence_requests WHERE workspace = ? AND id = ?",
        )
        .bind(c.key, updated.id)
        .first<{ document: string }>();
      if (!saved || !canReadAbsence(JSON.parse(saved.document), c.session))
        throw new DomainError(
          "The request could not be created. Try again.",
          409,
        );
    } else {
      const result = await c.db
        .prepare(
          "UPDATE absence_requests SET revision = ?, document = ? WHERE workspace = ? AND id = ? AND revision = ?",
        )
        .bind(updated.revision, document, c.key, updated.id, command.revision)
        .run();
      if (result.meta.changes !== 1)
        throw new DomainError(
          "Another change was saved. Refresh before continuing.",
          409,
        );
    }
    return privateJson({ requests: await list(c), requestId: updated.id });
  } catch (e) {
    return failure(e);
  }
}
