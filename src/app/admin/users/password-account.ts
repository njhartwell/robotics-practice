import { and, eq, isNotNull } from "drizzle-orm";
import { account, type user } from "@/db/schema";

export function passwordAccountFor(userId: string | typeof user.id) {
  return and(
    eq(account.userId, userId),
    eq(account.providerId, "credential"),
    isNotNull(account.password),
  );
}
