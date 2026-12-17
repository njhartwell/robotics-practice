import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { KotlinPlayground } from "./KotlinPlayground";

vi.mock("./CodeEditor", () => ({
  CodeEditor: ({ value, onChange }: { value: string; onChange: (value: string) => void }) =>
    <textarea aria-label="Kotlin code" value={value} onChange={(e) => onChange(e.target.value)} />,
}));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("shows a useful first clue, keeps details collapsed, and requests no AI hint until clicked", async () => {
  vi.stubEnv("NEXT_PUBLIC_KOTLIN_AI_HINTS", "true");
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ passed: false, output: "", errors: ["Unresolved reference: speeds"], tests: [] }))
    .mockResolvedValueOnce(Response.json({ hint: "Check the previous line." }));
  vi.stubGlobal("fetch", fetchMock);
  render(<KotlinPlayground code="println(speeds)" exerciseId="01" lessonSlug="hello" />);
  fireEvent.click(screen.getByRole("button", { name: "Run" }));
  expect(await screen.findByText("Try this first")).toBeInTheDocument();
  expect(screen.getByText("Compiler details (1)").closest("details")).not.toHaveAttribute("open");
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Get another hint" }));
  expect(await screen.findByText("Check the previous line.")).toBeInTheDocument();
  expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({ exerciseId: "01", lessonSlug: "hello", kind: "name" });
  fireEvent.change(screen.getByRole("textbox", { name: "Kotlin code" }), { target: { value: "println(speed)" } });
  expect(screen.queryByText("Try this first")).not.toBeInTheDocument();
});

it("keeps the built-in clue when the optional feature is disabled", async () => {
  vi.stubEnv("NEXT_PUBLIC_KOTLIN_AI_HINTS", "false");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ passed: false, output: "Wrong", errors: [], tests: [] })));
  render(<KotlinPlayground code="println(1)" exerciseId="02" lessonSlug="hello" />);
  fireEvent.click(screen.getByRole("button", { name: "Run" }));
  expect(await screen.findByText(/Check the order/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Get another hint" })).not.toBeInTheDocument();
});

it("shows the expected token and the unaltered compiler message together", async () => {
  const message = "Syntax error: Expecting ')'.";
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({
    passed: false, output: "", errors: [message], tests: [],
    diagnostic: { message, line: 2 },
  })));
  render(<KotlinPlayground code={"fun main() {\n  println(1\n}"} exerciseId="03" lessonSlug="hello" />);
  fireEvent.click(screen.getByRole("button", { name: "Run" }));
  expect(await screen.findByText(/Start at line 2.*closing parenthesis/)).toBeVisible();
  expect(screen.getByText("Compiler error · line 2")).toBeVisible();
  expect(screen.getAllByText(message).some((node) => !node.closest("details"))).toBe(true);
});
