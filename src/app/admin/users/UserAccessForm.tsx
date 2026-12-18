"use client";

import { useActionState } from "react";
import { setUserDisabled } from "./actions";

export function UserAccessForm({
  userId,
  email,
  disabled,
}: {
  userId: string;
  email: string;
  disabled: boolean;
}) {
  const [state, action, pending] = useActionState(setUserDisabled.bind(null, userId, !disabled), null);
  const label = disabled ? "Enable" : "Disable";

  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!disabled && !window.confirm(`Disable ${email}? They will be signed out and removed from the leaderboard.`)) {
          event.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        aria-label={`${label} ${email}`}
        className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-border/50 disabled:opacity-50"
        disabled={pending}
      >
        {pending ? "Updating…" : label}
      </button>
      {state && "error" in state ? (
        <p role="alert" className="mt-2 text-red-700 dark:text-red-300">{state.error}</p>
      ) : null}
    </form>
  );
}
