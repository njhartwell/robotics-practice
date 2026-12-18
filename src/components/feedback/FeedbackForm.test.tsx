import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { FeedbackForm } from "./FeedbackForm";

describe("FeedbackForm", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("requires a comment for step feedback and hides the rating scale", () => {
    render(
      <FeedbackForm
        lessonSlug="01-hello-kotlin"
        part="playground"
        stepId="concept-1"
        kind="inline"
      />
    );

    expect(screen.queryByRole("button", { name: /stars?/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Add a comment.");
  });

  it("submits multiple comments for the same step", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "feedback-1" }), {
        status: 201,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(
      <FeedbackForm
        lessonSlug="01-hello-kotlin"
        part="playground"
        stepId="concept-1"
        kind="inline"
      />
    );

    const comment = screen.getByRole("textbox");
    const send = screen.getByRole("button", { name: "Send feedback" });
    fireEvent.change(comment, {
      target: { value: "Clear robot example" },
    });
    fireEvent.click(send);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Thanks—your feedback was sent"
    );
    expect(comment).toHaveValue("");

    fireEvent.change(comment, { target: { value: "Please add a diagram" } });
    fireEvent.click(send);

    await screen.findByRole("status");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const context = {
      lessonSlug: "01-hello-kotlin",
      part: "playground",
      stepId: "concept-1",
      kind: "inline",
      rating: null,
    };
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      ...context,
      comment: "Clear robot example",
    });
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      ...context,
      comment: "Please add a diagram",
    });
  });

  it("keeps lesson feedback available after submitting a rating", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<FeedbackForm lessonSlug="01-hello-kotlin" part="playground" kind="lesson" />);

    const send = screen.getByRole("button", { name: "Send feedback" });
    fireEvent.click(send);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Choose a rating or add a comment."
    );

    const fourStars = screen.getByRole("button", { name: "4 stars" });
    fireEvent.click(fourStars);
    fireEvent.click(send);
    await screen.findByRole("status");
    expect(fourStars).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "5 stars" }));
    fireEvent.click(send);
    await screen.findByRole("status");
    expect(fetchMock.mock.calls.map(([, request]) => JSON.parse(request.body).rating))
      .toEqual([4, 5]);
  });
});
