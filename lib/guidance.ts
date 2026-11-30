import type { Role, Status } from "./domain";

export type GuideAction =
  | "email"
  | "people"
  | "month"
  | "attention"
  | "export"
  | "records"
  | "start"
  | "queue";
export const roleNames: Record<Role, string> = {
  admin: "Administrator",
  student: "Student",
  supervisor: "Supervisor",
};
export const statusGuidance: {
  status: Status | "missing";
  label: string;
  meaning: string;
  next: string;
  owner: string;
}[] = [
  {
    status: "missing",
    label: "Not started",
    meaning: "The student has not created a record for the selected month.",
    next: "Ask the student to start their record.",
    owner: "Student",
  },
  {
    status: "draft",
    label: "Draft",
    meaning: "The student has saved details but has not signed them.",
    next: "Ask the student to complete and sign the record.",
    owner: "Student",
  },
  {
    status: "returned",
    label: "Changes requested",
    meaning: "The supervisor has asked the student to correct the record.",
    next: "Ask the student to read the feedback, update the record and sign again.",
    owner: "Student",
  },
  {
    status: "awaiting",
    label: "Awaiting supervisor",
    meaning:
      "The student has signed. The assigned supervisor has not yet signed.",
    next: "Ask the assigned supervisor to review the record.",
    owner: "Supervisor",
  },
  {
    status: "complete",
    label: "Complete",
    meaning: "Both signatures are retained on the same record version.",
    next: "No further signature is needed. Include the record in the monthly review.",
    owner: "No signature outstanding",
  },
];

export const roleGuides: Record<
  Role,
  {
    title: string;
    intro: string;
    steps: {
      title: string;
      instruction: string;
      result: string;
      action: GuideAction;
      button: string;
    }[];
  }
> = {
  admin: {
    title: "Administrator guide",
    intro:
      "Apply this procedure for each reporting month. Students submit supervisory meeting records, supervisors review and countersign them, and administrators monitor completion.",
    steps: [
      {
        title: "Review participant details",
        instruction:
          "Open People. Check each student's name, student ID and assigned supervisor. Ask the system operator to correct missing people or assignments before the month begins.",
        result:
          "Each student has the correct supervisor. Changes to accounts and assignments currently require the system operator.",
        action: "people",
        button: "Check people",
      },
      {
        title: "Open a reporting month",
        instruction:
          "Select Open a reporting month. Choose the month and the date by which records are due, then select Open month. Use Email participants to prepare the monthly notice.",
        result:
          "The new month appears in the month selector. Each student can create one record for that month. Email notices are reviewed and issued in the next step.",
        action: "month",
        button: "Open a reporting month",
      },
      {
        title: "Email students and supervisors",
        instruction:
          "Open Email participants, select the month and choose all participants or those with unfinished records. Select Preview notice and review the recipients, deadline and message. Select Email N participants to begin dispatch, and keep the page open. The demonstration instead offers Save preview to history and sends no email.",
        result:
          "The app submits individual messages through the configured Microsoft 365 mailbox. Dispatch history records the outcomes and lets you resume or cancel queued messages. Acceptance by Microsoft 365 does not confirm delivery. Ask ICT to review failed or uncertain outcomes before a new notice.",
        action: "email",
        button: "Email participants",
      },
      {
        title: "Review outstanding records",
        instruction:
          "Select the month on Overview, then select View unfinished records. Check the status and the Next action label. Contact the student for Not started, Draft or Changes requested. Contact the assigned supervisor for Awaiting supervisor. Email participants can prepare a reminder for students with unfinished records and their supervisors.",
        result:
          "Each outstanding record identifies the responsible participant and next action. Consult the record for feedback and revision history.",
        action: "attention",
        button: "View unfinished records",
      },
      {
        title: "Review and export the register",
        instruction:
          "Check the selected month and review any outstanding records. Select Export register to download the CSV. Keep it in the department's approved location and follow the department's reporting procedure.",
        result:
          "The export includes every student visible to your role for that month, including unfinished records. It excludes discussion notes and does not submit anything to UKVI.",
        action: "export",
        button: "Export register",
      },
    ],
  },
  student: {
    title: "Student guide",
    intro:
      "Submit one supervisory meeting record for each reporting month. The assigned supervisor reviews the version signed by the student.",
    steps: [
      {
        title: "Select the reporting month",
        instruction:
          "On Overview, choose the reporting month and select Record a meeting. If you have already started, select Open my record. Check your details and assigned supervisor.",
        result:
          "A draft record opens. Contact the department administrator if no reporting month is available or the supervisor assignment is incorrect.",
        action: "start",
        button: "Open my record",
      },
      {
        title: "Enter the meeting details",
        instruction:
          "Add the meeting date, format, supervisors present, discussion notes and next meeting date. Add any courses or training if relevant. Select Save draft before leaving if you are not ready to sign.",
        result:
          "Select Save draft to keep changes without submitting. You can return later. The next meeting date must follow the recorded meeting.",
        action: "start",
        button: "Continue my record",
      },
      {
        title: "Review and sign the record",
        instruction:
          "Review the details and select Sign & submit. Type your full name or draw your signature, confirm the declaration, then select Sign this record.",
        result:
          "The status becomes Awaiting supervisor. The details are locked and appear in your supervisor's review list. Select Share record link, then Copy link, and send it to your supervisor or administrator. They must sign in with an authorised account; signing alone does not send an email.",
        action: "start",
        button: "Review my record",
      },
      {
        title: "Confirm the record status",
        instruction:
          "If the status is Changes requested, read the feedback, update the record and sign again. If the status is Complete, both signatures are saved and no further signature is needed.",
        result:
          "Earlier signed versions remain in Record history. Contact the administrator if a completed record needs correction.",
        action: "records",
        button: "View my records",
      },
    ],
  },
  supervisor: {
    title: "Supervisor guide",
    intro:
      "Review supervisory meeting records submitted by your assigned students. Countersign the student-signed version or return it with a specific correction request.",
    steps: [
      {
        title: "Open the review list",
        instruction:
          "Choose the reporting month on Overview. Select Review next record or the Awaiting supervisor card. Open a student's record to read it.",
        result:
          "The list contains student-signed records for your assigned students. A student may share a record link, and the administrator may issue an email notice. Sign in with your assigned account to open either link; check the review list regularly.",
        action: "queue",
        button: "View records to review",
      },
      {
        title: "Review the meeting record",
        instruction:
          "Check the student, meeting date, format, discussion notes, training and next meeting date. Read the student's signature and any earlier feedback in Record history.",
        result:
          "You are reviewing the exact version signed by the student. You cannot edit their signed details.",
        action: "queue",
        button: "Open review list",
      },
      {
        title: "Sign or request a correction",
        instruction:
          "If the record is accurate, select Review & sign, add your signature and confirm the declaration. If it needs correction, select Request a change, explain what to update, then select Return to student.",
        result:
          "Signing marks the record Complete. Returning it marks Changes requested and allows the student to revise and sign again.",
        action: "queue",
        button: "Continue review",
      },
      {
        title: "Confirm the final status",
        instruction:
          "After you sign, check that the status is Complete. If you returned a record, review it again when it reappears under Awaiting supervisor.",
        result:
          "Both signatures refer to the same version. A completed record remains read-only.",
        action: "records",
        button: "View meeting records",
      },
    ],
  },
};
