import path from "node:path";
import { databaseClient } from "@/db";
import { isCodeExercise } from "@/lib/content/client-exercise";
import { getExerciseForLesson } from "@/lib/content/fs-loader";
import { DAILY_SITE_HINT_LIMIT, DAILY_USER_HINT_LIMIT, reserveHintSql, selectFollowUp } from "@/lib/kotlin-hint-service";
import { isHintKind } from "@/lib/kotlin-hints";
import { approvedSession } from "@/lib/request-auth";

export const runtime = "nodejs";
const CONTENT_DIR = path.resolve(process.cwd(), "content");

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.KOTLIN_HINT_MODEL?.trim();
  if (process.env.NEXT_PUBLIC_KOTLIN_AI_HINTS !== "true" || !apiKey || !model) {
    return Response.json({ error: "Extra hints aren’t enabled." }, { status: 503 });
  }

  const session = await approvedSession(request);
  if (!session) return Response.json({ error: "Sign in to ask for a hint." }, { status: 401 });
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: "Invalid hint request." }, { status: 415 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid hint request." }, { status: 400 });
  }
  const { lessonSlug, exerciseId, kind } = body as Record<string, unknown>;
  if (typeof lessonSlug !== "string" || lessonSlug.length > 160 ||
      typeof exerciseId !== "string" || exerciseId.length > 160 || !isHintKind(kind)) {
    return Response.json({ error: "Invalid hint request." }, { status: 400 });
  }

  const exercise = await getExerciseForLesson("playground", lessonSlug, exerciseId, CONTENT_DIR);
  if (!exercise || !isCodeExercise(exercise)) {
    return Response.json({ error: "Exercise not found." }, { status: 404 });
  }

  try {
    const day = new Date().toISOString().slice(0, 10);
    const reserved = await databaseClient.execute({
      sql: reserveHintSql,
      args: [session.user.id, day, day, DAILY_SITE_HINT_LIMIT, DAILY_USER_HINT_LIMIT],
    });
    if (!reserved.rowsAffected) {
      return Response.json({ error: "The daily extra-hint limit has been reached. You can still use the built-in hints." }, { status: 429 });
    }
    const hint = await selectFollowUp({ apiKey, model, first: kind, title: exercise.title, exerciseType: exercise.type });
    return Response.json({ hint });
  } catch {
    return Response.json({ error: "Extra hints aren’t available right now. Try the built-in hint above." }, { status: 503 });
  }
}
