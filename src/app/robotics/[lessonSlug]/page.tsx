import path from "node:path";
import { notFound } from "next/navigation";
import { LessonView } from "@/components/lesson/LessonView";
import { compileLessonSteps } from "@/lib/content/compile-lesson-steps";
import {
  getAllLessonMetas,
  getExercisesForLesson,
  getLessonMdx,
} from "@/lib/content/fs-loader";

const CONTENT_DIR = path.resolve("content");

export async function generateStaticParams() {
  const lessons = await getAllLessonMetas("robotics", CONTENT_DIR);
  return lessons.map(({ slug }) => ({ lessonSlug: slug }));
}

export default async function RoboticsLessonPage({
  params,
}: {
  params: Promise<{ lessonSlug: string }>;
}) {
  const { lessonSlug } = await params;
  const lessons = await getAllLessonMetas("robotics", CONTENT_DIR);
  const index = lessons.findIndex(({ slug }) => slug === lessonSlug);
  const lesson = lessons[index];
  if (!lesson) notFound();

  const [exercises, source] = await Promise.all([
    getExercisesForLesson("robotics", lessonSlug, CONTENT_DIR),
    getLessonMdx("robotics", lessonSlug, CONTENT_DIR),
  ]);
  const steps = await compileLessonSteps(source, exercises);

  return (
    <LessonView
      lesson={lesson}
      exerciseIds={exercises.map(({ id }) => id)}
      previousLesson={lessons[index - 1]}
      nextLesson={lessons[index + 1]}
      steps={steps}
    />
  );
}
