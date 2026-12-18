import { sql } from "drizzle-orm";
import { userProgress } from "@/db/schema";

export const savedProgressFields = {
  totalXp: sql<unknown>`json_extract(${userProgress.document}, '$.profile.totalXp')`,
  lessonsCompleted: sql<unknown>`json_extract(${userProgress.document}, '$.profile.lessonsCompleted')`,
  exercisesCompleted: sql<unknown>`json_extract(${userProgress.document}, '$.profile.exercisesCompleted')`,
};

export function savedProgressCount(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : 0;
}
