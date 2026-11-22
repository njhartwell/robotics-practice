"use client";

import { useMemo, useState } from "react";
import { LabPanel, LabSlider, PlaybackControls, useLabPlayback } from "./LabControls";

const DURATION = 8;
const DT = 0.02;
const SETPOINT = 1;
const CHART = { left: 54, right: 484, top: 20, bottom: 210 };

function simulate(kP: number, kI: number, kD: number) {
  let position = 0;
  let velocity = 0;
  let integral = 0;
  let previousError = SETPOINT;
  const samples = [];

  for (let tick = 0; tick <= DURATION / DT; tick++) {
    const error = SETPOINT - position;
    const derivative = (error - previousError) / DT;
    const p = kP * error;
    const i = Math.max(-2, Math.min(2, kI * integral));
    const d = kD * derivative;
    const command = Math.max(-6, Math.min(6, p + i + d));
    samples.push({ position, p, i, d, command });

    // Unit-mass axis with viscous drag and a constant opposing load.
    const acceleration = command - 0.65 * velocity - 0.8;
    velocity += acceleration * DT;
    position += velocity * DT;
    integral = kI > 0 ? Math.max(-2 / kI, Math.min(2 / kI, integral + error * DT)) : 0;
    previousError = error;
  }
  return samples;
}

function chartX(time: number) {
  return CHART.left + (CHART.right - CHART.left) * time / DURATION;
}

export function PidLab() {
  const [kP, setKP] = useState(3);
  const [kI, setKI] = useState(0);
  const [kD, setKD] = useState(0);
  const playback = useLabPlayback(DURATION, DURATION);
  const samples = useMemo(() => simulate(kP, kI, kD), [kP, kI, kD]);
  const sampleIndex = Math.round(playback.time / DT);
  const sample = samples[sampleIndex];
  const minPosition = Math.floor(Math.min(-0.5, ...samples.map(({ position }) => position)) * 2) / 2;
  const maxPosition = Math.ceil(Math.max(2.5, ...samples.map(({ position }) => position)) * 2) / 2;
  const ticks = Array.from({ length: (maxPosition - minPosition) * 2 + 1 }, (_, index) =>
    minPosition + index / 2
  );

  function chartY(position: number) {
    return CHART.bottom - (CHART.bottom - CHART.top) * (position - minPosition) / (maxPosition - minPosition);
  }

  function points(end: number) {
    return samples.slice(0, end + 1).map(({ position }, index) =>
      `${chartX(index * DT).toFixed(1)},${chartY(position).toFixed(1)}`
    ).join(" ");
  }

  return (
    <LabPanel
      name="Explore a PID step response"
      diagram={
        <svg viewBox="0 0 508 259" className="block w-full" role="img" aria-label="Position over eight seconds, with the setpoint shown as a dashed horizontal line">
          {ticks.map((position) => (
            <g key={position}>
              <line x1={CHART.left} x2={CHART.right} y1={chartY(position)} y2={chartY(position)}
                className={position === SETPOINT ? "stroke-muted" : "stroke-border"}
                strokeDasharray={position === SETPOINT ? "5 4" : undefined} />
              <text x="46" y={chartY(position) + 4} textAnchor="end" className="fill-muted" fontSize="12">{position}</text>
            </g>
          ))}
          {[0, 2, 4, 6, 8].map((time) => (
            <text key={time} x={chartX(time)} y="228" textAnchor="middle" className="fill-muted" fontSize="12">{time}</text>
          ))}
          <text x="17" y="115" transform="rotate(-90 17 115)" textAnchor="middle" className="fill-muted" fontSize="12">Position (m)</text>
          <text x="269" y="248" textAnchor="middle" className="fill-muted" fontSize="12">Time (s)</text>
          <polyline points={points(sampleIndex)} className="fill-none stroke-primary" strokeWidth="2.7" />
          <circle cx={chartX(sampleIndex * DT)} cy={chartY(sample.position)} r="4" className="fill-primary" />
        </svg>
      }
    >
      <div className="grid grid-cols-3 gap-3">
        <LabSlider label="P gain" value={kP} display={kP.toFixed(1)} min={0.5} max={8} step={0.1} onChange={setKP} />
        <LabSlider label="I gain" value={kI} display={kI.toFixed(1)} min={0} max={2} step={0.1} onChange={setKI} />
        <LabSlider label="D gain" value={kD} display={kD.toFixed(1)} min={0} max={4} step={0.1} onChange={setKD} />
      </div>
      <PlaybackControls duration={DURATION} playback={playback} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
        <span>Position {sample.position.toFixed(2)} m</span>
        <span>Error {(SETPOINT - sample.position).toFixed(2)} m</span>
        <span>P {sample.p.toFixed(2)} N</span>
        <span>I {sample.i.toFixed(2)} N</span>
        <span>D {sample.d.toFixed(2)} N</span>
        <span>Force {sample.command.toFixed(2)} N</span>
      </div>
      <p className="text-xs text-muted">
        The dashed line marks the target at 1 meter. The cart has a steady force
        pulling it backward. Its motor can push up to 6 newtons in either
        direction. Force means a push or a pull. We measure it in newtons (N).
      </p>
    </LabPanel>
  );
}
