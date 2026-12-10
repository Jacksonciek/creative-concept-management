"use client";

import { useId, useRef } from "react";

/** Explicit confirmation for destructive actions (CLAUDE.md 6.8). Native <dialog>. */
export function ConfirmButton({
  label,
  title,
  body,
  cancelLabel,
  confirmLabel,
  onConfirm,
  disabled,
  className = "rounded-lg border border-red-400/50 px-3 py-1.5 text-sm text-red-300 hover:bg-red-400/10",
}: {
  label: string;
  title: string;
  body: string;
  cancelLabel: string;
  confirmLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" disabled={disabled} onClick={() => dialog.current?.showModal()} className={className}>
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="m-auto max-w-md rounded-2xl border border-border bg-surface p-6 text-text backdrop:bg-black/70"
      >
        <h2 id={titleId} className="text-lg font-semibold text-text-strong">
          {title}
        </h2>
        <p className="mt-2 text-sm text-muted">{body}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" autoFocus onClick={() => dialog.current?.close()} className="rounded-lg border border-border px-4 py-2 text-sm">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              dialog.current?.close();
              onConfirm();
            }}
            className="rounded-lg bg-red-500/90 px-4 py-2 text-sm font-semibold text-white"
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
