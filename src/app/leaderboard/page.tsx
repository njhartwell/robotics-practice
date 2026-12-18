import { and, eq, sql } from "drizzle-orm";
import { Trophy } from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { user, userProgress } from "@/db/schema";
import { isApproved } from "@/lib/access";
import { getSession } from "@/lib/auth-session";
import { getLevelForXp } from "@/lib/gamification/levels";
import { savedProgressCount, savedProgressFields } from "@/lib/progress/saved-progress";

export default async function LeaderboardPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/leaderboard");
  if (!isApproved(session)) redirect("/pending");

  const learners = await db
    .select({ id: user.id, name: user.name, totalXp: savedProgressFields.totalXp })
    .from(user)
    .innerJoin(userProgress, eq(user.id, userProgress.userId))
    .where(and(eq(user.accessStatus, "approved"), eq(user.role, "student")))
    .orderBy(sql`lower(${user.name})`, user.id);

  const standings = learners
    .map(({ id, name, totalXp }) => ({
      name,
      isCurrentUser: id === session.user.id,
      totalXp: savedProgressCount(totalXp),
    }))
    .filter(({ totalXp }) => totalXp > 0)
    .sort((a, b) => b.totalXp - a.totalXp);

  let rank = 0;
  const rankings = standings.map((student, index) => {
    if (standings[index - 1]?.totalXp !== student.totalXp) rank = index + 1;
    return { ...student, rank };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-3xl font-bold">
          <Trophy aria-hidden="true" className="text-accent" size={26} />
          Leaderboard
        </h1>
        <p className="mt-2 text-muted">Students are ranked by total XP. Equal scores share a rank.</p>
      </header>

      {rankings.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-muted">
          The first student to earn XP will appear here.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Student XP rankings</caption>
            <thead className="bg-background text-muted">
              <tr>
                <th scope="col" className="px-2 py-3 sm:px-4">Rank</th>
                <th scope="col" className="px-2 py-3 sm:px-4">Student</th>
                <th scope="col" className="px-2 py-3 text-right sm:px-4">Level</th>
                <th scope="col" className="px-2 py-3 text-right sm:px-4">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {rankings.map(({ name, isCurrentUser, totalXp, rank }, index) => (
                <tr key={index} className={isCurrentUser ? "bg-primary/5" : undefined}>
                  <td className="px-2 py-3 font-semibold tabular-nums sm:px-4">{rank}</td>
                  <th scope="row" className="px-2 py-3 font-medium wrap-anywhere sm:px-4">
                    {name}
                    {isCurrentUser && <span className="ml-2 text-xs text-muted">(you)</span>}
                  </th>
                  <td className="px-2 py-3 text-right tabular-nums sm:px-4">
                    {getLevelForXp(totalXp).level}
                  </td>
                  <td className="px-2 py-3 text-right font-semibold tabular-nums sm:px-4">
                    {totalXp.toLocaleString("en-US")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
