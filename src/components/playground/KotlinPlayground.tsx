"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { firstHint, firstHintText, type HintKind } from "@/lib/kotlin-hints";
import { CodeEditor } from "./CodeEditor";
import type {
  KotlinGradeRequest,
  KotlinGradeResult,
} from "@/lib/kotlin-grader-types";
import {
  CheckCircle,
  Loader2,
  Play,
  RotateCcw,
  XCircle,
} from "lucide-react";

const DRAFT_KEY_PREFIX = "frc-kotlin-draft:";

interface KotlinPlaygroundProps {
  code: string;
  exerciseId: string;
  lessonSlug: string;
  onGradeResult?: (result: KotlinGradeResult) => void;
}

export function KotlinPlayground({
  code,
  exerciseId,
  lessonSlug,
  onGradeResult,
}: KotlinPlaygroundProps) {
  const [currentCode, setCurrentCode] = useState(code);
  const [result, setResult] = useState<KotlinGradeResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const revision = useRef(0);
  const runPending = useRef(false);
  const draftKey = useMemo(
    () => `${DRAFT_KEY_PREFIX}${exerciseId}`,
    [exerciseId]
  );

  useEffect(() => {
    const savedDraft = window.localStorage.getItem(draftKey);
    if (savedDraft && savedDraft !== code) {
      queueMicrotask(() => setCurrentCode(savedDraft));
    }
  }, [code, draftKey]);

  const handleCodeChange = useCallback(
    (nextCode: string) => {
      revision.current += 1;
      setCurrentCode(nextCode);
      window.localStorage.setItem(draftKey, nextCode);
      setResult(null);
    },
    [draftKey]
  );

  const handleReset = useCallback(() => {
    revision.current += 1;
    setCurrentCode(code);
    setResult(null);
    window.localStorage.removeItem(draftKey);
  }, [code, draftKey]);

  const handleRun = useCallback(async () => {
    if (runPending.current) return;
    runPending.current = true;
    const checkedRevision = revision.current;

    setIsRunning(true);
    setResult(null);

    const request: KotlinGradeRequest = {
      action: "grade",
      lessonSlug,
      exerciseId,
      code: currentCode,
    };

    let gradeResult: KotlinGradeResult;
    let graded = false;
    try {
      const response = await fetch("/api/kotlin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const data: unknown = await response.json();

      if (!response.ok || !isGradeResult(data)) {
        gradeResult = failedRequestResult(
          getResponseError(data) ?? "The grader returned an invalid response."
        );
      } else {
        gradeResult = data;
        graded = true;
      }
    } catch {
      gradeResult = failedRequestResult(
        "The grader is unavailable right now. Check your connection and try again."
      );
    }

    runPending.current = false;
    setIsRunning(false);
    if (revision.current !== checkedRevision) return;
    setResult(gradeResult);
    if (graded && (gradeResult.passed || firstHint(gradeResult))) onGradeResult?.(gradeResult);
  }, [currentCode, exerciseId, lessonSlug, onGradeResult]);

  return (
    <div className="rounded-lg overflow-hidden border border-border">
      <div className="relative">
        <CodeEditor
          value={currentCode}
          onChange={handleCodeChange}
          onRun={handleRun}
        />
        <div className="absolute top-2 right-2 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={isRunning || currentCode === code}
            className="inline-flex items-center gap-1 rounded bg-slate-700 px-2 py-1.5 text-xs text-white transition-colors hover:bg-slate-600 disabled:opacity-40"
            title="Reset to starter code"
          >
            <RotateCcw size={14} /> Reset
          </button>
          <button
            type="button"
            onClick={handleRun}
            disabled={isRunning}
            className="inline-flex items-center gap-1 rounded bg-success px-2 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-success/90 disabled:opacity-50"
            title="Run (Ctrl+Enter or Command+Enter)"
          >
            {isRunning ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Play size={14} fill="white" />
            )}
            {isRunning ? "Checking" : "Run"}
          </button>
        </div>
      </div>

      {result && <GradeResultPanel result={result} exerciseId={exerciseId} lessonSlug={lessonSlug} />}
    </div>
  );
}

function GradeResultPanel({ result, exerciseId, lessonSlug }: {
  result: KotlinGradeResult; exerciseId: string; lessonSlug: string;
}) {
  const clue = firstHint(result);
  return (
    <div
      aria-live="polite"
      className="max-h-56 space-y-2 overflow-y-auto border-t border-border bg-[#1e293b] p-3 font-mono text-sm"
    >
      {clue && (
        <div className="rounded border border-amber-300/40 bg-amber-300/10 p-2 font-sans text-amber-100">
          <p className="font-semibold">Try this first</p>
          <p>{firstHintText(result, clue)}</p>
          {process.env.NEXT_PUBLIC_KOTLIN_AI_HINTS === "true" && (
            <ExtraHint kind={clue} exerciseId={exerciseId} lessonSlug={lessonSlug} />
          )}
        </div>
      )}
      {result.diagnostic && (
        <div className="text-red-300">
          <p className="font-sans font-semibold">Compiler error · line {result.diagnostic.line}</p>
          <p className="whitespace-pre-wrap text-xs">{result.diagnostic.message}</p>
        </div>
      )}
      {result.errors.length > 0 && (clue ? (
        <details className="text-red-300">
          <summary className="cursor-pointer">Compiler details ({result.errors.length})</summary>
          <pre className="mt-2 whitespace-pre-wrap text-xs">{result.errors.join("\n")}</pre>
        </details>
      ) : (
        <p className="whitespace-pre-wrap text-red-300">{result.errors.join("\n")}</p>
      ))}

      {result.tests.map((test, index) => (
        <div
          key={`${index}:${test.name}`}
          className={`flex items-start gap-2 ${
            test.passed ? "text-green-300" : "text-red-300"
          }`}
        >
          {test.passed ? (
            <CheckCircle size={14} className="mt-0.5 shrink-0" />
          ) : (
            <XCircle size={14} className="mt-0.5 shrink-0" />
          )}
          <span>
            {formatTestName(test.name)}
            {test.message && (
              <span className="block text-xs opacity-80">{test.message}</span>
            )}
          </span>
        </div>
      ))}

      {result.output && (
        <div className="whitespace-pre-wrap text-slate-200">
          <span className="text-slate-400">Output:</span>{"\n"}
          {result.output}
        </div>
      )}

      {result.passed && result.tests.length === 0 && !result.output && (
        <div className="flex items-center gap-2 text-green-300">
          <CheckCircle size={14} /> Your code passed.
        </div>
      )}
    </div>
  );
}

function ExtraHint({ kind, exerciseId, lessonSlug }: {
  kind: HintKind; exerciseId: string; lessonSlug: string;
}) {
  const [pending, setPending] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  async function requestHint() {
    if (inFlight.current || hint) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/kotlin/hint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exerciseId, lessonSlug, kind }),
      });
      const body = (await response.json()) as { hint?: string; error?: string };
      if (response.ok && typeof body.hint === "string") setHint(body.hint);
      else setError(body.error ?? "Extra hints aren’t available right now.");
    } catch {
      setError("Extra hints aren’t available right now.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <div className="mt-2">
      {!hint && <button type="button" onClick={requestHint} disabled={pending} className="rounded px-1 underline underline-offset-2 disabled:opacity-60">
        {pending ? "Looking for a hint…" : "Get another hint"}
      </button>}
      {hint && <p><strong>Another hint:</strong> {hint}</p>}
      {error && <p>{error}</p>}
    </div>
  );
}

function formatTestName(name: string): string {
  return name
    .replace(/^test/, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .trim()
    .replace(/^./, (character) => character.toUpperCase());
}

function isGradeResult(value: unknown): value is KotlinGradeResult {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  return (
    typeof result.passed === "boolean" &&
    typeof result.output === "string" &&
    Array.isArray(result.errors) &&
    result.errors.every((error) => typeof error === "string") &&
    Array.isArray(result.tests)
  );
}

function getResponseError(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const error = (value as Record<string, unknown>).error;
  return typeof error === "string" ? error : null;
}

function failedRequestResult(message: string): KotlinGradeResult {
  return { passed: false, output: "", errors: [message], tests: [] };
}
