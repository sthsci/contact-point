"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Mail, RefreshCw, Send, Square, Eye } from "lucide-react";
import type { Cycle, Role } from "../lib/domain";
import { useClientRuntime } from "./client-runtime";
import type {
  CampaignView,
  DeliveryStatus,
  MailOverview,
  NoticeKind,
  NoticePreview,
} from "../lib/notifications";

const labels: Record<DeliveryStatus, string> = {
  queued: "Queued",
  processing: "Processing",
  accepted: "Accepted by Microsoft 365",
  failed: "Not accepted",
  uncertain: "Check with ICT",
  preview: "Preview only",
  cancelled: "Cancelled",
};
export default function EmailPanel({
  cycles,
  cycleId,
  onCycleChange,
  persona,
}: {
  cycles: Cycle[];
  cycleId: string;
  onCycleChange: (id: string) => void;
  persona: Role;
}) {
  const runtime = useClientRuntime();
  const [overview, setOverview] = useState<MailOverview | null>(null);
  const [kind, setKind] = useState<NoticeKind>("opening");
  const [preview, setPreview] = useState<NoticePreview | null>(null);
  const [recipientIndex, setRecipientIndex] = useState(0);
  const [requestId, setRequestId] = useState("");
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const stop = useRef(false);
  const endpoint = `/api/notifications?persona=${persona}`;
  const request = useCallback(
    async <T,>(body?: Record<string, unknown>): Promise<T> => {
      const response = await runtime.request(
        endpoint,
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
            }
          : { cache: "no-store" },
      );
      const result = (await response.json()) as T & { error?: string };
      if (!response.ok)
        throw new Error(
          result.error || "The email request could not be completed.",
        );
      return result;
    },
    [endpoint, runtime],
  );
  const refresh = useCallback(async () => {
    const value = await request<MailOverview>();
    setOverview(value);
    return value;
  }, [request]);
  useEffect(() => {
    void request<MailOverview>()
      .then(setOverview)
      .catch((e) => setError(e.message));
    return () => {
      stop.current = true;
    };
  }, [request]);
  const change = () => {
    setPreview(null);
    setError("");
    setNotice("");
  };
  const prepare = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    setPreview(null);
    try {
      const value = await request<NoticePreview>({
        action: "preview",
        cycleId,
        kind,
      });
      setPreview(value);
      setRecipientIndex(0);
      setRequestId(crypto.randomUUID());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const run = async (campaignId: string) => {
    setRunning(campaignId);
    setError("");
    setNotice("");
    stop.current = false;
    try {
      while (!stop.current) {
        const result = await request<{ processed: boolean; status?: string }>({
          action: "process",
          campaignId,
        });
        await refresh();
        if (result.status === "failed" || result.status === "uncertain") {
          setError(
            "Dispatch paused after a service problem. Review the result with ICT before resuming the remaining queued messages.",
          );
          break;
        }
        if (!result.processed) {
          setNotice(
            "No queued messages remain in this batch. Review the outcomes below.",
          );
          break;
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRunning(null);
    }
  };
  const create = async () => {
    if (!preview) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await request<{ campaignId: string }>({
        action: "create",
        cycleId: preview.cycleId,
        kind: preview.kind,
        digest: preview.digest,
        requestId,
      });
      await refresh();
      setPreview(null);
      if (overview?.mode === "microsoft365") await run(result.campaignId);
      else
        setNotice(
          "Preview saved to the dispatch history. No emails were sent.",
        );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const cancel = async (campaignId: string) => {
    if (
      !window.confirm(
        "Cancel the remaining queued messages? Messages already submitted cannot be recalled here.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await request({ action: "cancel", campaignId });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const locked = busy || !!running;
  const message = preview?.messages[recipientIndex];
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">DEPARTMENT COMMUNICATION</span>
          <h1>Email participants</h1>
          <p>
            Review a monthly notice or reminder, then email students and their
            assigned supervisors individually.
          </p>
        </div>
      </div>
      {error && (
        <div className="error-banner" role="alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="email-notice" role="status">
          {notice}
        </div>
      )}
      <div className="email-configuration">
        <Mail size={21} />
        <div>
          <strong>
            {overview?.mode === "microsoft365"
              ? "Microsoft 365 sender"
              : overview?.mode === "preview"
                ? "Demonstration: preview only"
                : "Email configuration"}
          </strong>
          <p>{overview?.reason || "Loading email configuration…"}</p>
          {overview?.sender && <p>{overview.sender}</p>}
        </div>
      </div>
      <section className="email-card" aria-labelledby="prepare-email">
        <h2 id="prepare-email">1. Choose the notice</h2>
        <div className="email-controls">
          <label className="field">
            Reporting month
            <select
              value={cycleId}
              disabled={locked}
              onChange={(e) => {
                onCycleChange(e.target.value);
                change();
              }}
            >
              {cycles
                .slice()
                .reverse()
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
            </select>
          </label>
          <label className="field">
            Recipients
            <select
              value={kind}
              disabled={locked}
              onChange={(e) => {
                setKind(e.target.value as NoticeKind);
                change();
              }}
            >
              <option value="opening">
                All students and assigned supervisors
              </option>
              <option value="reminder">
                Students with unfinished records and their supervisors
              </option>
            </select>
          </label>
          <button
            className="button secondary"
            onClick={() => void prepare()}
            disabled={locked || !cycleId || !overview}
          >
            <Eye size={16} />
            {busy && !preview ? "Preparing…" : "Preview notice"}
          </button>
        </div>
        <p className="fine-print">
          Each supervisor receives one message per batch, regardless of the
          number of assigned students. Recipients come from the participant
          directory.
        </p>
      </section>
      {preview && (
        <section className="email-card" aria-labelledby="review-email">
          <h2 id="review-email">2. Review and confirm</h2>
          <p>
            {preview.messages.length} individual messages. Emails contain a
            deadline and a sign-in link; meeting notes and signatures are
            excluded.
          </p>
          {message ? (
            <div className="email-preview">
              <label className="field">
                Preview recipient
                <select
                  value={recipientIndex}
                  disabled={locked}
                  onChange={(e) => setRecipientIndex(Number(e.target.value))}
                >
                  {preview.messages.map((m, i) => (
                    <option key={m.personId} value={i}>
                      {m.name} · {m.role}
                    </option>
                  ))}
                </select>
              </label>
              <dl>
                <dt>To</dt>
                <dd>{message.recipient}</dd>
                <dt>Subject</dt>
                <dd>{message.subject}</dd>
              </dl>
              <pre>{message.body}</pre>
            </div>
          ) : (
            <p>No participants need this notice.</p>
          )}
          <div className="email-confirm">
            <p>
              Check the month, deadline and recipients before continuing.{" "}
              {overview?.mode === "microsoft365"
                ? "Keep this page open during dispatch. You can pause and resume queued messages."
                : "Live email is unavailable in this environment."}
            </p>
            <button
              className="button"
              onClick={() => void create()}
              disabled={
                locked ||
                !preview.messages.length ||
                overview?.mode === "disabled"
              }
            >
              {overview?.mode === "preview" ? (
                <Eye size={16} />
              ) : (
                <Send size={16} />
              )}{" "}
              {busy
                ? "Working…"
                : overview?.mode === "preview"
                  ? "Save preview to history"
                  : `Email ${preview.messages.length} participants`}
            </button>
          </div>
        </section>
      )}
      <section className="email-card" aria-labelledby="email-history">
        <div className="email-history-heading">
          <h2 id="email-history">Dispatch history</h2>
          <button
            className="text-button"
            disabled={locked}
            onClick={() => {
              setError("");
              void refresh().catch((e) => setError(e.message));
            }}
          >
            <RefreshCw size={15} />
            Refresh history
          </button>
        </div>
        <p>
          Microsoft 365 acceptance confirms submission to the email service. It
          does not confirm delivery or that the recipient has read the message.
        </p>
        {running && (
          <div className="email-running" role="status">
            <span>Submitting individual messages. Keep this page open.</span>
            <button
              className="button secondary"
              onClick={() => {
                stop.current = true;
                setNotice(
                  "Dispatch will pause after the current request finishes. Remaining queued messages can be resumed.",
                );
              }}
            >
              <Square size={14} />
              Pause after this message
            </button>
          </div>
        )}
        {!overview?.campaigns.length && (
          <p className="email-empty">No notices have been prepared yet.</p>
        )}
        {overview?.campaigns.map((c) => (
          <Campaign
            key={c.id}
            campaign={c}
            locked={locked}
            canSend={overview.mode === "microsoft365"}
            onResume={() => void run(c.id)}
            onCancel={() => void cancel(c.id)}
          />
        ))}
        <p className="fine-print">
          The history shows the ten latest batches and any older batch with
          queued messages. Failed or uncertain messages are never retried
          automatically. Ask ICT to check the sender mailbox or message trace
          before preparing a new notice.
        </p>
      </section>
    </>
  );
}
function Campaign({
  campaign: c,
  locked,
  canSend,
  onResume,
  onCancel,
}: {
  campaign: CampaignView;
  locked: boolean;
  canSend: boolean;
  onResume: () => void;
  onCancel: () => void;
}) {
  const queued = c.deliveries.filter((d) => d.status === "queued").length;
  const summary = Object.entries(labels)
    .map(([status, label]) => {
      const count = c.deliveries.filter((d) => d.status === status).length;
      return count ? `${count} ${label.toLowerCase()}` : "";
    })
    .filter(Boolean)
    .join(" · ");
  return (
    <details className="email-campaign">
      <summary>
        <strong>
          {c.cycleId} ·{" "}
          {c.kind === "opening"
            ? "Monthly notice"
            : "Outstanding-record reminder"}
        </strong>
        <span>{summary}</span>
        <small>
          {new Date(c.createdAt).toLocaleString("en-GB", {
            timeZone: "Europe/London",
          })}{" "}
          · London · Prepared by {c.createdBy}
        </small>
      </summary>
      {!!queued && (
        <div className="email-campaign-actions">
          <button
            className="button secondary"
            disabled={locked || !canSend}
            onClick={onResume}
          >
            <Send size={15} />
            Resume {queued} queued messages
          </button>
          <button className="text-button" disabled={locked} onClick={onCancel}>
            Cancel queued messages
          </button>
        </div>
      )}
      <ul className="email-deliveries">
        {c.deliveries.map((d) => (
          <li key={d.id}>
            <div>
              <strong>{d.name}</strong>
              <span>{d.recipient}</span>
            </div>
            <div>
              <strong>{labels[d.status]}</strong>
              {d.detail && <small>{d.detail}</small>}
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
