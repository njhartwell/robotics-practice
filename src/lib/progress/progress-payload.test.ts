import { describe, expect, it } from "vitest";
import { createDefaultProgress } from "./types";
import { isUserProgress } from "./progress-payload";

describe("isUserProgress", () => {
  it("accepts a complete progress document", () => {
    expect(isUserProgress(createDefaultProgress())).toBe(true);
  });

  it("accepts saved robotics lessons alongside existing lessons", () => {
    const lesson = { started: true, completed: false, exercises: {} };
    expect(
      isUserProgress({
        ...createDefaultProgress(),
        lessons: {
          "01-hello-kotlin": { ...lesson, lessonSlug: "01-hello-kotlin", part: "playground" },
          "swerve-drive": { ...lesson, lessonSlug: "swerve-drive", part: "robotics" },
        },
      })
    ).toBe(true);
  });

  it("rejects malformed progress documents", () => {
    expect(isUserProgress({ version: 1, profile: {} })).toBe(false);
    expect(
      isUserProgress({
        ...createDefaultProgress(),
        lessons: { bad: { lessonSlug: "bad" } },
      })
    ).toBe(false);
    expect(isUserProgress(null)).toBe(false);
  });
});
