/**
 * Content validator: schema check (via loadContent) + cross-reference checks.
 * Usage: tsx src/validate.ts <contentDir>
 * Exit code 0 = valid. Prints a gap summary (todo/draft counts) either way.
 */
import { resolve } from "node:path";
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadContent, ContentError, type LoadedContent } from "./loader.ts";
import { LOCALES, DEFAULT_LOCALE, loadTranslations, localizeContent } from "./i18n.ts";

/** Authored .mdx files without a variant for `locale` (relative to contentDir). */
export function missingMdxTranslations(contentDir: string, locale: string): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) {
        if (name !== "i18n") walk(p);
      } else if (name.endsWith(".mdx") && !/\.[a-z]{2}\.mdx$/.test(name)) {
        if (!existsSync(p.replace(/\.mdx$/, `.${locale}.mdx`))) out.push(p.slice(contentDir.length + 1).replaceAll("\\", "/"));
      }
    }
  };
  walk(contentDir);
  return out.sort();
}

export function crossCheck(c: LoadedContent): string[] {
  const issues: string[] = [];
  const ids = new Map<string, string>(); // id -> kind
  const add = (id: string, kind: string) => {
    if (ids.has(id)) issues.push(`duplicate id ${id} (${ids.get(id)} and ${kind})`);
    else ids.set(id, kind);
  };
  const topicsWithWidget = new Set<string>();

  for (const s of c.subjects) {
    const p = `${s.subject.code}.`;
    for (const { module: m, topics } of s.modules) {
      add(m.id, "module");
      if (!m.id.startsWith(p)) issues.push(`${m.id}: must start with subject code "${p}"`);
      if (m.project) add(m.project.id, "project");
      if (m.test) {
        add(m.test.id, "test");
        m.test.graded_tasks.forEach((g) => add(g.id, "graded-task"));
      }
      if (m.diagnostic) {
        add(m.diagnostic.id, "diagnostic");
        m.diagnostic.questions.forEach((q) => add(q.id, "question"));
      }
      topics.forEach((t, i) => {
        add(t.id, "topic");
        if (t.module_id !== m.id) issues.push(`${t.id}: module_id ${t.module_id} != ${m.id}`);
        if (!t.id.startsWith(`${m.id}.`)) issues.push(`${t.id}: must start with "${m.id}."`);
        if (t.order !== i + 1) issues.push(`${t.id}: order ${t.order} but listed at position ${i + 1}`);
        if (t.widget) topicsWithWidget.add(t.id);
        t.quick_check.questions.forEach((q) => {
          add(q.id, "question");
          if (!q.id.startsWith(`${t.id}.`)) issues.push(`${q.id}: must start with "${t.id}."`);
        });
        const want = ["L1", "L2", "L3", "L4"];
        t.tasks.forEach((k, j) => {
          add(k.id, "task");
          if (k.level_code !== want[j]) issues.push(`${t.id}: task ${j + 1} must be ${want[j]}`);
          if (k.id !== `${t.id}.${k.level_code}`) issues.push(`${k.id}: must be ${t.id}.${k.level_code}`);
          if ((k.level_code === "L4") !== k.optional) issues.push(`${k.id}: optional must be true only for L4`);
        });
        const acIds = t.acceptance_criteria.map((a) => a.id);
        if (new Set(acIds).size !== acIds.length) issues.push(`${t.id}: duplicate acceptance criterion ids`);
      });
    }
    add(s.finalExam.id, "exam");
    [...s.finalExam.graded_tasks, ...s.finalExam.open_questions].forEach((g) => add(g.id, "graded-task"));
  }

  const kindOk: Record<string, (id: string) => boolean> = {
    task: (id) => ids.get(id) === "task",
    quiz: (id) => ids.get(id) === "question" || ids.get(id) === "topic",
    widget: (id) => topicsWithWidget.has(id),
    project: (id) => ids.get(id) === "project",
    test: (id) => ids.get(id) === "test" || ids.get(id) === "graded-task",
    exam: (id) => ids.get(id) === "exam" || ids.get(id) === "graded-task",
  };

  for (const s of c.subjects) {
    for (const { module: m, topics } of s.modules) {
      for (const t of topics)
        for (const ac of t.acceptance_criteria)
          for (const ref of ac.verified_by) {
            const [kind, id] = [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)];
            if (!kindOk[kind]?.(id)) issues.push(`${t.id} ${ac.id}: verified_by "${ref}" does not resolve`);
          }
      if (m.test && m.test.quick_questions.from_pools !== "all")
        for (const pid of m.test.quick_questions.from_pools)
          if (ids.get(pid) !== "topic") issues.push(`${m.test.id}: pool ${pid} is not a topic id`);
    }
    const fe = s.finalExam.quick_questions;
    if (fe.from_pools !== "all")
      for (const pid of fe.from_pools) if (ids.get(pid) !== "topic") issues.push(`${s.finalExam.id}: pool ${pid} is not a topic id`);
    for (const k of Object.keys(fe.weighting ?? {}))
      if (ids.get(k) !== "module") issues.push(`${s.finalExam.id}: weighting key ${k} is not a module id`);
  }

  for (const s of c.subjects)
    for (const { module: m } of s.modules)
      for (const area of m.diagnostic?.refreshers ?? []) {
        for (const q of area.question_ids) if (ids.get(q) !== "question") issues.push(`${m.id} refresher ${area.id}: question ${q} unknown`);
        for (const t of area.topics) if (ids.get(t) !== "topic") issues.push(`${m.id} refresher ${area.id}: topic ${t} unknown`);
      }

  const termIds = new Set<string>();
  for (const term of c.glossary.terms) {
    if (termIds.has(term.id)) issues.push(`glossary: duplicate term ${term.id}`);
    termIds.add(term.id);
    for (const t of term.topics) if (ids.get(t) !== "topic") issues.push(`glossary ${term.id}: topic ${t} unknown`);
  }

  for (const lab of c.labs.labs)
    for (const u of lab.used_in)
      if (ids.get(u) !== "topic" && ids.get(u) !== "module") issues.push(`labs.json ${lab.id}: used_in ${u} unknown`);

  for (const b of c.gamification.belts)
    if (b.requirement.kind === "modules_done")
      for (const mid of b.requirement.modules) if (ids.get(mid) !== "module") issues.push(`belt ${b.id}: module ${mid} unknown`);

  const subjectIds = new Set(c.curriculum.subjects.map((s) => s.id));
  for (const id of c.curriculum.recommended_order)
    if (!subjectIds.has(id)) issues.push(`curriculum.recommended_order: ${id} unknown`);
  for (const s of c.subjects) {
    const cs = c.curriculum.subjects.find((x) => x.id === s.subject.id);
    if (!cs) issues.push(`subject folder ${s.subject.id} not in curriculum.json`);
    else if (cs.status !== "active") issues.push(`subject ${s.subject.id} has content but status ${cs.status}`);
  }
  return issues;
}

function summary(c: LoadedContent): string {
  const n = { ready: 0, draft: 0, todo: 0 } as Record<string, number>;
  let topics = 0, questions = 0, tasks = 0;
  for (const s of c.subjects)
    for (const { module: m, topics: ts } of s.modules) {
      for (const t of ts) {
        topics++;
        for (const q of t.quick_check.questions) (questions++, n[q.status]++);
        for (const k of t.tasks) (tasks++, n[k.status]++);
      }
      m.diagnostic?.questions.forEach((q) => (questions++, n[q.status]++));
    }
  return `subjects=${c.subjects.length} topics=${topics} questions=${questions} tasks=${tasks} | ready=${n.ready} draft=${n.draft} todo=${n.todo}`;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].replaceAll("\\", "/").split("/").pop()!);
if (isMain) {
  const dir = resolve(process.argv[2] ?? "content");
  try {
    const c = loadContent(dir);
    const issues = crossCheck(c);
    console.log(summary(c));
    for (const loc of LOCALES) {
      if (loc === DEFAULT_LOCALE) continue;
      const tIssues: string[] = [];
      const tr = loadTranslations(dir, loc, tIssues);
      const r = localizeContent(c, tr);
      issues.push(...tIssues.map((i) => `[${loc}] ${i}`), ...r.issues.map((i) => `[${loc}] ${i}`));
      const mdx = missingMdxTranslations(dir, loc);
      const pct = r.coverage.total ? ((100 * r.coverage.translated) / r.coverage.total).toFixed(1) : "0";
      console.log(`[${loc}] strings ${r.coverage.translated}/${r.coverage.total} (${pct}%), untranslated objects ${r.untranslated.length}, .mdx missing ${mdx.length}`);
      if (process.argv.includes("--missing")) {
        for (const k of r.untranslated) console.log(`  [${loc}] untranslated ${k}`);
        for (const f of mdx) console.log(`  [${loc}] missing ${f}`);
      }
    }
    if (issues.length) {
      console.error(`${issues.length} cross-reference problem(s):\n- ${issues.join("\n- ")}`);
      process.exit(1);
    }
    console.log("content OK");
  } catch (e) {
    if (e instanceof ContentError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
}
