import type { KotlinGradeResult } from "./kotlin-grader-types";

export const hints = {
  name: "Check the spelling and capitalization of the highlighted name. Is it declared where this line can see it?",
  type: "Compare the type Kotlin expected with the value you supplied. Start at the assignment, argument, or return expression it points to.",
  syntax: "Start at the first error. Look there and on the previous line for an unmatched bracket, missing quote, or missing separator.",
  immutable: "Find where the variable was declared. Is this line trying to change a value that was meant to stay fixed?",
  nullability: "Find the value that could be null. What should happen in the missing-value case before this line uses it?",
  returns: "Trace each path through the function. Does every path produce the kind of value the exercise asks for?",
  output: "Your code ran. Compare what it printed to the exercise: check the order, spaces, capitalization, and extra lines.",
  behavior: "Trace one small example by hand. Where does what your code does first differ from what the instructions ask for?",
  boundary: "Try a smallest or empty input, if the instructions allow it. Does your code still handle that case?",
  runtime: "Start with the first operation that failed while running. What assumption does it make about the value or collection at that point?",
  unknown: "Start with the first reported error. Read the line it points to and the one before it, then try one small change.",
} as const;

export type HintKind = keyof typeof hints;
export const isHintKind = (value: unknown): value is HintKind =>
  typeof value === "string" && Object.hasOwn(hints, value);

export function firstHint(result: KotlinGradeResult): HintKind | null {
  if (result.passed) return null;
  const error = result.diagnostic?.message ?? result.errors[0];
  if (error) {
    if (/unavailable|timed out|configured|invalid response|failed to (?:connect|fetch)|^offline|did not return any test results/i.test(error)) return null;
    if (/unresolved reference|cannot access/i.test(error)) return "name";
    if (/val cannot be reassigned/i.test(error)) return "immutable";
    if (/nullable receiver|safe .{0,12} calls|non-null asserted/i.test(error)) return "nullability";
    if (/return expression required|a return expression|must return/i.test(error)) return "returns";
    if (/type mismatch|argument type mismatch|initializer type mismatch/i.test(error)) return "type";
    if (/expecting|unexpected tokens|syntax error/i.test(error)) return "syntax";
    if (/Exception\b|index out of bounds/i.test(error)) return "runtime";
    return "unknown";
  }
  return result.tests.length ? "behavior" : "output";
}

export function firstHintText(result: KotlinGradeResult, kind: HintKind): string {
  const message = result.diagnostic?.message ?? result.errors[0] ?? "";
  const start = result.diagnostic ? `Start at line ${result.diagnostic.line}. ` : "";
  if (kind !== "syntax") return start + hints[kind];

  // Only name a specific token when the compiler named it.
  const expected = /expect(?:ing|ed)\s+['‘"`]([)\]}(\[{,;:=])['’"`]/i.exec(message)?.[1];
  switch (expected) {
    case ")": return start + "Kotlin expected a closing parenthesis. Find where the call or expression opens and check where its arguments end.";
    case "]": return start + "Kotlin expected a closing square bracket. Check where the index or bracketed expression starts and ends.";
    case "}": return start + "Kotlin expected a closing brace. Follow the braces around the nearest function or block, including any nested block.";
    case ",": return start + "Kotlin expected a comma. Look between neighboring arguments or entries and see where one ends and the next begins.";
    case "(": return start + "Kotlin expected an opening parenthesis. Check where this declaration, call, or condition begins.";
    default:
      return start + (result.diagnostic
        ? "Check the syntax on this line and the line immediately above. The compiler may have noticed the problem after it began."
        : hints.syntax);
  }
}

export function followUpKinds(kind: HintKind): readonly HintKind[] {
  switch (kind) {
    case "output": return ["behavior", "boundary"];
    case "behavior": return ["boundary", "output"];
    case "runtime": return ["boundary", "nullability"];
    default: return ["syntax", "name", "type", "returns", "nullability"].filter(
      (candidate): candidate is HintKind => isHintKind(candidate) && candidate !== kind
    );
  }
}
