"use client";

import { useActionState, useId, useRef, useState } from "react";
import { resetUserPassword } from "./actions";

const secondaryButton =
  "rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-border/50 disabled:opacity-50";
const passwordInput =
  "mt-1 block w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground";

export function PasswordResetDialog({ userId, email }: { userId: string; email: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [formKey, setFormKey] = useState(0);

  return (
    <>
      <button
        type="button"
        className={`${secondaryButton} whitespace-nowrap`}
        aria-label={`Reset password for ${email}`}
        onClick={() => dialogRef.current?.showModal()}
      >
        Reset password
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-border bg-surface p-5 text-foreground shadow-xl backdrop:bg-black/40"
        onClose={() => setFormKey((key) => key + 1)}
      >
        <h2 id={titleId} className="text-lg font-bold">Reset password</h2>
        <p id={descriptionId} className="mt-1 wrap-anywhere text-muted">
          Set a new password for <strong>{email}</strong>. This signs the user out of all active sessions.
        </p>
        <PasswordResetForm
          key={formKey}
          userId={userId}
          onClose={() => dialogRef.current?.close()}
        />
      </dialog>
    </>
  );
}

function PasswordResetForm({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [state, action, pending] = useActionState(resetUserPassword.bind(null, userId), null);

  if (state && "success" in state) {
    return (
      <div className="mt-4 space-y-4">
        <p role="status">Password reset successfully.</p>
        <div className="flex justify-end">
          <button type="button" className={secondaryButton} onClick={onClose}>Done</button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 space-y-4">
      <label className="block font-medium">
        New password
        <input name="newPassword" type="password" autoComplete="new-password" className={passwordInput} required />
      </label>
      <label className="block font-medium">
        Confirm new password
        <input name="confirmPassword" type="password" autoComplete="new-password" className={passwordInput} required />
      </label>
      {state?.error ? (
        <p role="alert" className="text-red-700 dark:text-red-300">{state.error}</p>
      ) : null}
      <div className="flex justify-end gap-2">
        <button type="button" className={secondaryButton} onClick={onClose} disabled={pending}>Cancel</button>
        <button
          type="submit"
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-light disabled:opacity-50"
          disabled={pending}
        >
          {pending ? "Resetting…" : "Reset password"}
        </button>
      </div>
    </form>
  );
}
