"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Clock3,
  FileCheck2,
  Fingerprint,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
  PenLine,
  AlertCircle,
  Save,
} from "lucide-react";
import type {
  ClientData,
  Command,
  Fields,
  Meeting,
  Role,
  SignatureInput,
  Status,
} from "../lib/domain";
import {
  cleanFields,
  csvCell,
  formats,
  londonDate,
  studentDeclaration,
  supervisorDeclaration,
} from "../lib/domain";
import { Modal, SignDialog, SignatureStamp } from "./signature";
import RoleGuide from "./role-guide";
import EmailPanel from "./email-panel";
import AbsencePanel from "./absence-panel";
import PrintForm from "./print-form";
import ShareRecord from "./share-record";
import { signInPath, monthPath } from "../lib/links";
import { roleNames, statusGuidance } from "../lib/guidance";
import type { GuideAction } from "../lib/guidance";
import { applicationTitle, applicationSubtitle } from "../lib/branding";
import { useClientRuntime } from "./client-runtime";
import StudentRights from "./student-rights";

const statusText: Record<Status | "missing", string> = {
  complete: "Complete",
  awaiting: "Awaiting supervisor",
  draft: "Draft",
  returned: "Changes requested",
  missing: "Not started",
};
const roleLabels = roleNames;
const fmt = (date: string) =>
  date
    ? new Date(`${date.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/London",
      })
    : "Not set";
const initials = (name: string) =>
  name
    .replace(/^Dr /, "")
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");
function Badge({ status }: { status: Status | "missing" }) {
  return (
    <span className={`badge badge-${status}`}>
      <span />
      {statusText[status]}
    </span>
  );
}
function Brand() {
  const runtime = useClientRuntime();
  return (
    <div className="brand" aria-label={applicationTitle}>
      {/* Supplied institutional wordmark, displayed without recolouring. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="imperial-logo" src={runtime.path("/branding/imperial-college-london.png")} alt="Imperial College London" width="542" height="143" />
      <span className="brand-title">
        {applicationTitle}
        <small>POSTGRADUATE RESEARCH</small>
      </span>
    </div>
  );
}

export default function Workspace() {
  const runtime = useClientRuntime();
  const [data, setData] = useState<ClientData | null>(null);
  const [persona, setPersona] = useState<Role>("admin");
  const [page, setPage] = useState("overview");
  const [cycleId, setCycleId] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [auth, setAuth] = useState(false);
  const [cycleModal, setCycleModal] = useState(false);
  const dirty = useRef(false);
  const load = useCallback(async (role: Role) => {
    setLoading(true);
    setError("");
    try {
      const r = await runtime.request(`/api/workspace?persona=${role}`, {
        cache: "no-store",
      });
      const body = (await r.json()) as ClientData & {
        error?: string;
        meetingId?: string;
      };
      if (r.status === 401) {
        setAuth(true);
        setData(null);
        return;
      }
      if (!r.ok) throw new Error(body.error);
      setAuth(false);
      setData(body);
      const params = new URLSearchParams(window.location.search);
      const linkedId = params.get("record");
      const linkedMonth = params.get("month");
      if (params.has("absence")) { setSelected(null); setPage("absences"); }
      const linkedRecord = linkedId ? body.meetings.find(m => m.id === linkedId) : undefined;
      if (linkedId) {
        if (linkedRecord) { setSelected(linkedRecord.id); setCycleId(linkedRecord.cycleId); }
        else { setSelected(null); setError("This record is unavailable to your account. Check that you used the correct assigned account, or contact the department administrator."); }
      } else if (linkedMonth) {
        if (body.cycles.some(c => c.id === linkedMonth)) setCycleId(linkedMonth);
        else setError("This reporting month is unavailable. Contact the department administrator.");
      }
      setCycleId(
        (c) =>
          c ||
          body.cycles.find((month) => month.id === londonDate().slice(0, 7))
            ?.id ||
          body.cycles[body.cycles.length - 1]?.id ||
          "",
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load the workspace.",
      );
    } finally {
      setLoading(false);
    }
  }, [runtime]);
  useEffect(() => {
    // The role determines which server-scoped workspace must be fetched.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(persona);
  }, [persona, load]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [page, selected, persona]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  const leave = () => {
    if (
      dirty.current &&
      !window.confirm("Leave this record? Your unsaved changes will be lost.")
    )
      return false;
    dirty.current = false;
    return true;
  };
  const move = (next: string) => {
    if (!leave()) return;
    setSelected(null);
    window.history.replaceState(null, "", runtime.path(cycleId ? monthPath(cycleId) : "/"));
    setPage(next);
    setQuery("");
    setFilter("all");
    setError("");
  };
  const mutate = async (command: Command) => {
    if (!data) return null;
    setBusy(true);
    setError("");
    try {
      const r = await runtime.request(`/api/workspace?persona=${persona}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...command, version: data.version }),
      });
      const body = (await r.json()) as ClientData & {
        error?: string;
        meetingId?: string;
      };
      if (!r.ok) throw new Error(body.error);
      setData(body);
      dirty.current = false;
      setNotice(
        command.action === "submit"
          ? "Student signature saved. Your supervisor can now review the record."
          : command.action === "approve"
            ? "Both signatures saved. Your record is complete."
            : command.action === "return"
              ? "Changes requested. The student can now update the record."
              : command.action === "cycle"
                ? "Reporting month opened."
                : command.action === "create"
                  ? "Draft created. Enter the meeting details below."
                  : "Draft saved to your workspace.",
      );
      return body as ClientData & { meetingId?: string };
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The change could not be saved.",
      );
      return null;
    } finally {
      setBusy(false);
    }
  };
  const cycle =
    data?.cycles.find((c) => c.id === cycleId) ||
    data?.cycles[data.cycles.length - 1];
  const students = data?.people.filter((p) => p.role === "student") || [];
  const meetings = data?.meetings.filter((m) => m.cycleId === cycle?.id) || [];
  const rows = students.map((person) => ({
    person,
    meeting: meetings.find((m) => m.studentId === person.id),
  }));
  const counts = {
    complete: meetings.filter((m) => m.status === "complete").length,
    awaiting: meetings.filter((m) => m.status === "awaiting").length,
    draft: meetings.filter((m) => ["draft", "returned"].includes(m.status))
      .length,
    missing: students.length - meetings.length,
  };
  const filtered = rows.filter(
    ({ person, meeting }) =>
      `${person.name} ${person.cid}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "all" ||
        (filter === "attention" && meeting?.status !== "complete") ||
        (filter === "progress" &&
          ["draft", "returned"].includes(meeting?.status || "")) ||
        (meeting?.status || "missing") === filter),
  );
  const active = data?.meetings.find((m) => m.id === selected);
  const myRecord = data?.meetings.find(
    (m) => m.studentId === data.person.id && m.cycleId === cycle?.id,
  );
  const start = async () => {
    if (myRecord) {
      setSelected(myRecord.id);
      return;
    }
    const r = await mutate({ action: "create", cycleId: cycle?.id });
    if (r?.meetingId) setSelected(r.meetingId);
  };
  const exportCSV = () => {
    const lines = [
      [
        "Reporting month",
        "Student",
        "CID",
        "Supervisor",
        "Meeting date",
        "Meeting format",
        "Record status",
        "Next meeting",
        "Student signed at (UTC)",
        "Supervisor signed at (UTC)",
        "Content SHA-256",
      ],
    ];
    for (const { person, meeting: m } of rows)
      lines.push([
        cycle?.label || "",
        person.name,
        person.cid || "",
        data?.people.find((p) => p.id === person.supervisorId)?.name || "",
        m?.fields.meetingDate || "",
        m?.fields.format || "",
        statusText[m?.status || "missing"],
        m?.fields.nextMeeting || "",
        m?.studentSignature?.signedAt || "",
        m?.supervisorSignature?.signedAt || "",
        m?.supervisorSignature?.digest || m?.studentSignature?.digest || "",
      ]);
    const blob = new Blob(
      ["\ufeff" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8;" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `international-students-visa-compliance-${cycle?.id || "records"}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Monthly register exported. Discussion notes are excluded.");
  };
  const guideAction = (action: GuideAction) => {
    if (action === "month") {
      setError("");
      setCycleModal(true);
    } else if (action === "email") move("email");
    else if (action === "export") exportCSV();
    else if (action === "people") move("students");
    else if (action === "start") void start();
    else {
      move("records");
      if (action === "attention") setFilter("attention");
      if (action === "queue") setFilter("awaiting");
    }
  };
  const reviewQueue = meetings
    .filter((m) => m.status === "awaiting")
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  if (auth)
    return (
      <div className="entry-page">
        <Brand />
        <div className="entry-card">
          <div className="entry-symbol">
            <BookOpen size={32} strokeWidth={1.4} />
          </div>
          <span className="eyebrow">LIFE SCIENCES · POSTGRADUATE RESEARCH</span>
          <h1>{applicationTitle}</h1>
          <p>
            A departmental workspace for documenting academic engagement.
            Students submit supervisory meeting records, supervisors review and
            countersign them, and administrators monitor completion.
          </p>
          <a
            className="button"
            href={typeof window === "undefined" ? "/signin-with-chatgpt?return_to=/" : signInPath(window.location.pathname, window.location.search)}
            target="_top"
          >
            Open your workspace <ArrowRight size={18} />
          </a>
          <small>Independent demonstration · Fictional student records</small>
        </div>
        <p className="entry-footer">
          {applicationSubtitle}
        </p>
      </div>
    );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">DEPARTMENT WORKSPACE</div>
        <div className="department">
          <div className="department-icon">
            <BookOpen size={20} />
          </div>
          <div>
            Life Sciences<small>Postgraduate research</small>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {[
            { id: "overview", label: "Overview", icon: LayoutDashboard },
            { id: "records", label: "Meeting records", icon: ClipboardList },
            { id: "absences", label: "Absence requests", icon: CalendarDays },
            { id: "rights", label: "Student rights", icon: ShieldCheck },
            {
              id: "students",
              label: data?.person.role === "student" ? "My details" : "People",
              icon: Users,
            },
            ...(data?.person.role === "admin" ? [{ id: "email", label: "Email participants", icon: Mail }] : []),
            {
              id: "help",
              label:
                data?.person.role === "admin" ? "Admin guide" : "User guide",
              icon: BookOpen,
            },
          ].map((item) => (
            <button
              key={item.id}
              aria-current={page === item.id && !selected ? "page" : undefined}
              aria-label={item.label}
              onClick={() => move(item.id)}
            >
              <item.icon size={19} />
              {item.label}
              {item.id === "records" && counts.awaiting > 0 && (
                <span className="nav-count">{counts.awaiting}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="paperless-note">
            <span className="little-orbit">
              <CheckCheck size={19} />
            </span>
            <p>
              Academic engagement records
              <br />
              <strong>Student and supervisor verification</strong>
            </p>
            <span>
              Record the meeting, review the details,
              <br />
              then sign the same version.
            </span>
          </div>
          <button className="help-button" onClick={() => move("help")}>
            <CircleHelp size={18} /> Read the user guide{" "}
            <ChevronRight size={15} />
          </button>
          <div className="profile">
            <span className="avatar">
              {data ? initials(data.person.name) : "IS"}
            </span>
            <div>
              {data?.person.name || "Department workspace"}
              <small>
                {data ? roleLabels[data.person.role] : "Loading workspace"}
              </small>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-body">
        <header className="topbar">
          <div className="breadcrumb">
            Life Sciences <ChevronRight size={13} />
            <span>
              {selected
                ? "Meeting record"
                : page === "help"
                  ? "User guide"
                  : page === "rights" ? "Student rights" : page === "email" ? "Email participants" : page === "absences" ? "Absence requests" : "Engagement records"}
            </span>
          </div>
          <div className="topbar-right">
            <span className="secure-label">
              <LockKeyhole size={13} /> {runtime.simulator ? "Interactive simulator" : "Private workspace"}
            </span>
            {runtime.simulator ? <>
              <a className="text-button" href="https://github.com/sthsci/contact-point/blob/main/README.md" target="_blank" rel="noreferrer">DoLS README</a>
              <button className="text-button" onClick={() => {
                if (window.confirm("Reset the fictional simulator? This clears the changes made in this tab.")) runtime.reset?.();
              }}>Reset demo</button>
            </> : (
            <a
              href="/signout-with-chatgpt?return_to=/"
              target="_top"
              className="text-button"
            >
              Sign out
            </a>
            )}
          </div>
        </header>
        <section className="academic-masthead" aria-label="Application title">
          <p className="eyebrow">LIFE SCIENCES · POSTGRADUATE RESEARCH</p>
          <p className="academic-title">{applicationTitle}</p>
          <p className="academic-subtitle">{applicationSubtitle}</p>
        </section>
        {data?.demo && (
          <div className="demo-bar">
            <div>
              <span className="demo-dot" />
              <strong>{runtime.simulator ? "Interactive simulator" : "Demonstration environment"}</strong>
              <span className="demo-explainer">
                Fictional records · Select a user role
              </span>
            </div>
            <div
              className="segmented role-switch"
              aria-label="Demo perspective"
            >
              {(["admin", "supervisor", "student"] as Role[]).map((role) => (
                <button
                  key={role}
                  aria-pressed={persona === role}
                  disabled={busy || loading}
                  onClick={() => {
                    if (!leave()) return;
                    setSelected(null);
                    window.history.replaceState(null, "", runtime.path(cycleId ? monthPath(cycleId) : "/"));
                    setPersona(role);
                    setPage("overview");
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  {roleLabels[role]}
                </button>
              ))}
            </div>
          </div>
        )}
        <main id="main" className="main-content">
          {runtime.simulator && <details className="simulator-introduction" open={page === "overview" && !selected}>
            <summary>Try the workflow · fictional data only</summary>
            <p>Changes stay in this tab. Refreshing or Reset demo starts again. Email actions produce previews only. Use fictional details and signatures.</p>
            <ol>
              <li>Select Student, record a meeting, and sign as Alex Morgan.</li>
              <li>Select Supervisor, open Alex’s record, and countersign as Dr Maya Patel.</li>
              <li>Select Administrator to check completion, preview email notices and export the register.</li>
              <li>Try Absence requests, print either original form, or explore Student rights.</li>
            </ol>
            <a href={runtime.path("/simulator-guide.html")} target="_blank" rel="noreferrer">Step-by-step simulator guide</a>
          </details>}
          {error && !active && (
            <div className="error-banner" role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
              <button
                className="text-button"
                onClick={() => void load(persona)}
              >
                Retry
              </button>
            </div>
          )}
          {loading ? (
            <div className="loading">
              <LoaderCircle className="spin" size={26} />
              <h2>Opening your workspace…</h2>
              <p>Getting your meeting records ready.</p>
            </div>
          ) : data && active ? (
            <RecordEditor
              key={`${active.id}-${active.revision}-${active.status}`}
              meeting={active}
              data={data}
              busy={busy}
              error={error}
              onBack={() => {
                if (leave()) {
                  setSelected(null);
                  window.history.replaceState(null, "", runtime.path(monthPath(active.cycleId)));
                  setError("");
                }
              }}
              onDirty={(value) => {
                dirty.current = value;
              }}
              onMutate={mutate}
              onRefresh={async () => {
                if (leave()) await load(persona);
              }}
            />
          ) : data && page === "rights" ? (
            <StudentRights />
          ) : data && page === "absences" ? (
            <AbsencePanel data={data} persona={persona} onDirty={value => { dirty.current = value; }} />
          ) : data && page === "email" && data.person.role === "admin" ? (
            <EmailPanel cycles={data.cycles} cycleId={cycleId} onCycleChange={setCycleId} persona={persona} />
          ) : data && page === "help" ? (
            <RoleGuide
              role={data.person.role}
              demo={data.demo}
              month={cycle?.label}
              onAction={guideAction}
            />
          ) : data && page === "students" ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">PEOPLE AND ASSIGNMENTS</span>
                  <h1>
                    {data.person.role === "student"
                      ? "My details"
                      : "People & supervision"}
                  </h1>
                  <p>Check names, contact details and assigned supervisors.</p>
                </div>
              </div>
              <div className="people-grid">
                {data.people.map((p) => (
                  <article className="person-card" key={p.id}>
                    <span className="avatar large">{initials(p.name)}</span>
                    <h3>{p.name}</h3>
                    <span className="person-role">{roleLabels[p.role]}</span>
                    <p>{p.programme || "Life Sciences"}</p>
                    <span className="person-email">
                      <Mail size={14} />
                      {p.email}
                    </span>
                    {p.supervisorId && (
                      <div className="person-supervisor">
                        <span>Assigned supervisor</span>
                        <strong>
                          {
                            data.people.find((x) => x.id === p.supervisorId)
                              ?.name
                          }
                        </strong>
                      </div>
                    )}
                    {p.cid && <small>Student ID · {p.cid}</small>}
                  </article>
                ))}
              </div>
              <p className="fine-print">
                {data.demo
                  ? "These names and contact details are fictional. The demo does not send emails."
                  : "Contact your department administrator to update your details or supervisor assignment."}
              </p>
            </>
          ) : data ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">
                    {data.person.role === "admin"
                      ? "MONTHLY RECORD MANAGEMENT"
                      : data.person.role === "supervisor"
                        ? "SUPERVISOR REVIEW"
                        : "STUDENT RECORD"}
                  </span>
                  <h1>
                    {page === "records"
                      ? "Meeting records"
                      : data.person.role === "admin"
                        ? "Department overview"
                        : data.person.role === "supervisor"
                          ? "Records to review"
                          : "My meeting record"}
                  </h1>
                  <p>
                    {data.person.role === "admin"
                      ? "Select the reporting month, review completion and follow up outstanding records."
                      : data.person.role === "supervisor"
                        ? "Review supervisory meeting records for your assigned students and provide a countersignature."
                        : "Document your supervisory meeting and submit the record for review."}
                  </p>
                </div>
                <div className="heading-actions">
                  <label className="month-select">
                    <CalendarDays size={17} />
                    <select
                      aria-label="Reporting month"
                      value={cycle?.id || ""}
                      onChange={(e) => {
                        setCycleId(e.target.value);
                        setFilter("all");
                      }}
                    >
                      {data.cycles
                        .slice()
                        .reverse()
                        .map((c) => (
                          <option value={c.id} key={c.id}>
                            {c.label}
                          </option>
                        ))}
                    </select>
                    <ChevronDown size={13} />
                  </label>
                  {data.person.role === "admin" && <button className="button secondary" onClick={() => move("email")} disabled={!cycle}><Mail size={16}/>Email participants</button>}
                  {data.person.role !== "student" && (
                    <button
                      className="button secondary"
                      onClick={exportCSV}
                      disabled={!cycle}
                    >
                      <ArrowDownToLine size={16} /> Export register
                    </button>
                  )}
                </div>
              </div>
              {data.person.role === "student" && (
                <div className="student-callout">
                  <div className="student-callout-icon">
                    <PenLine size={27} />
                  </div>
                  <div>
                    <span className="eyebrow">REQUIRED ACTION</span>
                    <h2>
                      {!cycle
                        ? "Ask the administrator to open a month"
                        : myRecord?.status === "complete"
                          ? "Your record is complete"
                          : myRecord?.status === "awaiting"
                            ? "Awaiting your supervisor’s review"
                            : myRecord?.status === "returned"
                              ? "Update the record using your supervisor’s feedback"
                              : myRecord
                                ? "Finish your draft and sign"
                                : "Start your meeting record"}
                    </h2>
                    <p>
                      {!cycle
                        ? "A reporting month must be available before you can create a record."
                        : myRecord?.status === "complete"
                          ? "Both signatures are saved. No further signature is needed for this month."
                          : myRecord?.status === "awaiting"
                            ? "Your details are locked. Open the record and use Share record link to ask your assigned supervisor to review it."
                            : myRecord?.status === "returned"
                              ? "Read the change request, correct the details and sign the revised version."
                              : "Enter the meeting details, save your draft, then select Sign & submit when you are ready."}
                    </p>
                    {cycle && (
                      <small>
                        Reporting month: {cycle.label} · Due {fmt(cycle.due)}
                      </small>
                    )}
                  </div>
                  <button
                    className="button"
                    disabled={busy || !cycle}
                    onClick={start}
                  >
                    {myRecord ? "Open my record" : "Record a meeting"}
                    <ArrowRight size={17} />
                  </button>
                </div>
              )}
              {page === "overview" && data.person.role === "supervisor" && (
                <div className="role-next-step">
                  <div>
                    <span className="eyebrow">REQUIRED ACTION</span>
                    <h2>
                      {reviewQueue.length
                        ? `${reviewQueue.length} ${reviewQueue.length === 1 ? "record needs" : "records need"} your review`
                        : "No records are waiting for your signature"}
                    </h2>
                    <p>
                      {reviewQueue.length
                        ? "Review the meeting details, then sign or return the record with a correction request."
                        : "Student-signed records will appear here. You can still check drafts and completed records below."}
                    </p>
                  </div>
                  <button
                    className="button"
                    disabled={!reviewQueue.length}
                    onClick={() => setSelected(reviewQueue[0].id)}
                  >
                    Review next record
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
              {page === "overview" && data.person.role === "admin" && (
                <section
                  className="admin-routine"
                  aria-label="Monthly administration steps"
                >
                  <div className="admin-routine-heading">
                    <div>
                      <span className="eyebrow">MONTHLY ADMINISTRATION</span>
                      <h2>Monthly reporting procedure</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => move("help")}
                    >
                      Administrator guidance
                      <ArrowRight size={14} />
                    </button>
                  </div>
                  <div className="admin-routine-actions">
                    {[
                      {
                        n: 1,
                        title: "Check people",
                        detail: "Names and supervisors",
                        action: "people",
                      },
                      {
                        n: 2,
                        title: "Open a reporting month",
                        detail: "Month and deadline",
                        action: "month",
                      },
                      {
                        n: 3,
                        title: "Email participants",
                        detail: "Review and issue a notice",
                        action: "email",
                      },
                      {
                        n: 4,
                        title: "View unfinished records",
                        detail: "Responsible participant",
                        action: "attention",
                      },
                      {
                        n: 5,
                        title: "Export register",
                        detail: "Selected month, all students",
                        action: "export",
                      },
                    ].map((item) => (
                      <button
                        key={item.n}
                        disabled={
                          !cycle &&
                          ["email", "attention", "export"].includes(item.action)
                        }
                        onClick={() => guideAction(item.action as GuideAction)}
                      >
                        <span>{item.n}</span>
                        <div>
                          <strong>{item.title}</strong>
                          <small>{item.detail}</small>
                        </div>
                        <ChevronRight size={15} />
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {page === "overview" && data.person.role !== "student" && (
                <>
                  <div className="stats-grid">
                    {[
                      {
                        key: "complete",
                        label: "Completed records",
                        icon: FileCheck2,
                        sub: "Both signatures saved",
                      },
                      {
                        key: "awaiting",
                        label: "Awaiting supervisor",
                        icon: PenLine,
                        sub: "Ready for a signature",
                      },
                      {
                        key: "draft",
                        label: "In progress",
                        icon: ClipboardList,
                        sub: "With the student",
                      },
                      {
                        key: "missing",
                        label: "Not started",
                        icon: Clock3,
                        sub: "A record is still needed",
                      },
                    ].map((s) => (
                      <button
                        className={`stat-card stat-${s.key}`}
                        key={s.key}
                        onClick={() => {
                          setPage("records");
                          setFilter(s.key === "draft" ? "progress" : s.key);
                        }}
                      >
                        <span className="stat-top">
                          {s.label}
                          <s.icon size={18} />
                        </span>
                        <span className="stat-number">
                          {String(
                            counts[s.key as keyof typeof counts],
                          ).padStart(2, "0")}
                        </span>
                        <span className="stat-bottom">
                          {s.sub}
                          <ArrowRight size={14} />
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="progress-ribbon">
                    <div className="progress-label">
                      <span className="progress-check">
                        <CheckCheck size={18} />
                      </span>
                      <div>
                        <strong>
                          {counts.complete} of {students.length} records
                          complete
                        </strong>
                        <span>{cycle?.label || "No reporting month open"}</span>
                      </div>
                    </div>
                    <div
                      className="progress-track"
                      aria-label={`${counts.complete} of ${students.length} records complete`}
                    >
                      {rows.map(({ person, meeting }) => (
                        <span
                          title={`${person.name}: ${statusText[meeting?.status || "missing"]}`}
                          key={person.id}
                          className={`progress-segment segment-${meeting?.status || "missing"}`}
                        />
                      ))}
                    </div>
                    <span className="progress-percent">
                      {students.length
                        ? Math.round((counts.complete / students.length) * 100)
                        : 0}
                      %
                    </span>
                  </div>
                </>
              )}
              <div
                className={`overview-grid ${page === "records" || data.person.role === "student" ? "full-width" : ""}`}
              >
                <section className="panel records-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>
                        {page === "records"
                          ? "All records"
                          : data.person.role === "student"
                            ? "My monthly record"
                            : "This month’s records"}
                      </h2>
                      <p>
                        {data.person.role === "admin"
                          ? "Open a record to review its details, signatures and history."
                          : "Check the status to see who needs to act next."}
                      </p>
                    </div>
                    <button
                      className="icon-button"
                      aria-label="Refresh records"
                      onClick={() => void load(persona)}
                    >
                      <RefreshCw size={16} />
                    </button>
                  </div>
                  {data.person.role !== "student" && (
                    <div className="table-tools">
                      <label className="search">
                        <Search size={16} />
                        <input
                          placeholder="Find a student…"
                          aria-label="Find a student"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                        {query && (
                          <button
                            className="icon-button"
                            aria-label="Clear search"
                            onClick={() => setQuery("")}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </label>
                      <select
                        className="status-filter"
                        aria-label="Filter records by status"
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      >
                        <option value="all">All statuses</option>
                        <option value="attention">Unfinished records</option>
                        <option value="progress">In progress</option>
                        {Object.entries(statusText).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Meeting</th>
                          <th>Status</th>
                          <th>
                            <span className="sr-only">Open record</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(({ person, meeting: m }) => (
                          <tr key={person.id}>
                            <td>
                              <div className="student-cell">
                                <span
                                  className={`avatar avatar-${person.id.length % 3}`}
                                >
                                  {initials(person.name)}
                                </span>
                                <span>
                                  <strong>{person.name}</strong>
                                  <small>{person.cid}</small>
                                </span>
                              </div>
                            </td>
                            <td>
                              {m?.fields.meetingDate ? (
                                <>
                                  <span>
                                    {fmt(m.fields.meetingDate).replace(
                                      ` ${new Date(m.fields.meetingDate).getUTCFullYear()}`,
                                      "",
                                    )}
                                  </span>
                                  <small>{m.fields.format}</small>
                                </>
                              ) : (
                                <span className="muted">—</span>
                              )}
                            </td>
                            <td>
                              <Badge status={m?.status || "missing"} />
                              <small className="next-owner">
                                {m?.status === "complete"
                                  ? "No signature outstanding"
                                  : `Next action: ${statusGuidance.find((s) => s.status === (m?.status || "missing"))?.owner}`}
                              </small>
                            </td>
                            <td>
                              {m ? (
                                <button
                                  className="icon-button row-open"
                                  aria-label={`Open ${person.name}'s record`}
                                  onClick={() => {
                                    setError("");
                                    setSelected(m.id);
                                  }}
                                >
                                  <ArrowRight size={17} />
                                </button>
                              ) : data.person.id === person.id ? (
                                <button
                                  className="text-button"
                                  disabled={busy}
                                  onClick={start}
                                >
                                  Start <Plus size={15} />
                                </button>
                              ) : (
                                <span className="muted">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!filtered.length && (
                      <div className="empty-state">
                        <Search size={25} />
                        <h3>No records match</h3>
                        <p>Try another name or status.</p>
                        <button
                          className="text-button"
                          onClick={() => {
                            setQuery("");
                            setFilter("all");
                          }}
                        >
                          Clear filters
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="table-footer">
                    <span>
                      {filtered.length}{" "}
                      {filtered.length === 1 ? "student" : "students"} ·{" "}
                      {cycle?.label}
                    </span>
                    <span>
                      <ShieldCheck size={13} /> Saved in one place
                    </span>
                  </div>
                </section>
                {page === "overview" && data.person.role !== "student" && (
                  <aside className="right-column">
                    <section className="cycle-card">
                      <div className="cycle-card-top">
                        <span className="eyebrow">THIS REPORTING MONTH</span>
                        <CalendarDays size={19} />
                      </div>
                      <h2>{cycle?.label || "Get started"}</h2>
                      <p>
                        {cycle
                          ? `Records due ${fmt(cycle.due)}`
                          : "Open your first reporting month."}
                      </p>
                      <div className="workflow-steps">
                        <div>
                          <span>1</span>
                          <div>
                            <strong>Student records & signs</strong>
                            <small>Meeting notes, all in one form</small>
                          </div>
                        </div>
                        <div>
                          <span>2</span>
                          <div>
                            <strong>Supervisor reviews & signs</strong>
                            <small>A shared record of the meeting</small>
                          </div>
                        </div>
                        <div>
                          <span>
                            <Check size={13} />
                          </span>
                          <div>
                            <strong>Ready for the department</strong>
                            <small>Saved with a complete history</small>
                          </div>
                        </div>
                      </div>
                      <div className="cycle-footer">
                        <LockKeyhole size={13} />
                        <span>Signatures lock the record.</span>
                      </div>
                      {data.person.role === "admin" && (
                        <button
                          className="text-button"
                          onClick={() => setCycleModal(true)}
                        >
                          <Plus size={15} /> Open a reporting month
                        </button>
                      )}
                    </section>
                    <section className="quick-note">
                      <span className="note-icon">
                        <BookOpen size={19} />
                      </span>
                      <h3>Need help with a record?</h3>
                      <p>
                        Read the steps for your role, check what each status
                        means, and find out how to handle corrections.
                      </p>
                      <button
                        className="text-button"
                        onClick={() => move("help")}
                      >
                        Read the user guide <ArrowRight size={14} />
                      </button>
                    </section>
                  </aside>
                )}
              </div>
              <div className="page-footnote">
                <ShieldCheck size={14} />
                <span>
                  Record status documents completion of the submission process.
                  Assessment of academic engagement remains with the department.
                </span>
              </div>
            </>
          ) : null}
        </main>
        <footer className="app-footer">
          <span>
            {applicationTitle}
          </span>
          <span>Independent prototype · Not an official Imperial service</span>
        </footer>
      </div>
      {notice && (
        <div className="toast" role="status">
          <CheckCheck size={19} />
          {notice}
          <button
            className="icon-button"
            aria-label="Dismiss notification"
            onClick={() => setNotice("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {cycleModal && (
        <CycleDialog
          busy={busy}
          error={error}
          onClose={() => setCycleModal(false)}
          onSave={async (cycle) => {
            const r = await mutate({ action: "cycle", cycle });
            if (r) {
              setCycleId(cycle.id);
              setCycleModal(false);
            }
          }}
        />
      )}
    </div>
  );
}

function CycleDialog({
  busy,
  error,
  onClose,
  onSave,
}: {
  busy: boolean;
  error: string;
  onClose: () => void;
  onSave: (c: { id: string; label: string; due: string }) => void;
}) {
  const [month, setMonth] = useState("");
  const [due, setDue] = useState("");
  return (
    <Modal title="Open a reporting month" eyebrow="REPORTING PERIOD" onClose={onClose}>
      <p className="muted">
        Choose the month and the deadline for completed records. Each student
        can create one record for that month. After opening the month, use
        Email participants to review and issue a notice to students and supervisors.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ id: month, label: "", due });
        }}
      >
        <label className="field">
          Reporting month
          <input
            type="month"
            required
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
        <label className="field">
          Record deadline
          <input
            type="date"
            required
            min={month ? `${month}-01` : undefined}
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="inline-error">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button" disabled={busy}>
            {busy ? "Opening…" : "Open month"}
            <Plus size={16} />
          </button>
        </div>
      </form>
    </Modal>
  );
}

function RecordEditor({
  meeting,
  data,
  busy,
  error,
  onBack,
  onMutate,
  onDirty,
  onRefresh,
}: {
  meeting: Meeting;
  data: ClientData;
  busy: boolean;
  error: string;
  onBack: () => void;
  onMutate: (
    c: Command,
  ) => Promise<(ClientData & { meetingId?: string }) | null>;
  onDirty: (dirty: boolean) => void;
  onRefresh: () => void;
}) {
  const [fields, setFields] = useState<Fields>(meeting.fields);
  const [signing, setSigning] = useState(false);
  const [returning, setReturning] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [localError, setLocalError] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const student = data.people.find((p) => p.id === meeting.studentId)!;
  const supervisor = data.people.find((p) => p.id === meeting.supervisorId)!;
  const editable =
    data.person.id === meeting.studentId &&
    ["draft", "returned"].includes(meeting.status);
  const reviewable =
    data.person.id === meeting.supervisorId && meeting.status === "awaiting";
  const set = (key: keyof Fields, value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    onDirty(true);
    setIsDirty(true);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    try {
      cleanFields(fields, true);
      setSigning(true);
    } catch (e) {
      setLocalError((e as Error).message);
    }
  };
  const sign = async (signature: SignatureInput) => {
    const r = await onMutate({
      action: editable ? "submit" : "approve",
      id: meeting.id,
      revision: meeting.revision,
      fields,
      signature,
    });
    if (r) setSigning(false);
  };
  return (
    <>
      <div className="record-navigation">
        <button className="text-button" onClick={onBack}>
          <ArrowLeft size={16} /> Back to records
        </button>
        <div className="record-nav-right">
          <span className="muted">
            {data.cycles.find((c) => c.id === meeting.cycleId)?.label}
          </span>
          <ShareRecord id={meeting.id} demo={data.demo} unsaved={isDirty}/>
          <PrintForm
            key={`${meeting.id}-${meeting.revision}-${isDirty}`}
            meeting={meeting}
            student={student}
            unsaved={isDirty}
          />
        </div>
      </div>
      <div className="record-heading">
        <div>
          <span className="eyebrow">SUPERVISORY MEETING REPORT</span>
          <h1>
            {editable
              ? "Record your supervisory meeting"
              : `${student.name}’s meeting`}
          </h1>
          <p>
            {editable
              ? "Complete the three sections below. Save your draft before leaving, or sign when the details are ready."
              : "Review the meeting details, agreed next steps and signatures."}
          </p>
        </div>
        <Badge status={meeting.status} />
      </div>
      {meeting.sample && (
        <div className="sample-note">
          <span>EXAMPLE RECORD</span>Fictional meeting and sample signatures for
          demonstration.
        </div>
      )}
      {meeting.feedback && (
        <div className="feedback-banner">
          <AlertCircle size={20} />
          <div>
            <strong>Your supervisor requested a change</strong>
            <p>{meeting.feedback}</p>
            <small>Update the record and sign the new version.</small>
          </div>
        </div>
      )}
      {(error || localError) && (
        <div role="alert" className="error-banner">
          <AlertCircle size={18} />
          <span>{localError || error}</span>
          {error && (
            <button className="text-button" onClick={onRefresh}>
              Refresh record
            </button>
          )}
        </div>
      )}
      <nav
        className="form-section-nav no-print"
        aria-label="Meeting form sections"
      >
        <a href="#meeting-details">1. Meeting details</a>
        <a href="#meeting-notes">2. Discussion and next steps</a>
        <a href="#meeting-signatures">3. Review and sign</a>
      </nav>
      <div className="record-layout">
        <form className="meeting-form" onSubmit={submit}>
          <section className="form-section" id="meeting-details">
            <div className="section-label">
              <span>01</span>
              <div>
                <h2>The meeting</h2>
                <p>Check the participants, date and meeting format.</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="readonly-field">
                <span>Student</span>
                <strong>{student.name}</strong>
                <small>
                  {student.cid} · {student.programme}
                </small>
              </div>
              <div className="readonly-field">
                <span>Signing supervisor</span>
                <strong>{supervisor.name}</strong>
                <small>{supervisor.email}</small>
              </div>
              <label className="field">
                Date of meeting
                {editable && <span className="required">Required</span>}
                <input
                  type="date"
                  required={editable}
                  disabled={!editable}
                  max={londonDate()}
                  value={fields.meetingDate}
                  onChange={(e) => set("meetingDate", e.target.value)}
                />
              </label>
              <label className="field">
                Meeting format
                {editable && <span className="required">Required</span>}
                <select
                  disabled={!editable}
                  value={fields.format}
                  onChange={(e) => set("format", e.target.value)}
                >
                  {formats.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label className="field span-two">
                Supervisors present
                {editable && <span className="required">Required</span>}
                <input
                  required={editable}
                  disabled={!editable}
                  value={fields.supervisorsPresent}
                  maxLength={400}
                  onChange={(e) => set("supervisorsPresent", e.target.value)}
                />
                <small>
                  List everyone who attended. The assigned supervisor above
                  signs this record.
                </small>
              </label>
            </div>
            {fields.format !== "Face-to-face" && (
              <div className="gentle-note">
                <CircleHelp size={16} />
                <span>
                  Record the actual format. The department decides whether this
                  contact meets its monitoring plan.
                </span>
              </div>
            )}
          </section>
          <section className="form-section" id="meeting-notes">
            <div className="section-label">
              <span>02</span>
              <div>
                <h2>Discussion and next steps</h2>
                <p>Record the points discussed and any agreed actions.</p>
              </div>
            </div>
            <label className="field">
              Items discussed
              {editable && <span className="required">Required</span>}
              <textarea
                required={editable}
                disabled={!editable}
                rows={8}
                value={fields.discussion}
                maxLength={12000}
                placeholder="What progress did you review? What challenges came up? What did you agree to do next?"
                onChange={(e) => set("discussion", e.target.value)}
              />
              <small>
                Research progress, analysis, challenges and agreed next steps.
                Keep sensitive personal details out of meeting notes.
              </small>
            </label>
            <label className="field">
              Graduate School courses & training
              <span className="optional">Optional</span>
              <textarea
                disabled={!editable}
                rows={3}
                value={fields.courses}
                maxLength={4000}
                placeholder="List any courses or training attended, or leave blank if none."
                onChange={(e) => set("courses", e.target.value)}
              />
            </label>
            <label className="field next-meeting">
              Date of next meeting
              {editable && <span className="required">Required</span>}
              <input
                type="date"
                required={editable}
                disabled={!editable}
                min={
                  fields.meetingDate
                    ? new Date(Date.parse(fields.meetingDate) + 86400000)
                        .toISOString()
                        .slice(0, 10)
                    : undefined
                }
                value={fields.nextMeeting}
                onChange={(e) => set("nextMeeting", e.target.value)}
              />
            </label>
          </section>
          <section className="form-section" id="meeting-signatures">
            <div className="section-label">
              <span>03</span>
              <div>
                <h2>Review and sign</h2>
                <p>
                  The student signs first. The assigned supervisor reviews and
                  signs next.
                </p>
              </div>
            </div>
            <div className="signature-grid">
              <SignatureStamp
                label="Student signature"
                value={meeting.studentSignature}
              />
              <SignatureStamp
                label="Supervisor signature"
                value={meeting.supervisorSignature}
              />
            </div>
            {meeting.status === "complete" && (
              <div className="complete-note">
                <ShieldCheck size={20} />
                <div>
                  <strong>This record is complete and locked.</strong>
                  <p>
                    Both signatures confirm the same content. Contact the
                    department if a correction is needed.
                  </p>
                </div>
              </div>
            )}
          </section>
          {editable && (
            <div className="form-actions no-print">
              <span>
                <span className={`save-dot ${isDirty ? "unsaved" : ""}`} />
                {isDirty ? "Unsaved changes" : "Saved to your workspace"}
              </span>
              <div>
                <button
                  type="button"
                  className="button secondary"
                  disabled={busy}
                  onClick={async () => {
                    setLocalError("");
                    const r = await onMutate({
                      action: "save",
                      id: meeting.id,
                      revision: meeting.revision,
                      fields,
                    });
                    if (r) setIsDirty(false);
                  }}
                >
                  <Save size={16} />
                  {busy ? "Saving…" : "Save draft"}
                </button>
                <button className="button" disabled={busy}>
                  <PenLine size={16} /> Sign & submit
                </button>
              </div>
            </div>
          )}
          {reviewable && (
            <div className="form-actions no-print">
              <span>
                <LockKeyhole size={14} /> Student-signed version
              </span>
              <div>
                <button
                  type="button"
                  className="button secondary"
                  disabled={busy}
                  onClick={() => setReturning(true)}
                >
                  Request a change
                </button>
                <button
                  type="button"
                  className="button"
                  disabled={busy}
                  onClick={() => setSigning(true)}
                >
                  <PenLine size={16} /> Review & sign
                </button>
              </div>
            </div>
          )}
        </form>
        <aside className="record-aside">
          <section className="record-summary">
            <span className="eyebrow">RECORD PROGRESS</span>
            <ol className="record-progress">
              <li className="done">
                <span>
                  <Check size={13} />
                </span>
                <div>
                  Record started<small>Meeting details in one place</small>
                </div>
              </li>
              <li className={meeting.studentSignature ? "done" : ""}>
                <span>
                  {meeting.studentSignature ? <Check size={13} /> : "2"}
                </span>
                <div>
                  Student signature
                  <small>
                    {meeting.studentSignature
                      ? fmt(meeting.studentSignature.signedAt)
                      : "Waiting for the student"}
                  </small>
                </div>
              </li>
              <li className={meeting.supervisorSignature ? "done" : ""}>
                <span>
                  {meeting.supervisorSignature ? <Check size={13} /> : "3"}
                </span>
                <div>
                  Supervisor signature
                  <small>
                    {meeting.supervisorSignature
                      ? fmt(meeting.supervisorSignature.signedAt)
                      : "Waiting for the supervisor"}
                  </small>
                </div>
              </li>
            </ol>
            <div className="version-detail">
              <Fingerprint size={17} />
              <div>
                Version {meeting.revision}
                <small>Every signature is tied to this version.</small>
              </div>
            </div>
          </section>
          <section className="history-panel">
            <h3>Record history</h3>
            {meeting.history
              .slice()
              .reverse()
              .map((e) => (
                <div className="history-event" key={e.id}>
                  <span className="event-dot" />
                  <div>
                    <strong>{e.action}</strong>
                    <p>{e.actor}</p>
                    <small>
                      {new Date(e.at).toLocaleString("en-GB", {
                        timeZone: "Europe/London",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </small>
                    {e.note && <p className="history-note">{e.note}</p>}
                    {e.snapshot && (
                      <details>
                        <summary>
                          View signed version {e.snapshot.revision}
                        </summary>
                        <div className="snapshot">
                          <strong>
                            {fmt(e.snapshot.fields.meetingDate)} ·{" "}
                            {e.snapshot.fields.format}
                          </strong>
                          <p>{e.snapshot.fields.discussion}</p>
                          <p>
                            Training:{" "}
                            {e.snapshot.fields.courses || "None recorded"}
                          </p>
                          <p>
                            Next meeting: {fmt(e.snapshot.fields.nextMeeting)}
                          </p>
                          <small>
                            Signed by {e.snapshot.studentSignature?.name}
                            {e.snapshot.supervisorSignature
                              ? ` and ${e.snapshot.supervisorSignature.name}`
                              : ""}
                          </small>
                          <code>{e.snapshot.studentSignature?.digest}</code>
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              ))}
          </section>
          {meeting.studentSignature && (
            <details className="digest">
              <summary>
                <Fingerprint size={14} /> Content fingerprint
              </summary>
              <p>SHA-256 of the signed meeting details.</p>
              <code>{meeting.studentSignature.digest}</code>
              <small>
                This detects changed content; it is not an independently
                certified digital signature.
              </small>
            </details>
          )}
        </aside>
      </div>
      {signing && (
        <SignDialog
          name={data.person.name}
          declaration={editable ? studentDeclaration : supervisorDeclaration}
          busy={busy}
          error={error}
          onSign={sign}
          onClose={() => setSigning(false)}
        />
      )}
      {returning && (
        <Modal
          title="Request a change"
          onClose={() => !busy && setReturning(false)}
        >
          <p className="muted">
            Tell the student what to update. Their existing signature stays in
            the history; they’ll sign the revised record again.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await onMutate({
                action: "return",
                id: meeting.id,
                revision: meeting.revision,
                feedback,
              });
              if (r) setReturning(false);
            }}
          >
            <label className="field">
              What needs to change?
              <textarea
                required
                maxLength={2000}
                rows={4}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
            </label>
            {error && (
              <p className="inline-error" role="alert">
                {error}
              </p>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary"
                onClick={() => setReturning(false)}
              >
                Cancel
              </button>
              <button className="button" disabled={busy || !feedback.trim()}>
                Return to student
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
