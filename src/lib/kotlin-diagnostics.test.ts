import { describe, expect, it } from "vitest";
import { primaryLocalDiagnostic } from "./kotlin-diagnostics";
import { firstHint, firstHintText } from "./kotlin-hints";
import type { KotlinGradeResult } from "./kotlin-grader-types";

const failure = (message: string): KotlinGradeResult => ({
  passed: false, output: "", errors: [message], tests: [],
  diagnostic: { message, line: 2 },
});

describe("compiler-specific hints", () => {
  it.each([
    ["Syntax error: Expecting ')'.", "closing parenthesis"],
    ["Expecting ']'", "closing square bracket"],
    ["Expecting '}'", "closing brace"],
    ["Expecting ','", "comma"],
  ])("uses the reported token in %s instead of suggesting unrelated edits", (message, expected) => {
    const result = failure(message);
    expect(firstHint(result)).toBe("syntax");
    expect(firstHintText(result, "syntax")).toContain("Start at line 2.");
    expect(firstHintText(result, "syntax")).toContain(expected);
  });
  it("doesn't guess a token for vague errors", () => {
    const result = failure("Unexpected tokens (use ';' to separate expressions on the same line)");
    expect(firstHintText(result, "syntax")).toMatch(/line 2.*line immediately above/);
    expect(firstHintText(result, "syntax")).not.toMatch(/parenthesis|semicolon/);
  });
  it("pairs a local CLI error with an editor line, not a hidden test line", () => {
    const raw = "e: file:///tmp/Tests.kt:4:8: unrelated hidden error\ne: file:///tmp/File.kt:2:13: Syntax error: Expecting ')'.\n";
    expect(primaryLocalDiagnostic(raw, "fun main() {\n  println(1\n}")).toEqual({
      message: "Syntax error: Expecting ')'.", line: 2,
    });
    expect(primaryLocalDiagnostic(raw, "too short")).toBeUndefined();
  });
});
