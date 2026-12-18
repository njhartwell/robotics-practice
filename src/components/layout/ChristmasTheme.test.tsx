import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChristmasTheme } from "./ChristmasTheme";

const expiry = Date.parse("2027-01-04T06:00:00Z");
const start = Date.parse("2026-12-17T06:00:00Z");
const themed = () => document.documentElement.hasAttribute("data-christmas-theme");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("ChristmasTheme", () => {
  it("starts at the beginning of its one-time window", () => {
    vi.useFakeTimers();
    vi.setSystemTime(start - 1);
    render(<ChristmasTheme />);
    expect(themed()).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(themed()).toBe(true);
  });

  it("switches off at midnight Central after Epiphany, even on an open page", () => {
    vi.useFakeTimers();
    vi.setSystemTime(expiry - 1);
    render(<ChristmasTheme />);
    expect(themed()).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(themed()).toBe(false);
  });

  it("rechecks the clock when a sleeping or cached page returns", () => {
    vi.useFakeTimers();
    vi.setSystemTime(expiry - 60_000);
    render(<ChristmasTheme />);
    vi.setSystemTime(expiry);
    window.dispatchEvent(new Event("pageshow"));
    expect(themed()).toBe(false);
  });

  it("leaves the regular theme in place on a fresh visit after Epiphany", () => {
    vi.useFakeTimers();
    vi.setSystemTime(expiry);
    render(<ChristmasTheme />);
    expect(themed()).toBe(false);
  });
});
