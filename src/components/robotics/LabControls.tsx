import { useEffect, useState, type ReactNode } from "react";

export const labButton =
  "rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-semibold hover:border-primary hover:text-primary";

export function LabPanel({
  name,
  diagram,
  children,
}: {
  name: string;
  diagram: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="my-5 overflow-hidden rounded-xl border border-border bg-background">
      <figcaption className="border-b border-border px-4 py-2.5 text-sm font-semibold">
        {name}
      </figcaption>
      {diagram}
      <div className="space-y-3 border-t border-border bg-surface p-4 text-sm">
        {children}
      </div>
    </figure>
  );
}

export function LabSlider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block min-w-0 space-y-1">
      <span className="flex flex-wrap justify-between gap-x-2 text-xs font-medium">
        <span>{label}</span>
        <span aria-hidden="true" className="font-mono tabular-nums text-muted">{display}</span>
      </span>
      <input
        type="range"
        className="block h-5 w-full accent-primary"
        value={value}
        aria-valuetext={display}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </label>
  );
}

export function useLabPlayback(duration: number, initialTime = 0) {
  const [time, setTime] = useState(initialTime);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  useEffect(() => {
    if (startedAt === null) return;
    const start = startedAt;
    let frame: number;

    function tick(now: number) {
      const elapsed = Math.max(0, (now - start) / 1000);
      setTime(Math.min(elapsed, duration));
      if (elapsed < duration) {
        frame = requestAnimationFrame(tick);
      } else {
        setStartedAt(null);
      }
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, startedAt]);

  function seek(nextTime: number) {
    setStartedAt(null);
    setTime(nextTime);
  }

  function toggle() {
    if (startedAt !== null) {
      setStartedAt(null);
      return;
    }
    const resumeAt = time >= duration ? 0 : time;
    setTime(resumeAt);
    setStartedAt(performance.now() - resumeAt * 1000);
  }

  return { time, playing: startedAt !== null, seek, toggle };
}

export function PlaybackControls({
  duration,
  playback,
}: {
  duration: number;
  playback: ReturnType<typeof useLabPlayback>;
}) {
  const { time, playing, seek, toggle } = playback;
  const seekSteps = 400;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex gap-2">
        <button type="button" className={labButton} onClick={toggle}>
          {playing ? "Pause" : time >= duration ? "Replay" : "Play"}
        </button>
        <button type="button" className={labButton} onClick={() => seek(0)}>
          Reset time
        </button>
      </div>
      <div className="min-w-28 flex-1">
        <LabSlider
          label="Time"
          value={Math.round(time / duration * seekSteps)}
          display={`${time.toFixed(2)} s / ${duration.toFixed(2)} s`}
          min={0}
          max={seekSteps}
          step={1}
          onChange={(step) => seek(step / seekSteps * duration)}
        />
      </div>
    </div>
  );
}
