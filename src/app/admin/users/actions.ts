"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { account, session, user } from "@/db/schema";
import { isAdmin } from "@/lib/access";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/auth-session";
import { passwordAccountFor } from "./password-account";

type UserActionState = { error: string } | { success: true } | null;

export async function resetUserPassword(
  userId: string,
  _previousState: UserActionState,
  formData: FormData,
): Promise<UserActionState> {
  if (!isAdmin(await getSession())) {
    return { error: "Administrator access is required." };
  }

  if (typeof userId !== "string" || !userId) {
    return { error: "Select a user to reset their password." };
  }

  const newPassword = formData.get("newPassword");
  const { password } = await auth.$context;
  const { minPasswordLength, maxPasswordLength } = password.config;

  if (
    typeof newPassword !== "string" ||
    newPassword.length < minPasswordLength ||
    newPassword.length > maxPasswordLength
  ) {
    return {
      error: `Enter a password between ${minPasswordLength} and ${maxPasswordLength} characters.`,
    };
  }

  if (newPassword !== formData.get("confirmPassword")) {
    return { error: "The passwords must match." };
  }

  try {
    const hash = await password.hash(newPassword);
    const reset = await db.transaction(async (tx) => {
      const updated = await tx
        .update(account)
        .set({ password: hash })
        .where(passwordAccountFor(userId))
        .returning({ id: account.id });

      if (updated.length === 0) return false;

      await tx.delete(session).where(eq(session.userId, userId));
      return true;
    });

    return reset
      ? { success: true }
      : { error: "This user has no password to reset." };
  } catch {
    return { error: "The password could not be reset. Try again." };
  }
}

export async function setUserDisabled(
  userId: string,
  disabled: boolean,
): Promise<UserActionState> {
  const admin = await getSession();
  if (!admin || !isAdmin(admin)) {
    return { error: "Administrator access is required." };
  }
  if (typeof userId !== "string" || !userId || typeof disabled !== "boolean") {
    return { error: "Select a user to update their access." };
  }
  if (userId === admin.user.id) {
    return { error: "You cannot change your own access here." };
  }

  const statusFilter = disabled ? ne(user.accessStatus, "disabled") : eq(user.accessStatus, "disabled");
  const nextStatus = disabled ? "disabled" : "approved";

  try {
    const updated = await db.transaction(async (tx) => {
      const actor = await tx.query.user.findFirst({
        columns: { id: true },
        where: and(eq(user.id, admin.user.id), eq(user.role, "admin"), eq(user.accessStatus, "approved")),
      });
      if (!actor) return false;

      const users = await tx
        .update(user)
        .set({ accessStatus: nextStatus })
        .where(and(eq(user.id, userId), statusFilter))
        .returning({ id: user.id });

      if (users.length === 0) return false;

      if (disabled) await tx.delete(session).where(eq(session.userId, userId));
      return true;
    });

    if (!updated) return { error: "The account’s access changed. Refresh the page and try again." };
  } catch {
    return { error: "The account could not be updated. Try again." };
  }

  revalidatePath("/admin/users");
  revalidatePath("/leaderboard");
  return { success: true };
}
