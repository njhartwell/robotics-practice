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

describe("common diagnostics verified against the Kotlin compiler", () => {
  it.each([
    [`Syntax error: Expecting '"'.`, "double quote"],
    ["Incorrect character literal.", "one character"],
    ["Syntax error: Parameter name expected.", "before the colon"],
    ["Syntax error: Type expected.", "expected a type"],
    ["Syntax error: Expecting property name or receiver type.", "expected a name"],
    ["Syntax error: Expecting ','" , "expected a comma"],
    ["Syntax error: Expecting comma or ')'.", "comma or a closing parenthesis"],
    ["Syntax error: Expecting '->'.", "expected an arrow"],
    ["Syntax error: Expecting an expression.", "produces a value"],
  ])("gives a targeted clue for %s", (message, expected) => {
    const result = failure(message);
    expect(firstHint(result)).toBe("syntax");
    expect(firstHintText(result, "syntax")).toContain(expected);
  });

  it("recognizes a missing initializer even when the first error is not labeled syntax", () => {
    const result = failure("This variable must either have an explicit type or be initialized.");
    result.errors.push("Syntax error: Expecting an expression.");
    expect(firstHint(result)).toBe("syntax");
    expect(firstHintText(result, "syntax")).toContain("after the equals sign");
  });

  it("does not diagnose a missing brace when the compiler also reports an unclosed comment", () => {
    const result = failure("Syntax error: Expecting '}'.");
    result.errors.push("Syntax error: Unclosed comment.");
    expect(firstHintText(result, "syntax")).toContain("unclosed block comment");
    expect(firstHintText(result, "syntax")).not.toContain("line 2");
  });
});
