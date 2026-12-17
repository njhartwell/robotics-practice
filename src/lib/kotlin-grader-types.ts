export interface KotlinTestCase {
  name: string;
  passed: boolean;
  message?: string;
  expected?: string;
  actual?: string;
}

/** The primary error in the student's source, never in hidden grader files. */
export interface KotlinDiagnostic {
  message: string;
  line: number; // Matches the editor's one-based line numbers.
}

export interface KotlinGradeResult {
  passed: boolean;
  output: string;
  errors: string[];
  tests: KotlinTestCase[];
  diagnostic?: KotlinDiagnostic;
}

export interface KotlinGradeRequest {
  action: "grade";
  lessonSlug: string;
  exerciseId: string;
  code: string;
}

export interface KotlinSolutionRequest {
  action: "solution";
  lessonSlug: string;
  exerciseId: string;
}

export type KotlinExerciseRequest = KotlinGradeRequest | KotlinSolutionRequest;
