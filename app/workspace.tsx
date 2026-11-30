"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Leaf,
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
  Printer,
  ExternalLink,
} from "lucide-react";
import type {
  ClientData,
  Command,
  Fields,
  Meeting,
  Person,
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

const statusText: Record<Status | "missing", string> = {
  complete: "Complete",
  awaiting: "Awaiting supervisor",
  draft: "Draft",
  returned: "Changes requested",
  missing: "Not started",
};
const roleLabels = {
  admin: "Department",
  supervisor: "Supervisor",
  student: "Student",
};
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
  return (
    <div className="brand">
      <span className="brand-mark">
        <i />
        <i />
      </span>
      <span>
        contact<span className="brand-light">point</span>
        <small>LIFE SCIENCES</small>
      </span>
    </div>
  );
}

export default function Workspace() {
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
      const r = await fetch(`/api/workspace?persona=${role}`, {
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
      setCycleId((c) => c || body.cycles[body.cycles.length - 1]?.id || "");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load the workspace.",
      );
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load(persona);
  }, [persona, load]);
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
      const r = await fetch(`/api/workspace?persona=${persona}`, {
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
          ? "Signed and sent to your supervisor."
          : command.action === "approve"
            ? "Both signatures saved. Your record is complete."
            : command.action === "return"
              ? "Changes requested. The student can now update the record."
              : command.action === "cycle"
                ? "Reporting month opened."
                : command.action === "create"
                  ? "Your meeting record is ready."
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
    a.download = `contact-point-${cycle?.id || "records"}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("Monthly register exported. Discussion notes are excluded.");
  };
  if (auth)
    return (
      <div className="entry-page">
        <Brand />
        <div className="entry-card">
          <div className="entry-symbol">
            <Leaf size={32} />
          </div>
          <span className="eyebrow">
            A LITTLE LESS ADMIN. A LOT MORE RESEARCH.
          </span>
          <h1>
            Your meetings.
            <br />
            All in one place.
          </h1>
          <p>
            Record a supervisory meeting, sign together, and keep a clear
            history. No printing, scanning or uploading.
          </p>
          <a
            className="button"
            href="/signin-with-chatgpt?return_to=/"
            target="_top"
          >
            Open your workspace <ArrowRight size={18} />
          </a>
          <small>Independent demonstration · Fictional student records</small>
        </div>
        <p className="entry-footer">
          Built for a better Life Sciences workflow.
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
            <Leaf size={20} />
          </div>
          <div>
            Life Sciences<small>Postgraduate research</small>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {[
            { id: "overview", label: "Overview", icon: LayoutDashboard },
            { id: "records", label: "Meeting records", icon: ClipboardList },
            {
              id: "students",
              label: data?.person.role === "student" ? "My details" : "People",
              icon: Users,
            },
          ].map((item) => (
            <button
              key={item.id}
              aria-current={page === item.id && !selected ? "page" : undefined}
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
              Less paperwork.
              <br />
              <strong>More time for research.</strong>
            </p>
            <span>
              One form. Two signatures.
              <br />
              Everything in its place.
            </span>
          </div>
          <button className="help-button" onClick={() => move("help")}>
            <CircleHelp size={18} /> How it works <ChevronRight size={15} />
          </button>
          <div className="profile">
            <span className="avatar">
              {data ? initials(data.person.name) : "CP"}
            </span>
            <div>
              {data?.person.name || "Contact Point"}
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
                  ? "How it works"
                  : "Engagement records"}
            </span>
          </div>
          <div className="topbar-right">
            <span className="secure-label">
              <LockKeyhole size={13} /> Private workspace
            </span>
            <a
              href="/signout-with-chatgpt?return_to=/"
              target="_top"
              className="text-button"
            >
              Sign out
            </a>
          </div>
        </header>
        {data?.demo && (
          <div className="demo-bar">
            <div>
              <span className="demo-dot" />
              <strong>Explore the demo</strong>
              <span className="demo-explainer">
                Fictional records. Try all three perspectives.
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
          ) : data && page === "help" ? (
            <Help />
          ) : data && page === "students" ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">YOUR RESEARCH COMMUNITY</span>
                  <h1>
                    {data.person.role === "student"
                      ? "My details"
                      : "People & supervision"}
                  </h1>
                  <p>Everyone connected to your meeting records.</p>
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
                      ? "THE DEPARTMENT AT A GLANCE"
                      : data.person.role === "supervisor"
                        ? "A LITTLE LESS ADMIN"
                        : "YOUR RESEARCH, ON RECORD"}
                  </span>
                  <h1>
                    {page === "records"
                      ? "Meeting records"
                      : data.person.role === "admin"
                        ? "Every meeting matters."
                        : data.person.role === "supervisor"
                          ? `Hello, ${data.person.name}.`
                          : `Hello, ${data.person.name.split(" ")[0]}.`}
                  </h1>
                  <p>
                    {data.person.role === "admin"
                      ? "A clear view of student engagement. Without the paperwork."
                      : data.person.role === "supervisor"
                        ? "Review your students’ meetings and add your signature."
                        : "Keep your progress recorded. We’ll take care of the paperwork."}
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
                  {data.person.role === "student" ? (
                    <button
                      className="button"
                      disabled={busy || !cycle}
                      onClick={start}
                    >
                      {myRecord ? (
                        <ClipboardList size={16} />
                      ) : (
                        <Plus size={17} />
                      )}{" "}
                      {myRecord ? "Open my record" : "Record a meeting"}
                    </button>
                  ) : (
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
                    <span className="eyebrow">
                      YOUR {cycle?.label.toUpperCase()} RECORD
                    </span>
                    <h2>
                      {myRecord?.status === "complete"
                        ? "All signed. All sorted."
                        : myRecord?.status === "awaiting"
                          ? "Your supervisor has the next step."
                          : "A few minutes. One less thing to do."}
                    </h2>
                    <p>
                      {myRecord?.status === "complete"
                        ? "Both signatures are saved with your meeting record."
                        : "Add your meeting notes, sign online, and send to your supervisor."}
                    </p>
                  </div>
                  <button
                    className="button"
                    disabled={busy || !cycle}
                    onClick={start}
                  >
                    {myRecord ? "View record" : "Let’s get started"}
                    <ArrowRight size={17} />
                  </button>
                </div>
              )}
              {page === "overview" && (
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
                className={`overview-grid ${page === "records" ? "full-width" : ""}`}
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
                          ? "Spot what needs attention, at a glance."
                          : "One shared record, from start to signature."}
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
                      <option value="progress">In progress</option>
                      {Object.entries(statusText).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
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
                {page === "overview" && (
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
                          <Plus size={15} /> Open another month
                        </button>
                      )}
                    </section>
                    <section className="quick-note">
                      <span className="note-icon">
                        <BookOpen size={19} />
                      </span>
                      <h3>
                        Research first.
                        <br />
                        Paperwork, simplified.
                      </h3>
                      <p>
                        No attachments to find. No PDFs to chase. Just one clear
                        record, signed together.
                      </p>
                      <button
                        className="text-button"
                        onClick={() => move("help")}
                      >
                        See how it works <ArrowRight size={14} />
                      </button>
                    </section>
                  </aside>
                )}
              </div>
              <div className="page-footnote">
                <ShieldCheck size={14} />
                <span>
                  Record status tracks completion of this workflow. Engagement
                  decisions stay with the department.
                </span>
              </div>
            </>
          ) : null}
        </main>
        <footer className="app-footer">
          <span>
            Contact Point <span>·</span> Designed for Life Sciences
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
    <Modal title="Open a reporting month" onClose={onClose}>
      <p className="muted">
        Each student can record one supervisory meeting for this month. Set the
        date your department expects records.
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
          <button
            className="text-button no-print"
            onClick={() => window.print()}
          >
            <Printer size={15} /> Print record
          </button>
        </div>
      </div>
      <div className="record-heading">
        <div>
          <span className="eyebrow">SUPERVISORY MEETING REPORT</span>
          <h1>
            {editable
              ? "A little progress, recorded."
              : `${student.name}’s meeting`}
          </h1>
          <p>
            {editable
              ? "Capture the conversation. Agree the next steps. Sign together."
              : "The meeting, the next steps, and the people who confirmed it."}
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
      <div className="record-layout">
        <form className="meeting-form" onSubmit={submit}>
          <section className="form-section">
            <div className="section-label">
              <span>01</span>
              <div>
                <h2>The meeting</h2>
                <p>A few details to put the conversation in context.</p>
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
          <section className="form-section">
            <div className="section-label">
              <span>02</span>
              <div>
                <h2>The conversation</h2>
                <p>A useful record of progress, plans and support.</p>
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
          <section className="form-section">
            <div className="section-label">
              <span>03</span>
              <div>
                <h2>Signed, together.</h2>
                <p>Two signatures on the same version of the record.</p>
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
                  <PenLine size={16} /> Sign & send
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
                Send change request
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

function Help() {
  return (
    <div className="help-page">
      <span className="eyebrow">THE SHORT VERSION</span>
      <h1>
        A meeting. A record.
        <br />
        Two signatures.
      </h1>
      <p className="help-intro">
        A simpler way to keep a shared record of postgraduate supervision,
        designed around the Life Sciences meeting form.
      </p>
      <div className="help-steps">
        {[
          {
            icon: ClipboardList,
            label: "For students",
            title: "Capture the conversation.",
            text: "Choose the reporting month, enter the meeting details, add your notes and the next meeting date. Save a draft whenever you need.",
          },
          {
            icon: PenLine,
            label: "For supervisors",
            title: "Review. Sign. Done.",
            text: "Open a student’s submitted record. Request a correction or sign the same version with your typed name or a drawn signature.",
          },
          {
            icon: LayoutDashboard,
            label: "For the department",
            title: "See the whole picture.",
            text: "See completed, pending and missing records. Open reporting months, inspect the record history and export a monthly register.",
          },
        ].map((s) => (
          <article className="help-step" key={s.label}>
            <s.icon size={25} />
            <span className="eyebrow">{s.label}</span>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </article>
        ))}
      </div>
      <div className="help-info-grid">
        <section className="panel help-info">
          <h2>What happens to a signature?</h2>
          <p>
            Signing records your name, the time, your declaration and a
            fingerprint of the meeting details. A supervisor signs the same
            version. Signed content is locked.
          </p>
          <p>
            If a supervisor requests a correction, the old signed version stays
            in the history. The student updates the details and signs again.
            Completed records are read-only.
          </p>
        </section>
        <section className="panel help-info">
          <h2>Built to support the department</h2>
          <p>
            This prototype records supervision. It does not decide visa
            compliance, report to UKVI, or replace the department’s approved
            monitoring plan.
          </p>
          <p>
            The current demo uses fictional people and separate simulated roles.
            It sends no emails. Department mode supports invited accounts with
            assigned roles; university sign-in still needs institutional
            integration.
          </p>
          <a
            href="https://www.imperial.ac.uk/admin-services/student-records-and-data/for-staff/visa-compliance/engagement-monitoring/"
            target="_blank"
            rel="noreferrer"
            className="text-button"
          >
            Imperial’s engagement monitoring guidance <ExternalLink size={14} />
          </a>
        </section>
      </div>
      <div className="help-callout">
        <LockKeyhole size={22} />
        <p>
          <strong>No document uploads required.</strong> Meeting details and
          signatures are stored as compact database records. Exports and
          printing are available when needed.
        </p>
      </div>
    </div>
  );
}
