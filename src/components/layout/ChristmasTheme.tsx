"use client";

import { useEffect } from "react";

// This one-time theme ends at midnight after Epiphany in Minnesota (CST).
const START = Date.parse("2026-12-17T00:00:00-06:00");
const END = Date.parse("2027-01-04T00:00:00-06:00");
const MAX_TIMEOUT = 2_147_483_647;

export function ChristmasTheme() {
  useEffect(() => {
    const root = document.documentElement;
    let timer: number | undefined;

    const sync = () => {
      window.clearTimeout(timer);
      const now = Date.now();
      root.toggleAttribute("data-christmas-theme", now >= START && now < END);
      const nextChange = now < START ? START : END;
      if (now < nextChange) {
        timer = window.setTimeout(sync, Math.min(nextChange - now, MAX_TIMEOUT));
      }
    };

    sync();
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
      root.removeAttribute("data-christmas-theme");
    };
  }, []);

  return null;
}
