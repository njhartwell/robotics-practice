import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import type { Exercise } from "@/lib/progress/types";
import { splitLessonIntoSteps } from "./lesson-steps";
import { buildMdxComponents } from "./mdx-components";

export async function compileLessonSteps(source: string, exercises: Exercise[] = []) {
  if (!source) return [];

  const components = buildMdxComponents(exercises);
  return Promise.all(
    splitLessonIntoSteps(source, exercises).map(async ({ source, ...step }) => {
      const { content } = await compileMDX({
        source,
        components,
        options: { mdxOptions: { remarkPlugins: [remarkGfm] } },
      });
      return { ...step, content };
    })
  );
}
