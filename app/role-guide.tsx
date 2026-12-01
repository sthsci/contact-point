"use client";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Printer,
  ExternalLink,
  Info,
} from "lucide-react";
import type { Role } from "../lib/domain";
import { roleGuides, roleNames, statusGuidance } from "../lib/guidance";
import type { GuideAction } from "../lib/guidance";
import { useClientRuntime } from "./client-runtime";

export default function RoleGuide({
  role,
  demo,
  month,
  onAction,
}: {
  role: Role;
  demo: boolean;
  month?: string;
  onAction: (action: GuideAction) => void;
}) {
  const runtime = useClientRuntime();
  const [view, setView] = useState<Role>(role);
  const guide = roleGuides[view];
  return (
    <div className="role-guide">
      <div className="page-heading">
        <div>
          <span className="eyebrow">PROCEDURAL GUIDANCE</span>
          <h1>{guide.title}</h1>
          <p>{guide.intro}</p>
        </div>
        <button
          className="button secondary no-print"
          onClick={() => window.print()}
        >
          <Printer size={16} />
          Print guide
        </button>
      </div>
      <div
        className="guide-role-tabs segmented no-print"
        aria-label="Choose a user guide"
      >
        {(["admin", "student", "supervisor"] as Role[]).map((r) => (
          <button key={r} aria-pressed={r === view} onClick={() => setView(r)}>
            {roleNames[r]}
          </button>
        ))}
      </div>
      <div className="guide-context">
        <BookOpen size={18} />
        <p>
          {view === role ? (
            <>
              The action buttons open the relevant section of the workspace.{" "}
              {month ? (
                <>
                  Selected month: <strong>{month}</strong>.
                </>
              ) : (
                "No reporting month is open yet."
              )}
            </>
          ) : (
            <>
              You are reading the {roleNames[view].toLowerCase()} guide.{" "}
              {demo
                ? "Switch the demo perspective at the top of the page to try these actions."
                : "Your account retains its assigned permissions."}
            </>
          )}
        </p>
      </div>
      {view === "admin" && (
        <details className="guide-setup">
          <summary>Initial departmental setup</summary>
          <p>
            Ask the system operator to set up participant accounts, assign
            supervisors and check access. Confirm the department’s reporting
            dates, record retention and signature process before using real
            student data.
          </p>
          <p>
            The People page lets you check existing details. Account invitations
            and changes to assignments are not available in the interface yet.
          </p>
          <p>
            {runtime.simulator ? "This simulator uses fictional records and requires no sign-in." : "The hosted demo uses fictional records and ChatGPT sign-in."} Imperial single sign-on still requires integration.
          </p>
        </details>
      )}
      <ol className="guide-step-list">
        {guide.steps.map((step, i) => (
          <li key={step.title}>
            <span className="guide-step-number" aria-hidden="true">
              {i + 1}
            </span>
            <div className="guide-step-content">
              <h2>{step.title}</h2>
              <p>{step.instruction}</p>
              <div className="guide-result">
                <strong>Expected outcome</strong>
                <p>{step.result}</p>
              </div>
              {view === role && (
                <button
                  className="button secondary no-print"
                  disabled={
                    !month && !["people", "month"].includes(step.action)
                  }
                  onClick={() => onAction(step.action)}
                >
                  {step.button}
                  <ArrowRight size={15} />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
      <section className="panel guide-status">
        <div className="panel-heading">
          <div>
            <h2>Record status and responsibilities</h2>
            <p>Each status identifies the next required action.</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Meaning</th>
                <th>Next action</th>
              </tr>
            </thead>
            <tbody>
              {statusGuidance.map((s) => (
                <tr key={s.status}>
                  <td>
                    <span className={`badge badge-${s.status}`}>
                      <span />
                      {s.label}
                    </span>
                  </td>
                  <td>{s.meaning}</td>
                  <td>{s.next}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="guide-questions">
        <h2>Absence requests and printing</h2>
        <p>
          Open Absence requests from the navigation. Students enter their dates
          and sign the request. The assigned supervisor reviews and signs it.
          The administrator then records the request after confirming that the
          Visa Compliance Office has been notified through the department’s
          agreed procedure. Recording the request does not send that notification.
        </p>
        <p>
          If a return date is unknown, select the corresponding option and enter
          an estimated number of days. A recorded request can be amended by the
          student; the previous signed version remains in its history and the
          amended request requires fresh signatures.
        </p>
        <p>
          Save any changes before selecting Print record or Print request. The
          application fills the supplied form template and opens a PDF in a new
          tab. Use the PDF viewer to print it on A4 paper at actual size. Longer
          entries appear in full on continuation pages.
        </p>
      </section>
      <section className="guide-questions">
        <h2>Procedural questions</h2>
        <details>
          <summary>How are reminders issued?</summary>
          <p>
            Administrators use Email participants to preview and issue notices
            through the configured Microsoft 365 mailbox. Students can use Share
            record link to contact their supervisor. The demonstration previews
            emails only. There is no scheduled reminder job.
          </p>
        </details>
        <details>
          <summary>How are completed records corrected?</summary>
          <p>
            Completed meeting records are read-only. Contact the department
            administrator, who should follow the department’s agreed correction
            process. Absence requests have a separate Amend request action.
          </p>
        </details>
        <details>
          <summary>Which records are included in the register?</summary>
          <p>
            Export register includes all students visible to your role for
            the selected month, regardless of the search or status filter. Check
            the month before exporting.
          </p>
        </details>
        <details>
          <summary>How should a record version conflict be resolved?</summary>
          <p>
            Another window or user may have saved a change. Copy any unsaved
            notes before selecting Refresh record, then review the current
            version. Refreshing discards unsaved edits in the current window.
          </p>
        </details>
        <details>
          <summary>
            Does Complete mean visa compliance has been confirmed?
          </summary>
          <p>
            Complete means that both signatures are saved on the same meeting
            record. The department assesses engagement under its approved
            monitoring plan. The app does not determine immigration status or
            send reports to UKVI.
          </p>
        </details>
      </section>
      <div className="guide-boundary">
        <Info size={18} />
        <p>
          Supervisory meeting records support departmental engagement monitoring.{" "}
          <a
            href="https://www.imperial.ac.uk/admin-services/student-records-and-data/for-staff/visa-compliance/engagement-monitoring/"
            target="_blank"
            rel="noreferrer"
          >
            Read Imperial’s engagement monitoring guidance{" "}
            <ExternalLink size={12} />
          </a>
        </p>
      </div>
    </div>
  );
}
