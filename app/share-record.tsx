"use client";
import { useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";
import { Modal } from "./signature";
import { recordPath, absencePath } from "../lib/links";
import { useClientRuntime } from "./client-runtime";
export default function ShareRecord({
  id,
  demo,
  unsaved,
  kind = "record",
}: {
  id: string;
  demo: boolean;
  unsaved: boolean;
  kind?: "record" | "absence";
}) {
  const runtime = useClientRuntime();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [url, setUrl] = useState("");
  return (
    <>
      <button
        className="text-button no-print"
        onClick={() => {
          setUrl(
            window.location.origin +
              runtime.path(kind === "absence" ? absencePath(id) : recordPath(id)),
          );
          setCopied(false);
          setCopyError(false);
          setOpen(true);
        }}
      >
        <Link2 size={16} />
        {kind === "absence" ? "Share request link" : "Share record link"}
      </button>
      {open && (
        <Modal
          title={
            kind === "absence" ? "Share request link" : "Share record link"
          }
          eyebrow="RECORD ACCESS"
          onClose={() => setOpen(false)}
        >
          {runtime.simulator ? <p className="muted">This demonstrates the sharing control. Simulator records exist only in this open tab; another visitor will not receive the record through this link. In the departmental application, the assigned supervisor or administrator signs in to open it.</p> : <p className="muted">
            Copy this link and send it to your assigned supervisor or department
            administrator. They must sign in with an authorised account to open
            the {kind === "absence" ? "request" : "record"}.
          </p>}
          {demo && !runtime.simulator && (
            <div className="email-notice">
              Demonstration links work within this demo account. Another account
              has a separate fictional workspace; this link does not grant
              access to it.
            </div>
          )}
          {unsaved && (
            <p role="status" className="inline-error">
              Save your changes before sharing. The link opens the latest saved
              version.
            </p>
          )}
          <label className="field">
            {kind === "absence" ? "Request link" : "Record link"}
            <input readOnly value={url} onFocus={(e) => e.target.select()} />
          </label>
          <p className="fine-print">
            The link contains a record identifier only. It does not include
            personal details, signatures or an access token.
          </p>
          {copyError && (
            <p role="status">
              Select the link above and copy it using your browser or keyboard.
            </p>
          )}
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setOpen(false)}>
              Close
            </button>
            <button
              className="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                  setCopyError(false);
                } catch {
                  setCopyError(true);
                }
              }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
              {copied ? "Link copied" : "Copy link"}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
