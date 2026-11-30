export type Role = "student" | "supervisor" | "admin";
export type Status = "draft" | "awaiting" | "returned" | "complete";
export type Person = {
  id: string;
  name: string;
  role: Role;
  email: string;
  cid?: string;
  supervisorId?: string;
  programme?: string;
};
export type Cycle = { id: string; label: string; due: string };
export type Fields = {
  meetingDate: string;
  format: string;
  supervisorsPresent: string;
  discussion: string;
  courses: string;
  nextMeeting: string;
};
export type Signature = {
  name: string;
  method: "typed" | "drawn";
  strokes: number[][][];
  signedAt: string;
  personId: string;
  identity: string;
  digest: string;
  declaration: string;
};
export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  identity: string;
  action: string;
  note?: string;
  snapshot?: {
    fields: Fields;
    studentSignature?: Signature;
    supervisorSignature?: Signature;
    revision: number;
  };
};
export type Meeting = {
  id: string;
  studentId: string;
  supervisorId: string;
  cycleId: string;
  fields: Fields;
  status: Status;
  revision: number;
  updatedAt: string;
  studentSignature?: Signature;
  supervisorSignature?: Signature;
  feedback?: string;
  history: AuditEvent[];
  sample?: boolean;
};
export type WorkspaceData = {
  people: Person[];
  cycles: Cycle[];
  meetings: Meeting[];
};
export type Session = { person: Person; identity: string; demo: boolean };
export type SignatureInput = {
  name?: unknown;
  method?: unknown;
  strokes?: unknown;
  consent?: unknown;
};
export type Command = {
  action: string;
  id?: string;
  cycleId?: string;
  revision?: number;
  fields?: Fields;
  signature?: SignatureInput;
  feedback?: string;
  cycle?: Cycle;
};
export type ClientData = WorkspaceData & {
  person: Person;
  demo: boolean;
  version: number;
};

export class DomainError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
export const formats = ["Face-to-face", "Video call", "Phone", "Email"];
export const studentDeclaration =
  "I confirm that this is an accurate record of the meeting and apply my electronic signature to this version.";
export const supervisorDeclaration =
  "I confirm that the meeting took place, that I have reviewed this record, and apply my electronic signature to this version.";
export const blankFields = (): Fields => ({
  meetingDate: "",
  format: "Face-to-face",
  supervisorsPresent: "",
  discussion: "",
  courses: "",
  nextMeeting: "",
});
export function londonDate(at = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}
export function validDate(s: unknown): s is string {
  return (
    typeof s === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(s) &&
    !Number.isNaN(Date.parse(s)) &&
    new Date(s).toISOString().slice(0, 10) === s
  );
}
export function bounded(
  value: unknown,
  label: string,
  max: number,
  required = false,
): string {
  if (
    typeof value !== "string" ||
    value.length > max ||
    (required && !value.trim())
  )
    throw new DomainError(
      `${label} ${required ? "is required and " : ""}must be at most ${max.toLocaleString()} characters.`,
    );
  return value.trim();
}
export function cleanFields(
  input: unknown,
  complete = false,
  now = new Date(),
): Fields {
  if (!input || typeof input !== "object")
    throw new DomainError("Meeting details are required.");
  const f = input as Record<string, unknown>;
  const result: Fields = {
    meetingDate: bounded(f.meetingDate, "Meeting date", 10, complete),
    format: bounded(f.format, "Meeting format", 30, true),
    supervisorsPresent: bounded(
      f.supervisorsPresent,
      "Supervisors present",
      400,
      complete,
    ),
    discussion: bounded(f.discussion, "Discussion notes", 12000, complete),
    courses: bounded(f.courses, "Training and courses", 4000),
    nextMeeting: bounded(f.nextMeeting, "Next meeting date", 10, complete),
  };
  if (!formats.includes(result.format))
    throw new DomainError("Choose a meeting format.");
  if (
    result.meetingDate &&
    (!validDate(result.meetingDate) || result.meetingDate > londonDate(now))
  )
    throw new DomainError(
      "The meeting date must be a real date, today or earlier.",
    );
  if (result.nextMeeting && !validDate(result.nextMeeting))
    throw new DomainError("Choose a valid next meeting date.");
  if (
    result.nextMeeting &&
    result.meetingDate &&
    result.nextMeeting <= result.meetingDate
  )
    throw new DomainError("The next meeting must be after this meeting.");
  return result;
}
export async function digestRecord(meeting: Meeting): Promise<string> {
  const payload = JSON.stringify({
    id: meeting.id,
    studentId: meeting.studentId,
    supervisorId: meeting.supervisorId,
    cycleId: meeting.cycleId,
    revision: meeting.revision,
    fields: meeting.fields,
  });
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload)),
    ),
  )
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export async function signAcknowledgement(
  input: SignatureInput | undefined,
  session: Session,
  digest: string,
  declaration: string,
  now: Date,
): Promise<Signature> {
  if (!input || input.consent !== true)
    throw new DomainError("Confirm the declaration before signing.");
  if (
    typeof input.name !== "string" ||
    input.name.trim().toLocaleLowerCase() !==
      session.person.name.toLocaleLowerCase()
  )
    throw new DomainError(
      `Enter your full name exactly as shown: ${session.person.name}.`,
    );
  if (input.method !== "typed" && input.method !== "drawn")
    throw new DomainError("Choose a signature method.");
  let strokes: number[][][] = [];
  if (input.method === "drawn") {
    if (
      !Array.isArray(input.strokes) ||
      input.strokes.length < 1 ||
      input.strokes.length > 100
    )
      throw new DomainError("Draw your signature before signing.");
    let points = 0;
    for (const stroke of input.strokes) {
      if (!Array.isArray(stroke) || stroke.length < 2 || stroke.length > 2000)
        throw new DomainError("Draw a complete signature.");
      for (const p of stroke) {
        if (
          !Array.isArray(p) ||
          p.length !== 2 ||
          p.some(
            (n) =>
              typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 1,
          )
        )
          throw new DomainError("Invalid signature coordinates.");
        points++;
      }
    }
    if (points > 8000)
      throw new DomainError(
        "The signature is too large. Clear it and try again.",
      );
    strokes = input.strokes as number[][][];
    if (
      strokes.every((s) =>
        s.every(
          (p) => Math.abs(p[0] - s[0][0]) + Math.abs(p[1] - s[0][1]) < 0.015,
        ),
      )
    )
      throw new DomainError("Draw a complete signature, rather than a dot.");
  }
  return {
    name: session.person.name,
    method: input.method,
    strokes,
    signedAt: now.toISOString(),
    personId: session.person.id,
    identity: session.identity,
    digest,
    declaration,
  };
}
async function sign(
  input: SignatureInput | undefined,
  session: Session,
  meeting: Meeting,
  now: Date,
) {
  return signAcknowledgement(
    input,
    session,
    await digestRecord(meeting),
    session.person.role === "student"
      ? studentDeclaration
      : supervisorDeclaration,
    now,
  );
}
export function scopeWorkspace(
  data: WorkspaceData,
  session: Session,
): WorkspaceData {
  if (session.person.role === "admin") return data;
  const ids = new Set(
    data.people
      .filter(
        (p) =>
          p.id === session.person.id ||
          (session.person.role === "supervisor" &&
            p.supervisorId === session.person.id),
      )
      .map((p) => p.id),
  );
  if (session.person.supervisorId) ids.add(session.person.supervisorId);
  return {
    cycles: data.cycles,
    people: data.people.filter((p) => ids.has(p.id)),
    meetings: data.meetings.filter((m) =>
      session.person.role === "student"
        ? m.studentId === session.person.id
        : m.supervisorId === session.person.id,
    ),
  };
}
export async function applyCommand(
  original: WorkspaceData,
  session: Session,
  command: Command,
  now = new Date(),
): Promise<{ data: WorkspaceData; meetingId?: string }> {
  const data = structuredClone(original);
  const p = session.person;
  const event = (action: string, note?: string): AuditEvent => ({
    id: crypto.randomUUID(),
    at: now.toISOString(),
    actor: p.name,
    identity: session.identity,
    action,
    ...(note ? { note } : {}),
  });
  if (command.action === "cycle") {
    if (p.role !== "admin")
      throw new DomainError(
        "Only the department team can open a reporting month.",
        403,
      );
    const cycle = command.cycle;
    if (
      !cycle ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(cycle.id) ||
      !validDate(cycle.due) ||
      cycle.due < `${cycle.id}-01`
    )
      throw new DomainError(
        "Choose a month and a deadline on or after its first day.",
      );
    if (data.cycles.some((c) => c.id === cycle.id))
      throw new DomainError("This reporting month is already open.", 409);
    data.cycles.push({
      id: cycle.id,
      due: cycle.due,
      label: new Date(`${cycle.id}-15T12:00:00Z`).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "Europe/London",
      }),
    });
    return { data };
  }
  if (command.action === "create") {
    if (p.role !== "student")
      throw new DomainError("Only students can start their own record.", 403);
    if (!data.cycles.some((c) => c.id === command.cycleId))
      throw new DomainError("Choose an open reporting month.");
    if (
      data.meetings.some(
        (m) => m.studentId === p.id && m.cycleId === command.cycleId,
      )
    )
      throw new DomainError("You already have a record for this month.", 409);
    if (
      !data.people.some(
        (s) => s.id === p.supervisorId && s.role === "supervisor",
      )
    )
      throw new DomainError("Ask the department to assign a supervisor.");
    const m: Meeting = {
      id: crypto.randomUUID(),
      studentId: p.id,
      supervisorId: p.supervisorId!,
      cycleId: command.cycleId!,
      status: "draft",
      revision: 1,
      updatedAt: now.toISOString(),
      fields: {
        ...blankFields(),
        supervisorsPresent: data.people.find((s) => s.id === p.supervisorId)!
          .name,
      },
      history: [event("Record started")],
    };
    data.meetings.push(m);
    return { data, meetingId: m.id };
  }
  const m = data.meetings.find((x) => x.id === command.id);
  if (!m || !scopeWorkspace(data, session).meetings.some((x) => x.id === m.id))
    throw new DomainError("Record not found.", 404);
  if (command.revision !== m.revision)
    throw new DomainError(
      "This record changed. Refresh it before continuing.",
      409,
    );
  if (command.action === "save" || command.action === "submit") {
    if (p.role !== "student" || p.id !== m.studentId)
      throw new DomainError(
        "Only the student can edit or submit this record.",
        403,
      );
    if (!["draft", "returned"].includes(m.status))
      throw new DomainError(
        "Signed records are locked. A supervisor can request a correction before signing.",
        409,
      );
    m.fields = cleanFields(command.fields, command.action === "submit", now);
    m.revision++;
    if (command.action === "submit") {
      m.studentSignature = await sign(command.signature, session, m, now);
      m.status = "awaiting";
      delete m.feedback;
      const e = event("Student signed");
      e.snapshot = {
        fields: structuredClone(m.fields),
        studentSignature: structuredClone(m.studentSignature),
        revision: m.revision,
      };
      m.history.push(e);
    } else {
      m.history.push(event("Draft saved"));
    }
  } else if (command.action === "approve" || command.action === "return") {
    if (p.role !== "supervisor" || p.id !== m.supervisorId)
      throw new DomainError(
        "Only the assigned supervisor can review this record.",
        403,
      );
    if (m.status !== "awaiting" || !m.studentSignature)
      throw new DomainError(
        "This record is not awaiting a supervisor signature.",
        409,
      );
    if (m.studentSignature.digest !== (await digestRecord(m)))
      throw new DomainError(
        "This record no longer matches the student signature. Contact the department.",
        409,
      );
    if (command.action === "approve") {
      m.supervisorSignature = await sign(command.signature, session, m, now);
      m.status = "complete";
      const e = event("Supervisor signed · record complete");
      e.snapshot = {
        fields: structuredClone(m.fields),
        studentSignature: structuredClone(m.studentSignature),
        supervisorSignature: structuredClone(m.supervisorSignature),
        revision: m.revision,
      };
      m.history.push(e);
    } else {
      const feedback = bounded(
        command.feedback,
        "A reason for the correction",
        2000,
        true,
      );
      const e = event("Changes requested", feedback);
      e.snapshot = {
        fields: structuredClone(m.fields),
        studentSignature: structuredClone(m.studentSignature),
        revision: m.revision,
      };
      m.history.push(e);
      m.feedback = feedback;
      m.status = "returned";
      m.revision++;
      delete m.studentSignature;
      delete m.supervisorSignature;
    }
  } else throw new DomainError("Unknown action.");
  m.updatedAt = now.toISOString();
  return { data, meetingId: m.id };
}
export function csvCell(value: string): string {
  // Neutralise spreadsheet formulas, including leading whitespace/control chars.
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}
