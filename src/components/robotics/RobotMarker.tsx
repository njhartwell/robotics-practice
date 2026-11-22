export function RobotMarker({ x, y, heading }: { x: number; y: number; heading: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${-heading})`}>
      <rect x="-13" y="-11" width="26" height="22" rx="4" className="fill-surface stroke-primary" strokeWidth="2" />
      <path d="M-5 0H7M2-5l5 5-5 5" className="fill-none stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
