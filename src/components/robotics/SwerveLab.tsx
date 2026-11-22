"use client";

import { useId, useState } from "react";
import { LabPanel, LabSlider, labButton } from "./LabControls";

const MODULES = [
  { name: "FL", x: 0.3, y: 0.3 },
  { name: "FR", x: 0.3, y: -0.3 },
  { name: "BL", x: -0.3, y: 0.3 },
  { name: "BR", x: -0.3, y: -0.3 },
];
const DEGREES = 180 / Math.PI;
const COMMANDS = [
  { label: "Translate", x: 1, y: 1, omega: 0 },
  { label: "Spin", x: 0, y: 0, omega: 3 },
  { label: "Combine", x: 1, y: 0, omega: 2 },
];

export function SwerveLab() {
  const arrowId = useId();
  const [vx, setVX] = useState(1);
  const [vy, setVY] = useState(0);
  const [omega, setOmega] = useState(2);
  const [heading, setHeading] = useState(0);
  const [fieldRelative, setFieldRelative] = useState(false);
  const radians = heading / DEGREES;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const robotVX = fieldRelative ? vx * cos + vy * sin : vx;
  const robotVY = fieldRelative ? -vx * sin + vy * cos : vy;

  const modules = MODULES.map(({ name, x, y }) => {
    const wheelVX = robotVX - omega * y;
    const wheelVY = robotVY + omega * x;
    const speed = Math.hypot(wheelVX, wheelVY);
    return {
      name, x, y, speed,
      angle: speed > 1e-8 ? Math.atan2(wheelVY, wheelVX) * DEGREES : 0,
    };
  });

  return (
    <LabPanel
      name="Swerve module vectors"
      diagram={
        <svg viewBox="0 0 480 320" className="block w-full" role="img" aria-label="Top-down square swerve chassis with an arrow at each wheel showing its velocity">
          <defs>
            <marker id={arrowId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0L10 5L0 10Z" className="fill-primary" />
            </marker>
          </defs>
          <path d="M25 287h42m-7-5 7 5-7 5M25 287v-42m-5 7 5-7 5 7" className="fill-none stroke-muted" />
          <text x="73" y="291" className="fill-muted" fontSize="12">field +X</text>
          <text x="28" y="240" className="fill-muted" fontSize="12">+Y</text>
          <g transform={`translate(240 160) rotate(${-heading})`}>
            <rect x="-66" y="-66" width="132" height="132" rx="12" className="fill-surface stroke-muted" strokeWidth="2" />
            <path d="M-17 0H28m-12-12 12 12-12 12" className="fill-none stroke-muted" strokeWidth="2" strokeLinecap="round" />
            {modules.map(({ name, x, y, speed, angle }) => (
              <g key={name} transform={`translate(${x * 170} ${-y * 170})`}>
                <circle r="13" className="fill-background stroke-border" strokeWidth="2" />
                {speed > 1e-8 && (
                  <g transform={`rotate(${-angle})`}>
                    <rect x="-11" y="-4" width="22" height="8" rx="2" className="fill-muted" />
                    <line x2={speed * 17} className="stroke-primary" strokeWidth="2.5" markerEnd={`url(#${arrowId})`} />
                  </g>
                )}
                <text y="4" textAnchor="middle" transform={`translate(${-Math.sign(x) * 17} 0) rotate(${heading})`}
                  className="fill-foreground" fontSize="10" fontWeight="600">{name}</text>
              </g>
            ))}
          </g>
        </svg>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {COMMANDS.map(({ label, x, y, omega }) => (
          <button key={label} type="button" className={labButton} onClick={() => {
            setVX(x);
            setVY(y);
            setOmega(omega);
          }}>{label}</button>
        ))}
        <label className="ml-auto flex min-h-8 items-center gap-2">
          <input type="checkbox" className="accent-primary" checked={fieldRelative}
            onChange={(event) => setFieldRelative(event.currentTarget.checked)} />
          Field-relative input
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <LabSlider label="X speed" value={vx} display={`${vx.toFixed(1)} m/s`} min={-2} max={2} step={0.1} onChange={setVX} />
        <LabSlider label="Y speed" value={vy} display={`${vy.toFixed(1)} m/s`} min={-2} max={2} step={0.1} onChange={setVY} />
        <LabSlider label="Spin rate" value={omega} display={`${omega.toFixed(1)} rad/s`} min={-4} max={4} step={0.1} onChange={setOmega} />
        <LabSlider label="Chassis heading" value={heading} display={`${heading}°`} min={-180} max={180} step={5} onChange={setHeading} />
      </div>
      <dl className="grid grid-cols-2 gap-2 rounded-lg bg-background p-2 text-xs sm:grid-cols-4">
        {modules.map(({ name, speed, angle }) => (
          <div key={name} className="space-y-1 px-1">
            <dt className="font-semibold">{name}</dt>
            <dd className="font-mono text-muted">{speed.toFixed(2)} m/s · {speed > 1e-8 ? `${Math.round(angle)}°` : "rest"}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted">Wheel angles are relative to the chassis. Arrow lengths show raw target speeds before wheel-speed limiting.</p>
    </LabPanel>
  );
}
