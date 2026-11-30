import {
  bounded,
  DomainError,
  londonDate,
  signAcknowledgement,
  validDate,
} from "./domain.ts";
import type { Person, Session, Signature, SignatureInput } from "./domain.ts";

export type AbsenceStatus =
  | "draft"
  | "awaiting_supervisor"
  | "awaiting_admin"
  | "returned"
  | "recorded"
  | "declined"
  | "withdrawn";
export type AbsenceFields = {
  from: string;
  to: string;
  returnUnknown: boolean;
  daysRequested: number | null;
};
export type AbsenceNotification = { date: string; reference: string };
export type AbsenceSnapshot = {
  fields: AbsenceFields;
  contentRevision: number;
  studentName: string;
  studentCid: string;
  supervisorName: string;
  studentSignature?: Signature;
  supervisorSignature?: Signature;
  adminSignature?: Signature;
  notification?: AbsenceNotification;
};
export type AbsenceEvent = {
  id: string;
  at: string;
  actor: string;
  identity: string;
  action: string;
  note?: string;
  snapshot?: AbsenceSnapshot;
};
export type AbsenceRequest = AbsenceSnapshot & {
  id: string;
  studentId: string;
  supervisorId: string;
  status: AbsenceStatus;
  revision: number;
  updatedAt: string;
  feedback?: string;
  history: AbsenceEvent[];
};
export type AbsenceCommand = {
  action: string;
  id?: string;
  requestId?: string;
  revision?: number;
  fields?: AbsenceFields;
  signature?: SignatureInput;
  feedback?: string;
  notification?: { confirmed?: boolean; date?: string; reference?: string };
};
export const absenceLabels: Record<AbsenceStatus, string> = {
  draft: "Draft",
  awaiting_supervisor: "Awaiting supervisor",
  awaiting_admin: "Awaiting administrator",
  returned: "Changes requested",
  recorded: "Recorded and notification confirmed",
  declined: "Declined",
  withdrawn: "Withdrawn",
};
export const absenceStudentDeclaration =
  "I confirm that these are the dates and details of the absence I am requesting, and apply my electronic signature to this version.";
export const absenceSupervisorDeclaration =
  "I approve the absence requested in this version and apply my electronic signature.";
export const absenceAdminDeclaration =
  "I confirm that this request has been recorded and the Visa Compliance Office have been notified.";
export const blankAbsence = (): AbsenceFields => ({
  from: "",
  to: "",
  returnUnknown: false,
  daysRequested: null,
});
export function calendarDays(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
}
export function cleanAbsence(input: unknown, required: boolean): AbsenceFields {
  if (!input || typeof input !== "object")
    throw new DomainError("Enter the absence details.");
  const f = input as Record<string, unknown>;
  const from = bounded(f.from, "Start date", 10, required);
  const to = bounded(f.to, "Return date", 10);
  if (typeof f.returnUnknown !== "boolean")
    throw new DomainError("State whether the return date is known.");
  if ((from && !validDate(from)) || (to && !validDate(to)))
    throw new DomainError("Enter valid absence dates.");
  if (f.returnUnknown && to)
    throw new DomainError("Clear the return date when it is not yet known.");
  if (required && !to && !f.returnUnknown)
    throw new DomainError(
      "Enter a return date or select Return date not yet known.",
    );
  if (from && to && to < from)
    throw new DomainError("The return date cannot precede the start date.");
  const daysRequested = from && to ? calendarDays(from, to) : f.daysRequested;
  if (
    daysRequested !== null &&
    (!Number.isInteger(daysRequested) ||
      Number(daysRequested) < 1 ||
      Number(daysRequested) > 3660)
  )
    throw new DomainError(
      "Days requested must be a whole number between 1 and 3,660.",
    );
  if (required && !daysRequested)
    throw new DomainError("Enter the estimated number of days requested.");
  return {
    from,
    to,
    returnUnknown: f.returnUnknown,
    daysRequested: daysRequested as number | null,
  };
}
export function canReadAbsence(record: AbsenceRequest, session: Session) {
  const p = session.person;
  return (
    p.role === "admin" ||
    (p.role === "student"
      ? record.studentId === p.id
      : record.supervisorId === p.id)
  );
}
export async function digestAbsence(record: AbsenceRequest) {
  const payload = JSON.stringify({
    id: record.id,
    studentId: record.studentId,
    supervisorId: record.supervisorId,
    studentName: record.studentName,
    studentCid: record.studentCid,
    supervisorName: record.supervisorName,
    contentRevision: record.contentRevision,
    fields: record.fields,
  });
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
function snapshot(r: AbsenceRequest): AbsenceSnapshot {
  const {
    fields,
    contentRevision,
    studentName,
    studentCid,
    supervisorName,
    studentSignature,
    supervisorSignature,
    adminSignature,
    notification,
  } = r;
  return structuredClone({
    fields,
    contentRevision,
    studentName,
    studentCid,
    supervisorName,
    studentSignature,
    supervisorSignature,
    adminSignature,
    notification,
  });
}
export async function applyAbsence(
  original: AbsenceRequest | null,
  people: Person[],
  session: Session,
  command: AbsenceCommand,
  now = new Date(),
): Promise<AbsenceRequest> {
  const p = session.person;
  const event = (
    action: string,
    note?: string,
    record?: AbsenceRequest,
  ): AbsenceEvent => ({
    id: crypto.randomUUID(),
    at: now.toISOString(),
    actor: p.name,
    identity: session.identity,
    action,
    ...(note ? { note } : {}),
    ...(record ? { snapshot: snapshot(record) } : {}),
  });
  if (command.action === "create") {
    if (p.role !== "student")
      throw new DomainError(
        "Only students can start their own absence request.",
        403,
      );
    if (
      !command.requestId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        command.requestId,
      )
    )
      throw new DomainError("Invalid request identifier.");
    const supervisor = people.find(
      (x) => x.id === p.supervisorId && x.role === "supervisor",
    );
    if (!supervisor)
      throw new DomainError("Ask the administrator to assign a supervisor.");
    return {
      id: command.requestId,
      studentId: p.id,
      supervisorId: supervisor.id,
      studentName: p.name,
      studentCid: p.cid || "",
      supervisorName: supervisor.name,
      fields: blankAbsence(),
      contentRevision: 1,
      status: "draft",
      revision: 1,
      updatedAt: now.toISOString(),
      history: [event("Absence request started")],
    };
  }
  if (!original || !canReadAbsence(original, session))
    throw new DomainError("Absence request not found.", 404);
  if (command.revision !== original.revision)
    throw new DomainError(
      "This request changed. Refresh it before continuing.",
      409,
    );
  const r = structuredClone(original);
  const owner = p.role === "student" && p.id === r.studentId;
  const supervisor = p.role === "supervisor" && p.id === r.supervisorId;
  const reviewer =
    (supervisor && r.status === "awaiting_supervisor") ||
    (p.role === "admin" && r.status === "awaiting_admin");
  const clearSignatures = () => {
    delete r.studentSignature;
    delete r.supervisorSignature;
    delete r.adminSignature;
    delete r.notification;
  };
  if (["save", "submit"].includes(command.action)) {
    if (!owner)
      throw new DomainError(
        "Only the student can edit or submit this request.",
        403,
      );
    if (!["draft", "returned"].includes(r.status))
      throw new DomainError(
        "Signed requests are locked. Request a correction or start an amendment after recording.",
        409,
      );
    r.fields = cleanAbsence(command.fields, command.action === "submit");
    r.contentRevision++;
    if (command.action === "submit") {
      r.studentName = p.name;
      r.studentCid = p.cid || "";
      if (!r.studentCid)
        throw new DomainError(
          "Ask the administrator to add your CID before submitting.",
        );
      r.studentSignature = await signAcknowledgement(
        command.signature,
        session,
        await digestAbsence(r),
        absenceStudentDeclaration,
        now,
      );
      r.status = "awaiting_supervisor";
      delete r.feedback;
      r.history.push(event("Student signed absence request", undefined, r));
    } else r.history.push(event("Absence draft saved"));
  } else if (command.action === "approve") {
    if (!supervisor)
      throw new DomainError(
        "Only the assigned supervisor can approve this request.",
        403,
      );
    if (r.status !== "awaiting_supervisor" || !r.studentSignature)
      throw new DomainError(
        "This request is not awaiting supervisor approval.",
        409,
      );
    const digest = await digestAbsence(r);
    if (r.studentSignature.digest !== digest)
      throw new DomainError(
        "The request no longer matches the student signature.",
        409,
      );
    r.supervisorSignature = await signAcknowledgement(
      command.signature,
      session,
      digest,
      absenceSupervisorDeclaration,
      now,
    );
    r.status = "awaiting_admin";
    r.history.push(event("Supervisor approved absence", undefined, r));
  } else if (command.action === "record") {
    if (p.role !== "admin")
      throw new DomainError(
        "Only an administrator can record this request and confirm notification.",
        403,
      );
    if (
      r.status !== "awaiting_admin" ||
      !r.studentSignature ||
      !r.supervisorSignature
    )
      throw new DomainError(
        "Supervisor approval is required before recording.",
        409,
      );
    const digest = await digestAbsence(r);
    if (
      r.studentSignature.digest !== digest ||
      r.supervisorSignature.digest !== digest
    )
      throw new DomainError(
        "The request no longer matches its signatures.",
        409,
      );
    const n = command.notification;
    if (n?.confirmed !== true || !validDate(n.date) || n.date > londonDate(now))
      throw new DomainError(
        "Confirm that you have notified the Visa Compliance Office and enter the actual notification date.",
      );
    r.notification = {
      date: n.date,
      reference: bounded(
        n.reference,
        "Notification reference or channel",
        300,
        true,
      ),
    };
    r.adminSignature = await signAcknowledgement(
      command.signature,
      session,
      digest,
      absenceAdminDeclaration,
      now,
    );
    r.status = "recorded";
    r.history.push(
      event(
        "Administrator recorded request and confirmed notification",
        r.notification.reference,
        r,
      ),
    );
  } else if (["return", "decline"].includes(command.action)) {
    if (!reviewer)
      throw new DomainError(
        "Only the responsible reviewer can return or decline this request.",
        403,
      );
    const reason = bounded(command.feedback, "Reason", 2000, true);
    r.history.push(
      event(
        command.action === "return"
          ? "Changes requested"
          : "Absence request declined",
        reason,
        r,
      ),
    );
    r.status = command.action === "return" ? "returned" : "declined";
    r.feedback = reason;
    if (command.action === "return") {
      clearSignatures();
      r.contentRevision++;
    }
  } else if (command.action === "amend") {
    if (!owner || r.status !== "recorded")
      throw new DomainError(
        "The student can amend a recorded request. Pending requests must be returned for correction.",
        403,
      );
    const reason = bounded(command.feedback, "Amendment reason", 2000, true);
    r.history.push(
      event(
        "Student started an amendment; renewed approval required",
        reason,
        r,
      ),
    );
    clearSignatures();
    r.contentRevision++;
    r.status = "draft";
    r.feedback = reason;
  } else if (command.action === "withdraw") {
    if (
      !owner ||
      !["draft", "returned", "awaiting_supervisor", "awaiting_admin"].includes(
        r.status,
      )
    )
      throw new DomainError(
        "Only the student can withdraw a pending request.",
        403,
      );
    r.history.push(event("Student withdrew absence request", undefined, r));
    r.status = "withdrawn";
  } else throw new DomainError("Unknown absence action.");
  r.revision++;
  r.updatedAt = now.toISOString();
  return r;
}
