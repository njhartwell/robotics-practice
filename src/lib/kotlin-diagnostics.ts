import type { KotlinDiagnostic } from "./kotlin-grader-types";

export function primaryLocalDiagnostic(raw: string, code: string): KotlinDiagnostic | undefined {
  const count = code.split(/\r\n?|\n/).length;
  for (const row of raw.split(/\r?\n/)) {
    // Kotlin CLI can print file:///.../File.kt:line:column or a plain path.
    const match = /^(?:e:\s*)?(?:[^\r\n]*[\\/])?File\.kt:(\d+):\d+:\s*(?:error:\s*)?(.+)$/i.exec(row.trim());
    if (!match) continue;
    const line = Number(match[1]);
    if (line > 0 && line <= count) return { line, message: match[2] };
  }
}
