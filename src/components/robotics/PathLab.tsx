"use client";

import { useState } from "react";
import { LabPanel, LabSlider, PlaybackControls, useLabPlayback } from "./LabControls";
import { RobotMarker } from "./RobotMarker";

const ACCELERATION = 2;

function sampleRoute(detour: boolean) {
  let distance = 0;
  let previous = { x: 1, y: 2.6 };
  return Array.from({ length: 101 }, (_, index) => {
    const fraction = index / 100;
    const x = 1 + 8 * fraction;
    const y = detour ? 2.6 + 2.8 * Math.sin(Math.PI * fraction) ** 2 : 2.6;
    distance += Math.hypot(x - previous.x, y - previous.y);
    previous = { x, y };
    return { x, y, distance };
  });
}

const ROUTES = { direct: sampleRoute(false), detour: sampleRoute(true) };
const FIELD_WIDTH = 10;
const FIELD_HEIGHT = 6;

function fieldX(x: number) { return 26 + x * 40; }
function fieldY(y: number) { return 254 - y * 40; }

export function PathLab() {
  const [routeName, setRouteName] = useState<keyof typeof ROUTES>("detour");
  const [maxSpeed, setMaxSpeed] = useState(3);
  const [endHeading, setEndHeading] = useState(90);
  const route = ROUTES[routeName];
  const length = route[route.length - 1].distance;

  // A short route may have no cruise phase. Cap peak speed to leave room to stop.
  const peakSpeed = Math.min(maxSpeed, Math.sqrt(length * ACCELERATION));
  const rampTime = peakSpeed / ACCELERATION;
  const rampDistance = 0.5 * ACCELERATION * rampTime ** 2;
  const cruiseTime = Math.max(0, (length - 2 * rampDistance) / peakSpeed);
  const duration = 2 * rampTime + cruiseTime;
  const playback = useLabPlayback(duration);
  const time = Math.min(playback.time, duration);
  const remaining = duration - time;
  let distance = rampDistance + peakSpeed * (time - rampTime);
  let speed = peakSpeed;
  if (time <= rampTime) {
    distance = 0.5 * ACCELERATION * time ** 2;
    speed = ACCELERATION * time;
  } else if (remaining <= rampTime) {
    distance = length - 0.5 * ACCELERATION * remaining ** 2;
    speed = ACCELERATION * remaining;
  }

  const nextIndex = route.findIndex((point, index) => index > 0 && point.distance >= distance);
  const before = route[nextIndex - 1];
  const after = route[nextIndex];
  const fraction = (distance - before.distance) / (after.distance - before.distance);
  const x = before.x + fraction * (after.x - before.x);
  const y = before.y + fraction * (after.y - before.y);
  const heading = endHeading * distance / length;
  const tangent = Math.atan2(after.y - before.y, after.x - before.x);

  return (
    <LabPanel
      name="Compare a route and its timed trajectory"
      diagram={
        <svg viewBox="0 0 452 278" className="block w-full" role="img"
          aria-label="Practice field with an obstacle, a selected route, and a swerve robot whose facing is independent of travel direction">
          {Array.from({ length: FIELD_WIDTH + 1 }, (_, x) => (
            <line key={x} x1={fieldX(x)} x2={fieldX(x)} y1={fieldY(0)} y2={fieldY(FIELD_HEIGHT)} className="stroke-border" />
          ))}
          {Array.from({ length: FIELD_HEIGHT + 1 }, (_, y) => (
            <line key={y} x1={fieldX(0)} x2={fieldX(FIELD_WIDTH)} y1={fieldY(y)} y2={fieldY(y)} className="stroke-border" />
          ))}
          <rect x={fieldX(4.25)} y={fieldY(3.65)} width="60" height="84" rx="3" className="fill-accent/20 stroke-accent" />
          <text x={fieldX(5)} y={fieldY(1.75)} textAnchor="middle" fontSize="11" className="fill-foreground">Obstacle</text>
          <polyline points={route.map(({ x, y }) => `${fieldX(x).toFixed(1)},${fieldY(y).toFixed(1)}`).join(" ")}
            className={routeName === "detour" ? "fill-none stroke-primary" : "fill-none stroke-rose-500"}
            strokeWidth="2.6" strokeDasharray="5 4" />
          <text x={fieldX(1)} y={fieldY(2) + 4} textAnchor="middle" fontSize="11" className="fill-muted">Start</text>
          <text x={fieldX(9)} y={fieldY(2) + 4} textAnchor="middle" fontSize="11" className="fill-muted">Goal</text>
          <RobotMarker x={fieldX(x)} y={fieldY(y)} heading={heading} />
          {speed > 0.04 && (
            <g transform={`translate(${fieldX(x)} ${fieldY(y)}) rotate(${-tangent * 180 / Math.PI})`}>
              <path d="M17 0h12m-4-4 4 4-4 4" className="fill-none stroke-muted" strokeWidth="2" />
            </g>
          )}
        </svg>
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block space-y-1 text-xs font-medium">
          <span>Route</span>
          <select className="block w-full rounded-md border border-border bg-surface px-2 py-1"
            value={routeName} onChange={(event) => {
              playback.seek(0);
              setRouteName(event.currentTarget.value === "direct" ? "direct" : "detour");
            }}>
            <option value="detour">Detour</option>
            <option value="direct">Direct</option>
          </select>
        </label>
        <LabSlider label="Speed limit" value={maxSpeed} display={`${maxSpeed.toFixed(1)} m/s`} min={1} max={5} step={0.1} onChange={(value) => {
          playback.seek(0);
          setMaxSpeed(value);
        }} />
        <LabSlider label="Goal facing" value={endHeading} display={`${endHeading}°`} min={-180} max={180} step={5} onChange={setEndHeading} />
      </div>
      <PlaybackControls duration={duration} playback={playback} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
        <span>Route {length.toFixed(1)} m</span>
        <span>Speed {speed.toFixed(1)} m/s</span>
        <span>Facing {Math.round(heading)}°</span>
      </div>
      <p className="text-xs text-muted">
        {routeName === "direct" ? "The direct route crosses the obstacle." : "The curved route clears the obstacle."}
        {" "}The gray arrow shows the travel direction. The blue arrow shows the robot’s facing.
      </p>
    </LabPanel>
  );
}
