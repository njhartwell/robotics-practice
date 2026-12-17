import { createClient } from "@libsql/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { firstHint, followUpKinds, hints } from "./kotlin-hints";
import { reserveHintSql, selectFollowUp } from "./kotlin-hint-service";

describe("Kotlin clues", () => {
  const failed = { passed: false, errors: [], tests: [], output: "" };
  it("separates typical mistakes from infrastructure errors", () => {
    expect(firstHint({ ...failed, errors: ["Unresolved reference: velocity", "Syntax error"] })).toBe("name");
    expect(firstHint({ ...failed, errors: ["Val cannot be reassigned"] })).toBe("immutable");
    expect(firstHint({ ...failed, errors: ["Kotlin compiler timed out"] })).toBeNull();
    expect(firstHint({ ...failed, output: "hello" })).toBe("output");
    expect(firstHint({ ...failed, tests: [{ name: "test", passed: false }] })).toBe("behavior");
    expect(firstHint({ ...failed, passed: true })).toBeNull();
  });

  it("always offers a distinct approved follow-up", () => {
    for (const kind of Object.keys(hints)) {
      const candidates = followUpKinds(kind as keyof typeof hints);
      expect(candidates.length).toBeGreaterThan(0);
      expect(candidates).not.toContain(kind);
    }
  });

  it("enforces the account and site budgets, with a separate budget the next day", async () => {
    const db = createClient({ url: "file::memory:" });
    try {
      await db.execute("CREATE TABLE kotlin_hint_usage (user_id TEXT, day TEXT, count INTEGER, UNIQUE(day, user_id))");
      const reserve = (user: string, day = "2026-12-17") =>
        db.execute({ sql: reserveHintSql, args: [user, day, day, 3, 2] }).then(r => r.rowsAffected);
      const first = await Promise.all([reserve("a"), reserve("a"), reserve("a")]);
      expect(first.reduce((sum, n) => sum + n, 0)).toBe(2);
      const site = await Promise.all([reserve("b"), reserve("c")]);
      expect(site.reduce((sum, n) => sum + n, 0)).toBe(1);
      expect(await reserve("a", "2026-12-18")).toBe(1);
    } finally {
      db.close();
    }
  });
});

describe("Optional hint selection", () => {
  afterEach(() => vi.unstubAllGlobals());
  const input = { apiKey: "fake", model: "test-model", title: "Ramp speed", exerciseType: "code-completion", first: "behavior" as const };
  const response = (text: string) => Response.json({ output: [{ type: "message", content: [{ type: "output_text", text }] }] });

  it("sends only bounded lesson context and displays vetted text", async () => {
    const fetchMock = vi.fn().mockResolvedValue(response("boundary"));
    vi.stubGlobal("fetch", fetchMock);
    await expect(selectFollowUp(input)).resolves.toBe(hints.boundary);
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.store).toBe(false);
    expect(Object.keys(JSON.parse(payload.input)).sort()).toEqual(["choices", "exerciseTitle", "exerciseType", "firstHint"]);
  });

  it("never relays provider prose or the answer to an exercise", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response("Here is the full solution")));
    await expect(selectFollowUp(input)).rejects.toThrow("No approved hint selected");
  });
});
