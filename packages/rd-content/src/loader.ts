import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import type { ZodType } from "zod";
import {
  Curriculum,
  Labs,
  Gamification,
  Subject,
  Module,
  Topic,
  FinalExam,
  Glossary,
} from "./schema.ts";

export interface LoadedModule {
  module: Module;
  topics: Topic[];
}
export interface LoadedSubject {
  subject: Subject;
  modules: LoadedModule[];
  finalExam: FinalExam;
}
export interface LoadedContent {
  curriculum: Curriculum;
  labs: Labs;
  gamification: Gamification;
  /** content/site/glossary.json; empty when the file does not exist */
  glossary: Glossary;
  subjects: LoadedSubject[];
}

export class ContentError extends Error {
  constructor(public issues: string[]) {
    super(`${issues.length} content problem(s):\n- ${issues.join("\n- ")}`);
  }
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Parse one file; push readable issues instead of throwing. */
function parseFile<T>(schema: ZodType<T>, path: string, root: string, issues: string[]): T | undefined {
  const rel = relative(root, path).replaceAll("\\", "/");
  if (!existsSync(path)) {
    issues.push(`${rel}: file missing`);
    return undefined;
  }
  let data: unknown;
  try {
    data = readJson(path);
  } catch (e) {
    issues.push(`${rel}: invalid JSON (${(e as Error).message})`);
    return undefined;
  }
  const r = schema.safeParse(data);
  if (!r.success) {
    for (const i of r.error.issues) issues.push(`${rel}: ${i.path.join(".") || "(root)"}: ${i.message}`);
    return undefined;
  }
  return r.data;
}

/**
 * Load and schema-check everything under contentDir.
 * Subjects are the folders that contain subject.json.
 * Throws ContentError listing every problem found.
 */
export function loadContent(contentDir: string): LoadedContent {
  const issues: string[] = [];
  const root = contentDir;
  const curriculum = parseFile(Curriculum, join(root, "curriculum.json"), root, issues);
  const labs = parseFile(Labs, join(root, "site", "labs.json"), root, issues);
  const gamification = parseFile(Gamification, join(root, "site", "gamification.json"), root, issues);

  const glossaryPath = join(root, "site", "glossary.json");
  const glossary: Glossary = existsSync(glossaryPath)
    ? (parseFile(Glossary, glossaryPath, root, issues) ?? { terms: [] })
    : { terms: [] };

  const subjects: LoadedSubject[] = [];
  for (const dir of readdirSync(root)) {
    const sdir = join(root, dir);
    if (!statSync(sdir).isDirectory() || !existsSync(join(sdir, "subject.json"))) continue;
    const subject = parseFile(Subject, join(sdir, "subject.json"), root, issues);
    if (!subject) continue;
    if (subject.id !== dir) issues.push(`${dir}/subject.json: id "${subject.id}" must equal folder name`);
    const modules: LoadedModule[] = [];
    for (const mslug of subject.modules) {
      const mdir = join(sdir, mslug);
      const module = parseFile(Module, join(mdir, "module.json"), root, issues);
      if (!module) continue;
      if (module.slug !== mslug) issues.push(`${dir}/${mslug}/module.json: slug "${module.slug}" must equal folder name`);
      const topics: Topic[] = [];
      for (const tslug of module.topics) {
        const topic = parseFile(Topic, join(mdir, `${tslug}.json`), root, issues);
        if (topic) topics.push(topic);
      }
      modules.push({ module, topics });
    }
    const finalExam = parseFile(FinalExam, join(sdir, "final-exam.json"), root, issues);
    if (finalExam) subjects.push({ subject, modules, finalExam });
  }

  if (issues.length || !curriculum || !labs || !gamification) throw new ContentError(issues);
  return { curriculum, labs, gamification, glossary, subjects };
}
