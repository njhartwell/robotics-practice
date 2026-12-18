import { eq, exists, sql } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { account, user, userProgress } from "@/db/schema";
import { isAdmin } from "@/lib/access";
import { getSession } from "@/lib/auth-session";
import { getLevelForXp } from "@/lib/gamification/levels";
import { savedProgressCount, savedProgressFields } from "@/lib/progress/saved-progress";
import { PasswordResetDialog } from "./PasswordResetDialog";
import { UserAccessForm } from "./UserAccessForm";
import { passwordAccountFor } from "./password-account";

export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session || !isAdmin(session)) redirect("/");

  const users = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      accessStatus: user.accessStatus,
      hasPassword: exists(
        db.select({ id: account.id }).from(account).where(passwordAccountFor(user.id)),
      ).mapWith(Boolean),
      progressUserId: userProgress.userId,
      ...savedProgressFields,
    })
    .from(user)
    .leftJoin(userProgress, eq(user.id, userProgress.userId))
    .orderBy(sql`lower(${user.name})`, user.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Users and progress</h1>
          <p className="mt-2 text-muted">{users.length} {users.length === 1 ? "account" : "accounts"}</p>
        </div>
        <Link
          href="/admin/access"
          className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-border/50"
        >
          Invitations and approvals
        </Link>
      </header>

      <div
        role="region"
        aria-label="User progress roster"
        tabIndex={0}
        className="overflow-x-auto rounded-xl border border-border bg-surface"
      >
        <table className="w-full text-left text-sm">
          <thead className="bg-background text-muted">
            <tr>
              <th scope="col" className="px-4 py-3">User</th>
              <th scope="col" className="px-4 py-3">Access</th>
              <th scope="col" className="px-4 py-3 text-right">XP</th>
              <th scope="col" className="px-4 py-3 text-right">Level</th>
              <th scope="col" className="px-4 py-3 text-right">Lessons completed</th>
              <th scope="col" className="px-4 py-3 text-right">Exercises completed</th>
              <th scope="col" className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border border-t border-border">
            {users.map(({ id, name, email, role, accessStatus, hasPassword, progressUserId, ...fields }) => {
              const totalXp = savedProgressCount(fields.totalXp);
              return (
                <tr key={id}>
                  <th scope="row" className="min-w-44 px-4 py-3 font-medium">
                    <div className="wrap-anywhere">{name}</div>
                    <div className="text-xs font-normal wrap-anywhere text-muted">{email}</div>
                  </th>
                  <td className="px-4 py-3 capitalize">
                    {accessStatus}
                    <div className="text-xs text-muted">{role}</div>
                  </td>
                  {progressUserId === null ? (
                    <td colSpan={4} className="px-4 py-3 text-center text-muted">
                      No progress saved
                    </td>
                  ) : (
                    <>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {totalXp.toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {getLevelForXp(totalXp).level}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {savedProgressCount(fields.lessonsCompleted)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {savedProgressCount(fields.exercisesCompleted)}
                      </td>
                    </>
                  )}
                  <td className="px-4 py-3">
                    <div className="flex items-start justify-end gap-2">
                      {hasPassword ? <PasswordResetDialog userId={id} email={email} /> : null}
                      {id !== session.user.id ? (
                        <UserAccessForm
                          key={accessStatus}
                          userId={id}
                          email={email}
                          disabled={accessStatus === "disabled"}
                        />
                      ) : null}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
