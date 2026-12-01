"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCheck,
  FilePenLine,
  Plus,
  RefreshCw,
  Save,
} from "lucide-react";
import type { ClientData, SignatureInput } from "../lib/domain";
import { londonDate, validDate } from "../lib/domain";
import {
  absenceAdminDeclaration,
  absenceLabels,
  absenceStudentDeclaration,
  absenceSupervisorDeclaration,
  calendarDays,
  cleanAbsence,
} from "../lib/absence";
import type {
  AbsenceCommand,
  AbsenceFields,
  AbsenceRequest,
} from "../lib/absence";
import { Modal, SignDialog, SignatureStamp } from "./signature";
import PrintForm from "./print-form";
import ShareRecord from "./share-record";
import { useClientRuntime } from "./client-runtime";

const displayDate = (date: string) =>
  date
    ? new Date(date.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-GB", {
        dateStyle: "medium",
        timeZone: "Europe/London",
      })
    : "Not yet known";
export default function AbsencePanel({
  data,
  persona,
  onDirty,
}: {
  data: ClientData;
  persona: string;
  onDirty: (value: boolean) => void;
}) {
  const runtime = useClientRuntime();
  const [requests, setRequests] = useState<AbsenceRequest[]>([]),
    [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [filter, setFilter] = useState("all");
  const [notice, setNotice] = useState("");
  const newId = useRef<string | null>(null);
  const endpoint = `/api/absences?persona=${persona}`;
  const read = useCallback(async () => {
    const response = await runtime.request(endpoint, { cache: "no-store" });
    const body = (await response.json()) as {
      requests: AbsenceRequest[];
      error?: string;
    };
    if (!response.ok) throw new Error(body.error);
    return body.requests;
  }, [endpoint, runtime]);
  useEffect(() => {
    let alive = true;
    void read()
      .then((items) => {
        if (!alive) return;
        setRequests(items);
        const id = new URLSearchParams(window.location.search).get("absence");
        if (id) {
          if (items.some((r) => r.id === id)) setSelected(id);
          else
            setError(
              "This absence request is unavailable to your account. Check your assigned account or contact the administrator.",
            );
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [read]);
  const refresh = async () => {
    setError("");
    try {
      setRequests(await read());
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const mutate = async (command: AbsenceCommand) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await runtime.request(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(command),
      });
      const body = (await response.json()) as {
        requests: AbsenceRequest[];
        requestId: string;
        error?: string;
      };
      if (!response.ok) throw new Error(body.error);
      setRequests(body.requests);
      setSelected(body.requestId);
      onDirty(false);
      setNotice(
        command.action === "record"
          ? "Request recorded. Your confirmation of notification has been retained."
          : command.action === "approve"
            ? "Supervisor approval saved. The administrator can now record the request."
            : command.action === "submit"
              ? "Student signature saved. The request is awaiting the assigned supervisor."
              : command.action === "amend"
                ? "Amendment started. Updated details require fresh signatures."
                : "Absence request saved.",
      );
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const active = requests.find((r) => r.id === selected);
  const visible = requests.filter(
    (r) =>
      filter === "all" ||
      (filter === "attention"
        ? ["awaiting_supervisor", "awaiting_admin", "returned"].includes(
            r.status,
          )
        : r.status === filter),
  );
  return (
    <>
      {notice && (
        <div className="email-notice" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="error-banner" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}
      {active ? (
        <AbsenceEditor
          key={`${active.id}-${active.revision}`}
          request={active}
          data={data}
          busy={busy}
          error={error}
          onDirty={onDirty}
          onMutate={mutate}
          onRefresh={refresh}
          onBack={() => {
            setSelected(null);
            window.history.replaceState(null, "", runtime.path("/"));
            setError("");
            setNotice("");
          }}
        />
      ) : (
        <>
          <div className="page-heading">
            <div>
              <span className="eyebrow">POSTGRADUATE RESEARCH</span>
              <h1>Absence requests</h1>
              <p>
                {data.person.role === "student"
                  ? "Request permission for an absence and follow its review and recording."
                  : "Review requested absences and track supervisor approval and administrative recording."}
              </p>
            </div>
            {data.person.role === "student" && (
              <button
                className="button"
                disabled={busy || loading}
                onClick={async () => {
                  newId.current ??= crypto.randomUUID();
                  if (
                    await mutate({ action: "create", requestId: newId.current })
                  )
                    newId.current = null;
                }}
              >
                <Plus size={16} />
                Request an absence
              </button>
            )}
          </div>
          <div className="absence-process">
            <span>
              <b>1</b> Student requests and signs
            </span>
            <span>
              <b>2</b> Supervisor approves
            </span>
            <span>
              <b>3</b> Administrator records and confirms notification
            </span>
          </div>
          <div className="absence-instructions">
            <CalendarDays size={20} />
            <p>
              The supplied form asks students to submit at least two weeks
              before the requested absence and to avoid making bookings before
              approval. If the return date is unknown, provide it as soon as
              possible. Consult the department for urgent requests.
            </p>
          </div>
          <section className="email-card">
            <div className="email-history-heading">
              <h2>
                {data.person.role === "student"
                  ? "My requests"
                  : "Department requests"}
              </h2>
              <button
                className="text-button"
                disabled={busy || loading}
                onClick={() => void refresh()}
              >
                <RefreshCw size={15} />
                Refresh requests
              </button>
            </div>
            <label className="field absence-filter">
              Show requests
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All statuses</option>
                <option value="attention">Awaiting action</option>
                {Object.entries(absenceLabels).map(([key, label]) => (
                  <option value={key} key={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {loading ? (
              <p>Loading absence requests…</p>
            ) : !visible.length ? (
              <div className="absence-empty">
                <FilePenLine size={30} />
                <h3>
                  {requests.length
                    ? "No requests match this status"
                    : "No absence requests yet"}
                </h3>
                <p>
                  {data.person.role === "student"
                    ? "Select Request an absence to begin. Your saved request will appear here."
                    : "Requests appear here when students create them. Only the assigned roles can act at each stage."}
                </p>
              </div>
            ) : (
              <div className="absence-list">
                {visible.map((r) => (
                  <button
                    className="absence-list-row"
                    key={r.id}
                    onClick={() => {
                      setSelected(r.id);
                      setNotice("");
                      setError("");
                    }}
                  >
                    <span>
                      <strong>{r.studentName}</strong>
                      <small>
                        {r.studentCid} · {r.supervisorName}
                      </small>
                    </span>
                    <span>
                      {r.fields.from
                        ? displayDate(r.fields.from)
                        : "Dates not entered"}{" "}
                      → {displayDate(r.fields.to)}
                      <small>
                        {r.fields.daysRequested ?? "—"} calendar days{" "}
                        {r.fields.returnUnknown ? "(estimated)" : ""}
                      </small>
                    </span>
                    <span className={`absence-status absence-${r.status}`}>
                      {absenceLabels[r.status]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
function AbsenceEditor({
  request: r,
  data,
  busy,
  error,
  onDirty,
  onMutate,
  onBack,
  onRefresh,
}: {
  request: AbsenceRequest;
  data: ClientData;
  busy: boolean;
  error: string;
  onDirty: (v: boolean) => void;
  onMutate: (c: AbsenceCommand) => Promise<boolean>;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [fields, setFields] = useState<AbsenceFields>(r.fields),
    [dirty, setDirty] = useState(false),
    [signing, setSigning] = useState(false),
    [localError, setLocalError] = useState("");
  const [decision, setDecision] = useState<
      "return" | "decline" | "amend" | null
    >(null),
    [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false),
    [notificationDate, setNotificationDate] = useState(londonDate()),
    [reference, setReference] = useState("");
  const owner =
    data.person.id === r.studentId && data.person.role === "student";
  const editable = owner && ["draft", "returned"].includes(r.status);
  const supervisor =
    data.person.id === r.supervisorId &&
    data.person.role === "supervisor" &&
    r.status === "awaiting_supervisor";
  const administrator =
    data.person.role === "admin" && r.status === "awaiting_admin";
  const set = (patch: Partial<AbsenceFields>) => {
    const value = { ...fields, ...patch };
    if (validDate(value.from) && validDate(value.to) && value.to >= value.from)
      value.daysRequested = calendarDays(value.from, value.to);
    setFields(value);
    setDirty(true);
    onDirty(true);
  };
  const leave = () => {
    if (
      dirty &&
      !window.confirm("Leave this request? Unsaved changes will be lost.")
    )
      return;
    onDirty(false);
    onBack();
  };
  const sign = async (input: SignatureInput) => {
    if (
      await onMutate({
        action: editable ? "submit" : supervisor ? "approve" : "record",
        id: r.id,
        revision: r.revision,
        ...(editable ? { fields } : {}),
        signature: input,
        ...(administrator
          ? { notification: { confirmed, date: notificationDate, reference } }
          : {}),
      })
    )
      setSigning(false);
  };
  const prepare = () => {
    setLocalError("");
    try {
      if (editable) cleanAbsence(fields, true);
      if (
        administrator &&
        (!confirmed || !validDate(notificationDate) || !reference.trim())
      )
        throw new Error(
          "Confirm the completed notification and enter its date and reference or channel before signing.",
        );
      setSigning(true);
    } catch (e) {
      setLocalError((e as Error).message);
    }
  };
  const datesKnown = !!fields.from && !!fields.to && !fields.returnUnknown;
  return (
    <>
      <div className="record-navigation">
        <button className="text-button" onClick={leave}>
          <ArrowLeft size={16} />
          Back to absence requests
        </button>
        <div className="record-nav-right">
          <ShareRecord
            id={r.id}
            demo={data.demo}
            unsaved={dirty}
            kind="absence"
          />
          <PrintForm key={`${r.id}-${r.revision}-${dirty}`} absence={r} unsaved={dirty} />
        </div>
      </div>
      <div className="record-heading">
        <div>
          <span className="eyebrow">PGR ABSENCE REQUEST</span>
          <h1>
            {owner
              ? "My absence request"
              : `${r.studentName}’s absence request`}
          </h1>
          <p>
            Student signature, supervisor approval and administrative recording
            are retained on the same request.
          </p>
        </div>
        <span className={`absence-status absence-${r.status}`}>
          {absenceLabels[r.status]}
        </span>
      </div>
      {r.feedback && (
        <div className="feedback-banner">
          <AlertCircle size={20} />
          <div>
            <strong>Review or amendment note</strong>
            <p>{r.feedback}</p>
          </div>
        </div>
      )}
      <section className="email-card">
        <h2>Student and supervisor</h2>
        <dl className="absence-details">
          <dt>Student</dt>
          <dd>{r.studentName}</dd>
          <dt>CID</dt>
          <dd>{r.studentCid || "Not recorded; contact the administrator"}</dd>
          <dt>Assigned supervisor</dt>
          <dd>{r.supervisorName}</dd>
        </dl>
      </section>
      <section className="email-card">
        <h2>Requested absence</h2>
        <div className="absence-field-grid">
          <label className="field">
            From
            <input
              type="date"
              value={fields.from}
              disabled={!editable || busy}
              onChange={(e) => set({ from: e.target.value })}
            />
          </label>
          <label className="field">
            To
            <input
              type="date"
              value={fields.to}
              min={fields.from || undefined}
              disabled={!editable || busy || fields.returnUnknown}
              onChange={(e) => set({ to: e.target.value })}
            />
          </label>
        </div>
        <label className="absence-checkbox">
          <input
            type="checkbox"
            checked={fields.returnUnknown}
            disabled={!editable || busy}
            onChange={(e) =>
              set({
                returnUnknown: e.target.checked,
                ...(e.target.checked ? { to: "" } : {}),
              })
            }
          />
          Return date not yet known
        </label>
        <label className="field absence-days">
          {datesKnown
            ? "Days requested (calendar days)"
            : "Estimated days requested"}
          <input
            type="number"
            min={1}
            max={3660}
            step={1}
            value={fields.daysRequested ?? ""}
            readOnly={datesKnown}
            disabled={!editable || busy}
            onChange={(e) =>
              set({
                daysRequested: e.target.value ? Number(e.target.value) : null,
              })
            }
          />
        </label>
        <p className="fine-print">
          Known dates are counted inclusively, including weekends. An unknown
          return date requires an estimated number of days. After recording, use
          Amend request to confirm or change dates; fresh approval and recording
          are required.
        </p>
        {editable &&
          fields.from &&
          calendarDays(londonDate(), fields.from) < 15 && (
            <p className="absence-timing">
              The requested start is less than two weeks away or has passed.
              Contact the department promptly. The request can still be
              submitted for review.
            </p>
          )}
      </section>
      <section className="email-card">
        <h2>Signatures and recording</h2>
        <div className="absence-signatures">
          <SignatureStamp label="Student" value={r.studentSignature} />
          <SignatureStamp label="Supervisor" value={r.supervisorSignature} />
          <SignatureStamp label="PGR administrator" value={r.adminSignature} />
        </div>
        {administrator && (
          <div className="absence-admin-confirm">
            <h3>Confirm the completed notification</h3>
            <p>
              Notify the Visa Compliance Office through the approved
              departmental process before completing this section. This action
              records your confirmation; it does not send that notification.
            </p>
            <label className="absence-checkbox">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                disabled={busy}
              />
              I have notified the Visa Compliance Office about this request.
            </label>
            <div className="absence-field-grid">
              <label className="field">
                Notification date
                <input
                  type="date"
                  value={notificationDate}
                  max={londonDate()}
                  disabled={busy}
                  onChange={(e) => setNotificationDate(e.target.value)}
                />
              </label>
              <label className="field">
                Notification reference or channel
                <input
                  value={reference}
                  maxLength={300}
                  disabled={busy}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Reference or approved communication channel"
                />
              </label>
            </div>
          </div>
        )}
        {r.notification && (
          <p className="absence-notification-recorded">
            <CheckCheck size={17} />
            Notification confirmed for {displayDate(r.notification.date)}.
            Reference or channel: {r.notification.reference}
          </p>
        )}
        {localError && (
          <p role="alert" className="inline-error">
            {localError}
          </p>
        )}
        <div className="absence-actions">
          {editable && (
            <button
              className="button secondary"
              disabled={busy}
              onClick={() =>
                void onMutate({
                  action: "save",
                  id: r.id,
                  revision: r.revision,
                  fields,
                })
              }
            >
              <Save size={16} />
              Save draft
            </button>
          )}
          {(editable || supervisor || administrator) && (
            <button className="button" disabled={busy} onClick={prepare}>
              {editable
                ? "Sign & request absence"
                : supervisor
                  ? "Approve & sign"
                  : "Record & sign"}
            </button>
          )}
          {(supervisor || administrator) && (
            <>
              <button
                className="button secondary"
                disabled={busy}
                onClick={() => setDecision("return")}
              >
                Request a change
              </button>
              <button
                className="text-button"
                disabled={busy}
                onClick={() => setDecision("decline")}
              >
                Decline request
              </button>
            </>
          )}
          {owner && r.status === "recorded" && (
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setDecision("amend")}
            >
              Amend request
            </button>
          )}
          {owner &&
            [
              "draft",
              "returned",
              "awaiting_supervisor",
              "awaiting_admin",
            ].includes(r.status) && (
              <button
                className="text-button"
                disabled={busy}
                onClick={() => {
                  if (
                    window.confirm(
                      "Withdraw this request? Its history will be retained.",
                    )
                  )
                    void onMutate({
                      action: "withdraw",
                      id: r.id,
                      revision: r.revision,
                    });
                }}
              >
                Withdraw request
              </button>
            )}
          <button
            className="text-button"
            disabled={busy}
            onClick={() => {
              if (
                !dirty ||
                window.confirm(
                  "Refresh this request? Unsaved changes will be lost.",
                )
              ) {
                onDirty(false);
                setDirty(false);
                setFields(r.fields);
                void onRefresh();
              }
            }}
          >
            <RefreshCw size={15} />
            Refresh request
          </button>
        </div>
      </section>
      <details className="email-card absence-history">
        <summary>Request history · {r.history.length} entries</summary>
        {r.history
          .slice()
          .reverse()
          .map((e) => (
            <article key={e.id}>
              <strong>{e.action}</strong>
              <small>
                {e.actor} ·{" "}
                {new Date(e.at).toLocaleString("en-GB", {
                  timeZone: "Europe/London",
                })}{" "}
                · London
              </small>
              {e.note && <p>{e.note}</p>}
              {e.snapshot && (
                <details>
                  <summary>Saved version {e.snapshot.contentRevision}</summary>
                  <p>
                    {e.snapshot.studentName} · {e.snapshot.studentCid}
                    <br />
                    {displayDate(e.snapshot.fields.from)} to{" "}
                    {displayDate(e.snapshot.fields.to)} ·{" "}
                    {e.snapshot.fields.daysRequested} days
                    <br />
                    Supervisor: {e.snapshot.supervisorName}
                  </p>
                  <div className="absence-signatures">
                    <SignatureStamp
                      label="Student"
                      value={e.snapshot.studentSignature}
                    />
                    <SignatureStamp
                      label="Supervisor"
                      value={e.snapshot.supervisorSignature}
                    />
                    <SignatureStamp
                      label="PGR administrator"
                      value={e.snapshot.adminSignature}
                    />
                  </div>
                  {e.snapshot.notification && (
                    <p>
                      Notification: {displayDate(e.snapshot.notification.date)}{" "}
                      · {e.snapshot.notification.reference}
                    </p>
                  )}
                </details>
              )}
            </article>
          ))}
      </details>
      {signing && (
        <SignDialog
          kind="absence"
          name={data.person.name}
          declaration={
            editable
              ? absenceStudentDeclaration
              : supervisor
                ? absenceSupervisorDeclaration
                : absenceAdminDeclaration
          }
          busy={busy}
          error={error}
          onSign={(input) => void sign(input)}
          onClose={() => {
            if (!busy) setSigning(false);
          }}
        />
      )}
      {decision && (
        <Modal
          title={
            decision === "amend"
              ? "Amend absence request"
              : decision === "return"
                ? "Request a change"
                : "Decline absence request"
          }
          eyebrow="ABSENCE REVIEW"
          onClose={() => {
            if (!busy) setDecision(null);
          }}
        >
          <p className="muted">
            {decision === "amend"
              ? "The earlier signed version remains in the history. The amended request will need fresh signatures and notification confirmation."
              : "Give a specific reason so the student knows what to do next."}
          </p>
          <label className="field">
            {decision === "amend" ? "Amendment reason" : "Reason"}
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              maxLength={2000}
            />
          </label>
          {error && (
            <p role="alert" className="inline-error">
              {error}
            </p>
          )}
          <div className="modal-actions">
            <button
              className="button secondary"
              disabled={busy}
              onClick={() => setDecision(null)}
            >
              Cancel
            </button>
            <button
              className="button"
              disabled={busy || !reason.trim()}
              onClick={async () => {
                if (
                  await onMutate({
                    action: decision,
                    id: r.id,
                    revision: r.revision,
                    feedback: reason,
                  })
                )
                  setDecision(null);
              }}
            >
              {decision === "amend"
                ? "Start amendment"
                : decision === "return"
                  ? "Return to student"
                  : "Decline request"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
