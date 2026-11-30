"use client";
import { useEffect, useRef, useState } from "react";
import { Check, PenLine, RotateCcw, Type, X } from "lucide-react";
import type { Signature, SignatureInput } from "../lib/domain";

export function Ink({
  strokes,
  className = "",
}: {
  strokes: number[][][];
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 520 160"
      role="img"
      aria-label="Hand-drawn electronic signature"
    >
      {strokes.map((s, i) => (
        <polyline
          key={i}
          points={s.map((p) => `${p[0] * 520},${p[1] * 160}`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
export function SignatureStamp({
  value,
  label,
}: {
  value?: Signature;
  label: string;
}) {
  return (
    <div className={`signature-stamp ${value ? "is-signed" : ""}`}>
      <div className="stamp-heading">
        <span>{label}</span>
        {value ? (
          <span className="signed-label">
            <Check size={13} /> Signed
          </span>
        ) : (
          <span className="muted">Pending</span>
        )}
      </div>
      {value ? (
        <>
          <div className="ink-display">
            {value.method === "drawn" ? (
              <Ink strokes={value.strokes} />
            ) : (
              <span className="typed-signature">{value.name}</span>
            )}
          </div>
          <strong>{value.name}</strong>
          <small>
            {new Date(value.signedAt).toLocaleString("en-GB", {
              timeZone: "Europe/London",
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · London
          </small>
        </>
      ) : (
        <div className="unsigned">
          <PenLine size={21} />
          <p>Signature not yet added.</p>
        </div>
      )}
    </div>
  );
}
export function Modal({
  title,
  eyebrow = "ELECTRONIC DECLARATION",
  children,
  onClose,
}: {
  title: string;
  eyebrow?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="modal-top">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h2>{title}</h2>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={21} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function SignDialog({
  name,
  declaration,
  busy,
  onSign,
  onClose,
  error,
  kind = "meeting",
}: {
  name: string;
  declaration: string;
  busy: boolean;
  onSign: (signature: SignatureInput) => void;
  onClose: () => void;
  error: string;
  kind?: "meeting" | "absence";
}) {
  const [method, setMethod] = useState<"typed" | "drawn">("typed");
  const [fullName, setFullName] = useState("");
  const [consent, setConsent] = useState(false);
  const [strokes, setStrokes] = useState<number[][][]>([]);
  const drawing = useRef(false);
  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    ];
  };
  const good =
    fullName.trim().toLowerCase() === name.toLowerCase() &&
    consent &&
    (method === "typed" || strokes.some((s) => s.length > 1));
  return (
    <Modal
      title={kind === "absence" ? "Sign the absence request" : "Sign the meeting record"}
      onClose={() => !busy && onClose()}
    >
      <p className="muted">
        You are signing the current version of this {kind === "absence" ? "request" : "record"} as{" "}
        <strong>{name}</strong>.
      </p>
      <div className="segmented signature-tabs" aria-label="Signature method">
        <button
          type="button"
          aria-pressed={method === "typed"}
          onClick={() => setMethod("typed")}
        >
          <Type size={16} /> Type your name
        </button>
        <button
          type="button"
          aria-pressed={method === "drawn"}
          onClick={() => setMethod("drawn")}
        >
          <PenLine size={16} /> Draw your signature
        </button>
      </div>
      <label className="field">
        Your full name
        <input
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={name}
          maxLength={160}
        />
      </label>
      {method === "typed" ? (
        <div className="signature-pad typed-signature">
          {fullName || (
            <span className="signature-placeholder">Your signature</span>
          )}
        </div>
      ) : (
        <div className="draw-container">
          <svg
            viewBox="0 0 520 160"
            className="signature-pad"
            aria-label="Draw your signature with a mouse, finger or stylus. Use Type your name for keyboard signing."
            onPointerDown={(e) => {
              e.preventDefault();
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              const p = point(e);
              setStrokes((s) => [...s, [p]]);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const p = point(e);
              setStrokes((s) => {
                const n = [...s];
                n[n.length - 1] = [...n[n.length - 1], p];
                return n;
              });
            }}
            onPointerUp={() => {
              drawing.current = false;
              setStrokes((s) => s.filter((p) => p.length > 1));
            }}
            onPointerCancel={() => {
              drawing.current = false;
            }}
          >
            <line
              x1="24"
              x2="496"
              y1="132"
              y2="132"
              stroke="#d9e4ec"
              strokeDasharray="4 4"
            />
            {strokes.map((s, i) => (
              <polyline
                key={i}
                points={s.map((p) => `${p[0] * 520},${p[1] * 160}`).join(" ")}
                fill="none"
                stroke="#17324a"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
          <button
            type="button"
            className="text-button"
            onClick={() => setStrokes([])}
          >
            <RotateCcw size={13} /> Clear drawing
          </button>
        </div>
      )}
      <label className="consent">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>{declaration}</span>
      </label>
      {error && (
        <p role="alert" className="inline-error">
          {error}
        </p>
      )}
      <div className="modal-actions">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={onClose}
        >
          {kind === "absence" ? "Back to request" : "Back to record"}
        </button>
        <button
          type="button"
          className="button"
          disabled={!good || busy}
          onClick={() => onSign({ name: fullName, method, strokes, consent })}
        >
          <PenLine size={16} />
          {busy ? "Saving signature…" : kind === "absence" ? "Sign this request" : "Sign this record"}
        </button>
      </div>
      <p className="fine-print">
        Your signature and signing time are saved with this version. Changes
        require a new student signature.
      </p>
    </Modal>
  );
}
