import path from "node:path";
import type { Metadata } from "next";
import { LessonCard } from "@/components/lesson/LessonCard";
import { getAllLessonMetas } from "@/lib/content/fs-loader";

export const metadata: Metadata = { title: "Robotics Engineering | FRC Kotlin" };

export default async function RoboticsIndex() {
  const lessons = await getAllLessonMetas("robotics", path.resolve("content"));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Robotics Engineering</h1>
        <p className="mt-2 text-muted">
          Start with Robot Hardware to see what makes a robot move and how it
          senses the field. Then work through the lessons in order, from
          controlling one motor to driving a planned route. The lessons start
          with examples you can work out with everyday math.
        </p>
      </header>
      <div className="grid gap-3">
        {lessons.map((lesson) => <LessonCard key={lesson.slug} lesson={lesson} />)}
      </div>
    </div>
  );
}
