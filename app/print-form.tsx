"use client";
import { useEffect, useState } from "react";
import { Download, LoaderCircle, Printer } from "lucide-react";
import type { Meeting, Person } from "../lib/domain";
import type { AbsenceRequest } from "../lib/absence";
import { useClientRuntime } from "./client-runtime";

export default function PrintForm(
  props:
    | { meeting: Meeting; student: Person; unsaved?: boolean }
    | { absence: AbsenceRequest; unsaved?: boolean },
) {
  const runtime = useClientRuntime();
  const [busy, setBusy] = useState(false),
    [url, setUrl] = useState(""),
    [error, setError] = useState("");
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  const filename =
    "meeting" in props
      ? `supervisory-report-${props.meeting.cycleId}.pdf`
      : `absence-request-${props.absence.id.slice(0, 8)}.pdf`;
  const open = async () => {
    setBusy(true);
    setError("");
    const viewer = window.open("about:blank", "_blank");
    if (viewer) viewer.opener = null;
    try {
      const template =
        "meeting" in props ? "supervisory-report.pdf" : "absence-request.pdf";
      const [library, t, f] = await Promise.all([
        import("../lib/print-forms"),
        fetch(runtime.path(`/templates/${template}`)),
        fetch(runtime.path("/fonts/NotoSans-Regular.ttf")),
      ]);
      if (!t.ok || !f.ok)
        throw new Error(
          "The print template could not be loaded. Refresh and try again.",
        );
      const assets = {
        template: new Uint8Array(await t.arrayBuffer()),
        font: new Uint8Array(await f.arrayBuffer()),
      };
      const bytes =
        "meeting" in props
          ? await library.supervisoryReportPdf(
              props.meeting,
              props.student,
              assets,
            )
          : await library.absenceRequestPdf(props.absence, assets);
      const result = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: "application/pdf" }),
      );
      setUrl(result);
      if (viewer) viewer.location.href = result;
    } catch (e) {
      viewer?.close();
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="print-form-control no-print">
      <button
        type="button"
        className="text-button"
        disabled={busy || props.unsaved}
        onClick={() => void open()}
      >
        {busy ? (
          <LoaderCircle size={15} className="spin" />
        ) : (
          <Printer size={15} />
        )}{" "}
        {busy
          ? "Preparing PDF…"
          : "meeting" in props
            ? "Print record"
            : "Print request"}
      </button>
      {props.unsaved && <small>Save changes before printing.</small>}
      {url && (
        <span role="status">
          <a href={url} target="_blank" rel="noreferrer">
            Open PDF to print
          </a>{" "}
          ·{" "}
          <a href={url} download={filename}>
            <Download size={12} />
            Download PDF
          </a>
        </span>
      )}
      {error && (
        <span className="inline-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
