import { writeFile } from "node:fs/promises";
import { roleGuides, statusGuidance } from "../lib/guidance.ts";
import { applicationTitle, applicationSubtitle } from "../lib/branding.ts";

// Keep the step-by-step wording identical in the app and repository guides.
const files = {
  admin: "ADMIN_GUIDE",
  student: "STUDENT_GUIDE",
  supervisor: "SUPERVISOR_GUIDE",
};
const context =
  "Open the application address supplied by the department or follow the installation steps in the project overview. Local evaluation uses simulated sign-in; the optional hosted demonstration uses ChatGPT sign-in. In the demonstration, select a user role at the top of the application page. In a departmental pilot, each participant uses an individually assigned account. The public GitHub Pages simulator uses the same interface without sign-in; its changes last only in the current tab. See the [simulator walkthrough](SIMULATOR.md).\n";
for (const [role, guide] of Object.entries(roleGuides)) {
  const sections = [`# ${applicationTitle}`, `**${guide.title}**`, applicationSubtitle + ".", guide.intro, context];
  if (role === "admin")
    sections.push(
      "## Initial departmental setup",
      "Ask the system operator to create the participant accounts, assign supervisors and check access. Confirm the department's reporting dates, signature process and record retention arrangements before entering real student data. The People page lets you check the existing list. Adding accounts and changing assignments currently require the system operator.",
      "Once this setup is complete, the monthly routine below uses the app. Technical setup instructions are in the [deployment guide](DEPLOYMENT.md).",
    );
  for (const [i, step] of guide.steps.entries())
    sections.push(
      `## ${i + 1}. ${step.title}`,
      step.instruction,
      `**Expected outcome:** ${step.result}`,
    );
  sections.push(
    "## Record status and responsibilities",
    "| Status | Meaning | Next action |\n| --- | --- | --- |\n" +
      statusGuidance
        .map((s) => `| ${s.label} | ${s.meaning} | ${s.next} |`)
        .join("\n"),
  );
  sections.push(
    "## Data storage and access",
    "Meeting records are saved in the application database. In local or remote evaluation, that database is on the computer or VM running the application. The GitHub Pages simulator keeps fictional records only in tab memory; refresh or reset clears them. The assigned supervisor and authorised departmental administrators can read the student's meeting content and signatures. See [data storage and protection](DATA_STORAGE.md) for locations, access controls, retention and the institutional clearance record. Exported or printed copies require separate protection in the department's approved storage.",
  );
  sections.push(
    "## Absence requests and printed forms",
    "Use Absence requests to create, review and record an absence. Students sign the request, the assigned supervisor approves it, and the administrator records it after confirming notification of the Visa Compliance Office. See the [absence procedure](ABSENCE_REQUESTS.md). Print record and Print request generate PDFs using the supplied forms; see [printing instructions](PRINTING.md).",
    "## International students’ rights",
    "Open Student rights in the application for official UK legislation and guidance on fair treatment, accessibility, personal information, complaints and visa conditions. See the [rights guide](STUDENT_RIGHTS.md).",
    "## Procedural questions",
    "**How are reminders issued?** Administrators use Email participants to preview and issue notices through the configured Microsoft 365 mailbox. Students can use Share record link to contact their supervisor. The demonstration previews emails only. There is no scheduled reminder job. See [record links and Microsoft 365 email notices](EMAIL_AND_SHARING.md) for the procedure and ICT configuration.",
    "**How are completed records corrected?** Completed meeting records are read-only. Contact the department administrator and follow the agreed correction process. Recorded absence requests have a separate Amend request action that preserves the prior signed version.",
    "**What does Export register include?** It includes every student visible to your role for the selected month, regardless of search and status filters. The CSV contains names, student IDs, supervisors, meeting dates and formats, record status, next meeting dates, signing times and a content fingerprint. It excludes discussion notes, signature drawings and detailed history. It is a reporting extract, not a full backup.",
    "**How should a record version conflict be resolved?** Another window or user may have saved a change. Copy any unsaved notes before selecting Refresh record. Refreshing discards unsaved edits in the current window. Review the latest version before continuing.",
    "**Does Complete mean visa compliance has been confirmed?** Complete means that both signatures are saved on the same meeting record. The department assesses engagement under its approved monitoring plan. The app does not determine immigration status or submit reports to UKVI.",
    "[Imperial's engagement monitoring guidance](https://www.imperial.ac.uk/admin-services/student-records-and-data/for-staff/visa-compliance/engagement-monitoring/) · [Return to the project overview](../README.md)",
  );
  await writeFile(`docs/${files[role]}.md`, sections.join("\n\n") + "\n");
}
console.log("Updated the three user guides from the shared app wording.");
