import type { ReactNode } from "react";

export function LessonIllustration({
  label,
  children,
  caption,
}: {
  label: string;
  children: ReactNode;
  caption: string;
}) {
  return (
    <figure className="my-5 overflow-hidden rounded-xl border border-border bg-background">
      <svg
        viewBox="0 0 400 164"
        role="img"
        aria-label={label}
        className="mx-auto block w-full max-w-lg text-foreground"
        fontSize="14"
      >
        {children}
      </svg>
      <figcaption className="border-t border-border bg-surface px-4 py-2.5 text-sm text-muted">
        {caption}
      </figcaption>
    </figure>
  );
}

export function DiagramArrow({
  from,
  to,
}: {
  from: [number, number];
  to: [number, number];
}) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI;
  return (
    <g className="fill-none stroke-primary" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
      <path d="M-7-5L0 0l-7 5" transform={`translate(${to.join(" ")}) rotate(${angle})`} />
    </g>
  );
}
