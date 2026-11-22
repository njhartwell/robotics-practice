"use client";

import { useState } from "react";
import { LabPanel, LabSlider } from "./LabControls";
import { RobotMarker } from "./RobotMarker";

type Point = { x: number; y: number };

// Travel east for 3 m, turn in place, then travel north for 2 m.
const ROUTE = [{ x: 1, y: 1 }, { x: 4, y: 1 }, { x: 4, y: 3 }];
const VISION = { x: 4.04, y: 0.94 };

function fieldX(x: number) { return 32 + x * 60; }
function fieldY(y: number) { return 255 - y * 60; }
function points(path: Point[]) {
  return path.map(({ x, y }) => `${fieldX(x)},${fieldY(y)}`).join(" ");
}

export function PoseLab({ mode }: { mode: "odometry" | "vision" }) {
  const [travel, setTravel] = useState(5);
  const [bias, setBias] = useState(12);
  const [weight, setWeight] = useState(0.65);
  const visionMode = mode === "vision";
  const heading = travel > 3 ? 90 : 0;
  const east = Math.min(3, travel);
  const north = Math.max(0, travel - 3);
  const truth = { x: 1 + east, y: 1 + north };
  const scale = 1 + bias / 100;
  const odometry = { x: 1 + east * scale, y: 1 + north * scale };

  // The frame was captured at the turn and arrives 1 m into the north leg.
  // Its XY innovation is applied at capture time, then later motion is replayed.
  const received = visionMode && travel >= 4;
  const odometryAtCapture = { x: 1 + 3 * scale, y: 1 };
  const fused = {
    x: odometry.x + (received ? weight * (VISION.x - odometryAtCapture.x) : 0),
    y: odometry.y + (received ? weight * (VISION.y - odometryAtCapture.y) : 0),
  };
  const error = Math.hypot(fused.x - truth.x, fused.y - truth.y);
  const odometryPath = travel > 3 ? [ROUTE[0], odometryAtCapture, odometry] : [ROUTE[0], odometry];

  return (
    <LabPanel
      name={visionMode ? "Fuse a delayed AprilTag observation" : "See encoder error accumulate"}
      diagram={
        <svg viewBox="0 0 390 278" className="mx-auto block w-full max-w-lg" role="img"
          aria-label={visionMode ? "FRC field axes, true and odometry tracks, camera observation, and estimated robot pose" : "FRC field axes, true track, odometry track, and estimated robot pose"}>
          {[0, 1, 2, 3, 4, 5].map((x) => (
            <g key={x}>
              <line x1={fieldX(x)} x2={fieldX(x)} y1="15" y2="255" className="stroke-border" />
              <text x={fieldX(x)} y="271" textAnchor="middle" fontSize="10" className="fill-muted">{x}</text>
            </g>
          ))}
          {[0, 1, 2, 3, 4].map((y) => (
            <g key={y}>
              <line x1="32" x2="332" y1={fieldY(y)} y2={fieldY(y)} className="stroke-border" />
              <text x="21" y={fieldY(y) + 4} textAnchor="end" fontSize="10" className="fill-muted">{y}</text>
            </g>
          ))}
          <text x="340" y="259" fontSize="11" className="fill-muted">X (m)</text>
          <text x="5" y="11" fontSize="11" className="fill-muted">Y (m)</text>
          <polyline points={points(ROUTE)} className="fill-none stroke-muted" strokeWidth="1.5" strokeDasharray="4 4" />
          <polyline points={points(odometryPath)} className="fill-none stroke-accent" strokeWidth="3" strokeDasharray="2 3" />
          <circle cx={fieldX(truth.x)} cy={fieldY(truth.y)} r="5" className="fill-muted" />
          {visionMode && (
            <g transform="translate(365 194)">
              <rect width="17" height="17" className="fill-foreground" rx="2" />
              <path d="M4 4h9v9H4zM6 6h3v3H6z" fillRule="evenodd" className="fill-background" />
              <text y="-5" x="8" textAnchor="middle" fontSize="9" className="fill-muted">Tag</text>
            </g>
          )}
          {received && (
            <g>
              <line x1="365" y1="202" x2={fieldX(VISION.x)} y2={fieldY(VISION.y)} className="stroke-success" strokeDasharray="2 4" />
              <rect x={fieldX(VISION.x) - 4} y={fieldY(VISION.y) - 4} width="8" height="8" className="fill-success" />
            </g>
          )}
          <RobotMarker x={fieldX(fused.x)} y={fieldY(fused.y)} heading={heading} />
        </svg>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <LabSlider label="Distance traveled" value={travel} display={`${travel.toFixed(1)} m`} min={0} max={5} step={0.1} onChange={setTravel} />
        {visionMode ? (
          <LabSlider label="Vision correction weight" value={weight} display={`${Math.round(weight * 100)}%`} min={0} max={1} step={0.05} onChange={setWeight} />
        ) : (
          <LabSlider label="Encoder distance bias" value={bias} display={`${bias}%`} min={-15} max={20} step={1} onChange={setBias} />
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
        <span>Estimated ({fused.x.toFixed(2)}, {fused.y.toFixed(2)}) m</span>
        <span>Heading {heading}°</span>
        <span>Position error {error.toFixed(2)} m</span>
      </div>
      <p className="text-xs text-muted">
        Gray dot shows true position. Amber trail shows odometry. Blue robot shows the current estimate.
        {visionMode ? " The green square marks the camera pose observation at capture, delivered after another meter of driving." : " The simulation turns the robot in place at the corner."}
      </p>
    </LabPanel>
  );
}
