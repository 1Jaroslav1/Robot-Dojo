/**
 * Build-time MDX/Markdown compilation (remark-math + rehype-katex + remark-gfm).
 * Returns React elements rendered by server components; nothing compiles in the browser.
 */
import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import remarkMath from "remark-math";
import remarkGfm from "remark-gfm";
import rehypeKatex from "rehype-katex";
import type { ReactNode } from "react";
import type { MDXComponents } from "mdx/types";

function Unknown({ children }: { children?: ReactNode }) {
  return <div className="rounded border border-dashed border-border p-2 text-sm">{children}</div>;
}

const components: MDXComponents = {
  a: (p) => <a {...p} target={p.href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer" />,
  // tolerate a few common component names authors might use
  Callout: Unknown,
  Note: Unknown,
};

/**
 * Compile MDX (lesson.mdx, task statements) or plain Markdown (JSON strings: format "md").
 * `extra` adds components the text may use, such as `Lab` for a lab figure; the caller supplies them,
 * because this layer cannot import widgets.
 */
export async function renderMdx(source: string, format: "mdx" | "md" = "mdx", extra: MDXComponents = {}): Promise<ReactNode> {
  try {
    const { default: Content } = await evaluate(source, {
      ...runtime,
      format,
      remarkPlugins: [remarkMath, remarkGfm],
      rehypePlugins: [[rehypeKatex, { throwOnError: false, strict: false }]],
    });
    return <Content components={{ ...components, ...extra }} />;
  } catch (e) {
    console.warn(`[mdx] failed to compile: ${(e as Error).message}`);
    return (
      <div role="alert" className="rounded border border-danger p-3 text-sm text-danger">
        This text failed to compile: {(e as Error).message}
      </div>
    );
  }
}

export interface LessonSections {
  why: string | null;
  concept: string | null;
  worked: string | null;
}

/**
 * Heading prefixes (lower case) of the three C.3 sections in every content language:
 * English "Why it matters / Concept / Worked example", Polish "Dlaczego to ważne / Koncepcja / Przykład obliczeniowy".
 * Add a language's headings here when its lesson.<locale>.mdx files arrive.
 */
export const SECTION_HEADINGS: Record<keyof LessonSections, string[]> = {
  why: ["why", "dlaczego"],
  concept: ["concept", "koncepcja", "teoria"],
  worked: ["worked", "przykład"],
};

/**
 * Split lesson.mdx (or lesson.<locale>.mdx) into the C.3 sections by its "## " headings
 * ("Why it matters", "Concept", "Worked example"). Unknown sections stay with the previous one;
 * text before the first heading goes to "why".
 */
export function splitLesson(src: string): LessonSections {
  const out: Record<keyof LessonSections, string[]> = { why: [], concept: [], worked: [] };
  let cur: keyof LessonSections = "why";
  let inFence = false;
  for (const line of src.replace(/^---\n[\s\S]*?\n---\n/, "").split("\n")) {
    if (/^(```|~~~)/.test(line.trim())) inFence = !inFence;
    const m = !inFence && /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      const h = m[1].toLowerCase();
      const key = (Object.keys(SECTION_HEADINGS) as (keyof LessonSections)[]).find((k) => SECTION_HEADINGS[k].some((p) => h.startsWith(p)));
      if (key) cur = key;
      else out[cur].push(line); // keep unknown headings in place
      continue;
    }
    out[cur].push(line);
  }
  const j = (a: string[]) => (a.join("\n").trim() ? a.join("\n").trim() : null);
  return { why: j(out.why), concept: j(out.concept), worked: j(out.worked) };
}
