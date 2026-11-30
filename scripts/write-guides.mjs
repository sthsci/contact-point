import { writeFile } from "node:fs/promises";
import { roleGuides, statusGuidance } from "../lib/guidance.ts";

// Keep the step-by-step wording identical in the app and repository guides.
const files = {
  admin: "ADMIN_GUIDE",
  student: "STUDENT_GUIDE",
  supervisor: "SUPERVISOR_GUIDE",
};
const context =
  "The current demo uses fictional records. Sign in with ChatGPT and choose a perspective at the top of the page to try the workflow. In a departmental pilot, each person signs in to their own assigned account.\n";
for (const [role, guide] of Object.entries(roleGuides)) {
  const sections = [`# ${guide.title}`, guide.intro, context];
  if (role === "admin")
    sections.push(
      "## Before the first reporting month",
      "Ask the system operator to create the participant accounts, assign supervisors and check access. Confirm the department's reporting dates, signature process and record retention arrangements before entering real student data. The People page lets you check the existing list. Adding accounts and changing assignments currently require the system operator.",
      "Once this setup is complete, the monthly routine below uses the app. Technical setup instructions are in the [deployment guide](DEPLOYMENT.md).",
    );
  for (const [i, step] of guide.steps.entries())
    sections.push(
      `## ${i + 1}. ${step.title}`,
      step.instruction,
      `**What happens next:** ${step.result}`,
    );
  sections.push(
    "## What each status means",
    "| Status | Meaning | Next action |\n| --- | --- | --- |\n" +
      statusGuidance
        .map((s) => `| ${s.label} | ${s.meaning} | ${s.next} |`)
        .join("\n"),
  );
  sections.push(
    "## Common questions",
    "**How do I remind someone?** Use the contact details on People and send a reminder through your usual department channel. The app does not send reminders or notification emails.",
    "**Can I change a completed record?** Completed records are read-only. Contact the department administrator and follow the department's correction process. This version does not provide an amendment form.",
    "**What does Export register include?** It includes every student visible to your role for the selected month, regardless of search and status filters. The CSV contains names, student IDs, supervisors, meeting dates and formats, record status, next meeting dates, signing times and a content fingerprint. It excludes discussion notes, signature drawings and detailed history. It is a reporting extract, not a full backup.",
    "**What if the app says the record changed?** Another window or user may have saved a change. Copy any unsaved notes before selecting Refresh record. Refreshing discards unsaved edits in the current window. Review the latest version before continuing.",
    "**Does Complete mean visa compliance has been confirmed?** Complete means that both signatures are saved on the same meeting record. The department assesses engagement under its approved monitoring plan. The app does not determine immigration status or submit reports to UKVI.",
    "[Imperial's engagement monitoring guidance](https://www.imperial.ac.uk/admin-services/student-records-and-data/for-staff/visa-compliance/engagement-monitoring/) · [Return to the project overview](../README.md)",
  );
  await writeFile(`docs/${files[role]}.md`, sections.join("\n\n") + "\n");
}
console.log("Updated the three user guides from the shared app wording.");
