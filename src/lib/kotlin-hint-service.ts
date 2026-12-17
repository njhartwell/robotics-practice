import { followUpKinds, hints, type HintKind } from "./kotlin-hints";

export const DAILY_USER_HINT_LIMIT = 5;
export const DAILY_SITE_HINT_LIMIT = 100;

// One SQLite write statement enforces both limits across concurrent instances.
export const reserveHintSql = `
  INSERT INTO kotlin_hint_usage (user_id, day, count)
  SELECT ?, ?, 1 WHERE (
    SELECT COALESCE(SUM(count), 0) FROM kotlin_hint_usage WHERE day = ?
  ) < ?
  ON CONFLICT(day, user_id) DO UPDATE SET count = count + 1
  WHERE count < ?
`;

export async function selectFollowUp(input: {
  apiKey: string;
  model: string;
  title: string;
  exerciseType: string;
  first: HintKind;
}): Promise<string> {
  const candidates = followUpKinds(input.first);
  // The provider ranks vetted hints; it never sees student code, identities,
  // error messages, hidden tests, answer keys, or free-form student input.
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: input.model,
      store: false,
      max_output_tokens: 256,
      instructions: "Choose a helpful follow-up hint for a beginner Kotlin exercise. Reply with only one candidate ID, with no punctuation or prose.",
      input: JSON.stringify({
        exerciseTitle: input.title.slice(0, 120),
        exerciseType: input.exerciseType,
        firstHint: hints[input.first],
        choices: candidates.map((id) => ({ id, hint: hints[id] })),
      }),
    }),
    signal: AbortSignal.timeout(4500),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Hint provider unavailable");
  const body = (await response.json()) as {
    output?: { type: string; content?: { type: string; text?: string }[] }[];
  };
  const selection = body.output?.find((item) => item.type === "message")
    ?.content?.find((part) => part.type === "output_text")?.text?.trim();
  const selected = candidates.find((id) => id === selection);
  if (!selected) throw new Error("No approved hint selected");
  return hints[selected];
}
