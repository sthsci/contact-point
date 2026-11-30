import { DomainError } from "./domain.ts";
import type { WorkspaceData, Person } from "./domain.ts";
import { monthPath, recordPath } from "./links.ts";

export type NoticeKind = "opening" | "reminder";
export type MailMode = "disabled" | "preview" | "microsoft365";
export type DeliveryStatus =
  | "queued"
  | "processing"
  | "accepted"
  | "failed"
  | "uncertain"
  | "preview"
  | "cancelled";
export type MailMessage = {
  personId: string;
  name: string;
  role: "student" | "supervisor";
  recipient: string;
  subject: string;
  body: string;
};
export type NoticePreview = {
  cycleId: string;
  kind: NoticeKind;
  digest: string;
  messages: MailMessage[];
};
export type DeliveryView = {
  id: string;
  name: string;
  recipient: string;
  role: string;
  status: DeliveryStatus;
  detail: string | null;
};
export type CampaignView = {
  id: string;
  cycleId: string;
  kind: NoticeKind;
  mode: MailMode;
  createdAt: string;
  createdBy: string;
  deliveries: DeliveryView[];
};
export type MailOverview = {
  mode: MailMode;
  reason: string;
  sender: string | null;
  campaigns: CampaignView[];
};
export function noticeKind(value: unknown): NoticeKind {
  if (value !== "opening" && value !== "reminder")
    throw new DomainError(
      "Choose a monthly notice or an outstanding-record reminder.",
    );
  return value;
}
export function emailAddress(value: string) {
  return (
    typeof value === "string" &&
    value.length <= 254 &&
    /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/.test(
      value,
    )
  );
}
export async function prepareNotice(
  data: WorkspaceData,
  cycleId: string,
  kind: NoticeKind,
  origin: string,
): Promise<NoticePreview> {
  const cycle = data.cycles.find((c) => c.id === cycleId);
  if (!cycle) throw new DomainError("Select an available reporting month.");
  const students = data.people.filter(
    (p) =>
      p.role === "student" &&
      (kind === "opening" ||
        data.meetings.find((m) => m.studentId === p.id && m.cycleId === cycleId)
          ?.status !== "complete"),
  );
  const recipients = new Map<string, Person>();
  for (const student of students) {
    const supervisor = data.people.find(
      (p) => p.id === student.supervisorId && p.role === "supervisor",
    );
    if (!supervisor)
      throw new DomainError(
        "A student has no valid supervisor assignment. Ask the operator to correct the participant directory.",
      );
    recipients.set(student.id, student);
    recipients.set(supervisor.id, supervisor);
  }
  if (recipients.size > 500)
    throw new DomainError(
      "This pilot supports up to 500 recipients per notice. Ask the operator to arrange a larger deployment.",
    );
  const seen = new Set<string>();
  const date = new Date(cycle.due + "T12:00:00Z").toLocaleDateString("en-GB", {
    dateStyle: "long",
    timeZone: "Europe/London",
  });
  const messages: MailMessage[] = [...recipients.values()]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((p) => {
      const recipient = p.email?.trim().toLowerCase();
      if (!emailAddress(recipient) || seen.has(recipient))
        throw new DomainError(
          "Each participant needs a valid, distinct email address. Ask the operator to correct the participant directory.",
        );
      seen.add(recipient);
      const meeting =
        p.role === "student"
          ? data.meetings.find(
              (m) => m.studentId === p.id && m.cycleId === cycleId,
            )
          : undefined;
      const link =
        origin + (meeting ? recordPath(meeting.id) : monthPath(cycleId));
      const action =
        p.role === "student"
          ? "Please complete your supervisory meeting record, review the details and add your signature. Your assigned supervisor can then review and countersign it."
          : "Please review the supervisory meeting records for your assigned students and countersign the student-signed versions, or return them with a specific correction request.";
      return {
        personId: p.id,
        name: p.name,
        role: p.role as MailMessage["role"],
        recipient,
        subject: `${kind === "reminder" ? "Reminder: supervisory" : "Supervisory"} meeting records — ${cycle.label}`,
        body: `Dear ${p.name},\n\n${kind === "reminder" ? "This is a reminder about outstanding supervisory meeting records" : "Supervisory meeting records are open"} for ${cycle.label}.\n\nRecord deadline: ${date}.\n\n${action}\n\nOpen the departmental application:\n${link}\n\nSign in with your assigned account. This link does not grant access to a record. If you have already completed the required action, no further action is needed.\n\nPlease contact the department administrator if your details or supervisor assignment are incorrect.\n\nLife Sciences\nPostgraduate research administration`,
      };
    });
  const digestBytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify({ cycleId, kind, messages })),
  );
  const digest = [...new Uint8Array(digestBytes)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return { cycleId, kind, digest, messages };
}
