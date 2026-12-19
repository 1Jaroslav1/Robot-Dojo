/**
 * PlanDoc + overlay -> content files (plain objects in schema key order) + gap list.
 * Deterministic: output depends only on the inputs.
 */
import type { PlanDoc, PlanModule, PlanTopic, PlanTest } from "./parse.ts";
import { commaList, plain, sentences, splitTop } from "./parse.ts";

// ---------- overlay ----------

type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export interface OverlayEntry {
  [k: string]: any;
}
export interface Overlay {
  subject: { id: string; code: string; [k: string]: any };
  entries: Record<string, OverlayEntry>;
}

// ---------- gaps (feed the conversion report) ----------

export interface Gap {
  group: string; // module id, "rd.final", "site", ...
  category: string;
  text: string;
}

export interface BuildResult {
  files: { path: string; data: unknown }[]; // path relative to content dir
  subjectId: string;
  gaps: Gap[];
  stats: Record<string, number>;
  unusedOverlayKeys: string[];
}

export const kebab = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const LEVEL: Record<string, string> = { L1: "easy", L2: "medium", L3: "hard", L4: "expert" };

/** Strip a trailing "Answer: X" from a statement. */
function splitAnswer(text: string): { body: string; answer: string | null } {
  const m = /^(.*?)\s*Answer:\s*(.+?)\.?$/.exec(text);
  return m ? { body: m[1].trim(), answer: m[2].trim() } : { body: text, answer: null };
}

/** Disk access the builder needs; injected so build() stays pure and testable. */
export interface BuildEnv {
  /** does <content dir>/<rel> exist? (authored assets) */
  exists(rel: string): boolean;
  /** read a file referenced by the overlay (path relative to the overlay folder) */
  readOverlayFile(rel: string): string;
  /** file names in <content dir>/<rel> (empty if missing) */
  list(rel: string): string[];
}

/** Detect authored files for a code task. `dir` is relative to the JSON's folder, prefix e.g. "L1" or "a". */
function detectFiles(env: BuildEnv, jsonDir: string, dir: string, prefix: string) {
  const f = (name: string) => {
    const rel = `${dir}/${name}`;
    return env.exists(`${jsonDir}/${rel}`) ? rel : null;
  };
  return {
    statement_mdx: f(`${prefix}.mdx`),
    starter: f(`${prefix}_starter.py`),
    tests_visible: f(`${prefix}_tests_visible.py`),
    tests_hidden: f(`${prefix}_tests_hidden.py`),
    solution: f(`${prefix}_solution.py`),
  };
}

export function build(doc: PlanDoc, overlay: Overlay, existingSubjectIds: string[], env: BuildEnv): BuildResult {
  const gaps: Gap[] = [];
  const gap = (group: string, category: string, text: string) => gaps.push({ group, category, text });
  const used = new Set<string>();
  const ov = (id: string): OverlayEntry | undefined => {
    const e = overlay.entries[id];
    if (e) used.add(id);
    return e;
  };
  const files: BuildResult["files"] = [];
  const stats: Record<string, number> = {};
  const bump = (k: string, n = 1) => (stats[k] = (stats[k] ?? 0) + n);

  const S = doc.subject;
  if (!S) throw new Error("plan has no subject part (a '# Part X:' heading with '## Module N:' children)");
  const subjectId = overlay.subject.id;
  const code = overlay.subject.code;
  const moduleId = (n: number) => `${code}.m${n}`;
  const topicId = (maj: number, min: number) => `${code}.m${maj}.t${maj}-${min}`;
  const topicIdByCode = (c: string) => {
    const m = /^T(\d+)\.(\d+)$/.exec(c);
    return m ? topicId(Number(m[1]), Number(m[2])) : null;
  };

  // ---------- modules ----------
  const moduleSlugs: string[] = [];
  const moduleTopicIds = new Map<string, string[]>();
  const poolSizes = new Map<string, number>(); // topic id -> question count
  const projectIds: string[] = [];
  const pendingModuleNotes = new Map<string, string[]>();
  const pendingDiagQuestionIds: string[] = []; // notes found while building project/diagnostic

  for (const pm of S.modules) {
    const mid = moduleId(pm.number);
    const mo = ov(mid) ?? {};
    const mslug: string = mo.slug ?? `m${pm.number}-${kebab(pm.title)}`;
    if (!mo.slug) gap(mid, "Module", `module slug derived from title: ${mslug}`);
    moduleSlugs.push(mslug);
    const mnotes: string[] = [];
    if (pm.headingParen) mnotes.push(`plan heading: "${pm.title} (${pm.headingParen})"`);
    // a module with a numbered question list in its own body is the diagnostic (it may also carry refresher topics)
    const isDiag = pm.diagnosticItems.length > 0;

    const topicSlugs: string[] = [];
    const tids: string[] = [];
    const minutesEach =
      pm.hours && pm.topics.length ? Math.max(5, Math.round((pm.hours * 60) / pm.topics.length / 5) * 5) : null;

    pm.topics.forEach((pt, i) => {
      const t = buildTopic(pt, pm, mid, mslug, mo, i + 1, minutesEach);
      topicSlugs.push(t.file_slug);
      tids.push(t.id);
      poolSizes.set(t.id, t.quick_check.questions.filter((q: any) => q.type !== "placeholder").length);
      files.push({ path: `${subjectId}/${mslug}/${t.file_slug}.json`, data: t });
    });
    moduleTopicIds.set(mid, tids);

    const project = pm.project ? buildProject(pm, mid, mslug) : null;
    if (project) projectIds.push(project.id);
    const test = pm.test ? buildTest(pm.test, mid, mslug, tids) : null;
    const diagnostic = isDiag ? buildDiagnostic(pm, mid) : null;
    if (!isDiag && (!project || !test)) gap(mid, "Module", "standard module without project or test in the plan");
    if (isDiag && pm.topics.length && !test) gap(mid, "Module", "diagnostic module with refresher topics needs a module test (schema)");

    const hours = pm.hours ?? (pm.minutes ? Math.round((pm.minutes / 60) * 100) / 100 : null);
    files.push({
      path: `${subjectId}/${mslug}/module.json`,
      data: {
        id: mid,
        slug: mslug,
        number: pm.number,
        kind: isDiag ? "diagnostic" : "standard",
        title: mo.title ?? pm.title,
        estimated_hours: hours,
        topics: topicSlugs,
        project,
        test,
        diagnostic,
        notes: [...mnotes, ...(mo.notes ?? [])],
      },
    });
  }

  // ---------- topic ----------
  function buildTopic(pt: PlanTopic, pm: PlanModule, mid: string, mslug: string, mo: OverlayEntry, order: number, minutesEach: number | null) {
    const tid = topicId(pt.major, pt.minor);
    const o = ov(tid) ?? {};
    const notes: string[] = [];
    const slug: string = o.slug ?? kebab(pt.title);
    const fileSlug: string = o.file_slug ?? `t${pt.major}-${pt.minor}-${slug}`;

    // minutes
    let minutes: number;
    let minutesSource: "plan" | "derived-from-module-hours";
    if (typeof o.minutes === "number") {
      minutes = o.minutes;
      minutesSource = "plan";
    } else {
      minutes = minutesEach ?? 60;
      minutesSource = "derived-from-module-hours";
      const why = minutesEach
        ? `≈${pm.hours} h / ${pm.topics.length} topics, rounded to 5 min`
        : "module has no hours; default 60 min";
      notes.push(`minutes derived: ${why}`);
      gap(mid, "Minutes and level", `${pt.code}: minutes ${minutes} derived (${why})`);
    }
    const level = o.level !== undefined ? o.level : (mo.level ?? null);
    if (level === null) gap(mid, "Minutes and level", `${pt.code}: level null (plan does not say)`);
    else if (o.level === undefined) bump("levels_from_module_default");
    const moduleDir = `${subjectId}/${mslug}`;
    if (!env.exists(`${moduleDir}/${fileSlug}/lesson.mdx`)) {
      gap(mid, "Lessons", `${pt.code}: missing ${mslug}/${fileSlug}/lesson.mdx`);
      bump("lessons_missing");
    } else bump("lessons_present");
    const furtherReading = o.further_reading ?? [...(overlay.subject.default_further_reading ?? []), ...(mo.further_reading_extra ?? [])];

    // widget
    let widget: any = null;
    const lab = labForTopic(pt.code, mid);
    if ("widget" in o && o.widget === null) {
      widget = null;
    } else if (o.widget) {
      if (o.widget.inferred) {
        if (pt.widget) throw new Error(`${tid}: overlay marks widget inferred but the plan has a **Widget:** line`);
        const labRow = doc.site?.labs.find((l) => kebab(l.name) === o.widget.id);
        widget = {
          id: o.widget.id,
          params: o.widget.params ?? {},
          description: o.widget.description ?? `Inferred from C.4 ${labRow ? `${labRow.name}: ${labRow.what}` : o.widget.id}`,
        };
        notes.push(`widget inferred from C.4 (${o.widget.id}, used in ${labRow?.usedIn ?? "?"})`);
        gap(mid, "Widgets", `${pt.code}: widget inferred from C.4 → ${o.widget.id} ${JSON.stringify(o.widget.params ?? {})}`);
      } else {
        if (!pt.widget) throw new Error(`${tid}: overlay gives a widget but the plan has none; set "inferred": true`);
        widget = { id: o.widget.id, params: o.widget.params ?? {}, description: pt.widget };
      }
    } else if (pt.widget) {
      // plan has a widget, overlay has no mapping: fall back to the C.4 lab
      if (lab) {
        widget = { id: lab, params: {}, description: pt.widget };
        notes.push("widget id taken from C.4 'Used in'; params missing");
        gap(mid, "Widgets", `${pt.code}: widget id from C.4 (${lab}), no params in overlay`);
      } else {
        notes.push(`plan widget has no lab mapping: ${pt.widget}`);
        gap(mid, "Widgets", `${pt.code}: plan widget not mapped to a lab (add overlay widget)`);
      }
    }
    if (widget && o.widget?.inferred) bump("widgets_inferred");
    if (!widget) bump("topics_without_widget");
    if (!widget)
      gap(mid, "Widgets", `${pt.code}: no widget${lab ? ` (C.4 lists ${lab} for it; overlay decided null or no mapping)` : ""}`);

    // quick check
    const { plannedCount, questions } = buildQuickCheck(pt, tid, mid, notes);

    // tasks
    const tasks = ["L1", "L2", "L3", "L4"].map((lc) => {
      const pt2 = pt.tasks.find((x) => x.level === lc);
      const kid = `${tid}.${lc}`;
      const ko = ov(kid) ?? {};
      if (!pt2) gap(mid, "Tasks", `${pt.code} ${lc}: missing in plan`);
      const { body, answer } = splitAnswer(pt2?.text ?? "");
      const refAnswer: string | undefined = ko.reference_answer ?? answer ?? undefined;
      if (answer && !ko.reference_answer) notes.push(`${lc}: answer moved from statement to reference_answer`);
      if (!ko.title) gap(mid, "Tasks", `${kid}: no short title in overlay (used statement)`);
      for (const n of ko.notes ?? []) notes.push(`${lc}: ${n}`);
      bump("tasks");
      const tf = detectFiles(env, moduleDir, `${fileSlug}/tasks`, lc);
      const complete = !!(tf.starter && tf.tests_hidden && tf.solution);
      if (complete) bump("tasks_with_files");
      else if (tf.starter || tf.tests_hidden || tf.solution || tf.statement_mdx)
        gap(mid, "Tasks", `${kid}: partly authored (missing ${(["starter", "tests_hidden", "solution"] as const).filter((k) => !tf[k]).join(", ")})`);
      return {
        id: kid,
        level_code: lc,
        level: LEVEL[lc],
        title: ko.title ?? body.split(/[.:]/)[0].slice(0, 60),
        statement: body,
        reference_answer: refAnswer,
        reference_value: ko.reference_value,
        hints: ko.hints ?? [],
        files: tf,
        optional: lc === "L4",
        status: ko.status ?? (complete ? "ready" : "todo"),
      };
    });
    const withAnswers = tasks.filter((k) => k.reference_answer).map((k) => `${k.level_code} (${k.reference_answer})`);
    const noFiles = tasks.filter((k) => !(k.files.starter && k.files.tests_hidden && k.files.solution)).map((k) => k.level_code);
    if (noFiles.length)
      gap(
        mid,
        "Tasks",
        `${pt.code}: ${noFiles.join(", ")} without code files (starter/tests_hidden/solution)${withAnswers.length ? `; stated answers: ${withAnswers.join(", ")}` : ""}`,
      );

    // acceptance criteria
    const acMap: Record<string, string[]> = o.verified_by ?? {};
    const acceptance = pt.acceptance.map((text, i) => {
      const acId = `ac${i + 1}`;
      let refs: string[];
      if (acMap[acId]?.length) {
        refs = acMap[acId].map((r) => expandRef(r, tid, mid));
        gap(mid, "verified_by (inferred mappings)", `${pt.code} ${acId} → ${refs.join(", ")}`);
        bump("verified_by_overlay");
      } else {
        refs = [`task:${tid}.L2`];
        bump("verified_by_default");
        gap(mid, "verified_by (inferred mappings)", `${pt.code} ${acId} → ${refs[0]} (DEFAULT, no overlay mapping)`);
      }
      return { id: acId, text, verified_by: refs };
    });
    for (const k of Object.keys(acMap))
      if (!/^ac\d+$/.test(k) || Number(k.slice(2)) > pt.acceptance.length)
        throw new Error(`${tid}: overlay verified_by key ${k} has no acceptance criterion`);
    if (!acceptance.length) gap(mid, "Topic", `${pt.code}: no acceptance criteria in plan (schema needs ≥1)`);
    if (!pt.objectives.length) gap(mid, "Topic", `${pt.code}: no objectives in plan (schema needs ≥1)`);

    bump("topics");
    return {
      id: tid,
      code: pt.code,
      slug,
      file_slug: fileSlug,
      module_id: mid,
      order,
      title: o.title ?? pt.title,
      minutes,
      minutes_source: minutesSource,
      level,
      objectives: pt.objectives,
      acceptance_criteria: acceptance,
      widget,
      quick_check: { planned_count: plannedCount, questions },
      tasks,
      further_reading: furtherReading,
      notes: [...notes, ...(o.notes ?? [])],
    };
  }

  function expandRef(r: string, tid: string, mid: string): string {
    const [kind, rest] = r.includes(":") ? [r.slice(0, r.indexOf(":")), r.slice(r.indexOf(":") + 1)] : [r, ""];
    if (rest.startsWith(`${code}.`)) return r;
    switch (kind) {
      case "task":
        return `task:${tid}.${rest}`;
      case "quiz":
        return rest ? `quiz:${tid}.${rest}` : `quiz:${tid}`;
      case "widget":
        return `widget:${tid}`;
      case "project":
        return `project:${mid}.project`;
      case "test":
        return rest ? `test:${mid}.test.${rest}` : `test:${mid}.test`;
      default:
        throw new Error(`${tid}: cannot expand verifier ref "${r}"`);
    }
  }

  // ---------- questions ----------
  function questionFromOverlay(id: string, o: OverlayEntry, fallbackPrompt: string, source: string | undefined, defStatus: string) {
    const base = {
      id,
      prompt: o.prompt ?? fallbackPrompt,
      explanation: o.explanation,
      status: o.status ?? defStatus,
      source_text: source,
      difficulty: o.difficulty ?? null,
    };
    switch (o.type) {
      case "numeric":
        return { ...base, type: "numeric", answer: o.answer ?? null, tolerance: o.tolerance ?? 1e-3, unit: o.unit, answer_labels: o.answer_labels, alternatives: o.alternatives };
      case "code": {
        const starter = o.starter ?? (o.starter_file ? env.readOverlayFile(o.starter_file) : undefined);
        const tests = o.tests ?? (o.tests_file ? env.readOverlayFile(o.tests_file) : undefined);
        if (starter === undefined || tests === undefined) throw new Error(`${id}: code question needs starter/starter_file and tests/tests_file`);
        return { ...base, type: "code", starter, tests };
      }
      case "mcq":
        return { ...base, type: "mcq", options: o.options, answer: o.answer ?? null };
      case "truefalse":
        return { ...base, type: "truefalse", answer: o.answer ?? null };
      case "slider-target":
        return { ...base, type: "slider-target", widget: o.widget, widget_params: o.widget_params ?? {}, target: o.target ?? null };
      default:
        throw new Error(`${id}: overlay question type "${o.type}" unknown`);
    }
  }

  function placeholder(id: string, prompt: string, source: string | undefined, intended: string | undefined, o: OverlayEntry) {
    return {
      id,
      prompt: o.prompt ?? prompt,
      explanation: o.explanation,
      status: "todo",
      source_text: source,
      difficulty: o.difficulty ?? null,
      type: "placeholder",
      intended_type: o.intended_type ?? intended,
    };
  }

  /** Turn one plan question (with optional stated answer) into a question; overlay wins. */
  function planQuestion(id: string, item: string, group: string, label: string, notes: string[]) {
    const o = ov(id) ?? {};
    let prompt = item;
    let answer: string | null = null;
    const a = /^(.*?)\s*Answer:\s*(.+?)\.?$/.exec(item);
    const colon = /^(.*\S)\s*:\s*([+\-−]?\d+(?:\.\d+)?)\.?$/.exec(item);
    if (a) [prompt, answer] = [a[1].trim(), a[2].trim()];
    else if (colon) [prompt, answer] = [colon[1].trim(), colon[2].replace("−", "-").trim()];
    for (const n of o.notes ?? []) notes.push(`${id.split(".").pop()}: ${n}`);
    schemaNotes(id, o);
    let q: any;
    if (o.type) {
      q = questionFromOverlay(id, o, prompt, item, answer ? "ready" : "draft");
    } else if (answer && /^true or false/i.test(prompt) && /^(true|false)$/i.test(answer)) {
      q = { id, prompt: prompt.replace(/^true or false:\s*/i, "True or false: "), status: "ready", source_text: item, difficulty: null, type: "truefalse", answer: /^true$/i.test(answer) };
    } else if (answer && /^[+\-]?\d+(\.\d+)?$/.test(answer)) {
      q = { id, prompt, status: "ready", source_text: item, difficulty: null, type: "numeric", answer: Number(answer), tolerance: 1e-3 };
    } else {
      q = placeholder(id, prompt, item, undefined, o); // prompt without the answer; full line stays in source_text
      if (answer) notes.push(`${id.split(".").pop()}: plan states answer "${answer}" but it is not machine-gradable without an overlay entry`);
    }
    reportQuestion(group, label, q);
    return q;
  }

  function schemaNotes(id: string, o: OverlayEntry) {
    for (const n of o.notes ?? []) if (/schema/i.test(n)) gap("schema", "Proposed schema changes", `${id}: ${n}`);
  }

  function reportQuestion(group: string, label: string, q: any) {
    bump(`questions_${q.status}`);
    if (q.type === "placeholder")
      gap(group, "Quick checks", `${label} ${q.id}: placeholder (todo${q.intended_type ? `, intended ${q.intended_type}` : ""}): ${q.prompt}`);
    else if (q.status === "draft") gap(group, "Quick checks", `${label} ${q.id}: ${q.type} authored by converter overlay (draft, review)`);
  }

  function buildQuickCheck(pt: PlanTopic, tid: string, mid: string, notes: string[]) {
    const qc = pt.quickCheck;
    const to = overlay.entries[tid] ?? {};
    if (Array.isArray(to.questions)) {
      // authored replacement list: wins over everything the plan says
      const questions = to.questions.map((q: OverlayEntry, i: number) => {
        const id = `${tid}.${q.id ?? `q${i + 1}`}`;
        if (overlay.entries[id]) throw new Error(`${id}: defined both in ${tid}.questions and as its own overlay entry`);
        const out = q.type && q.type !== "placeholder"
          ? questionFromOverlay(id, q, q.prompt ?? "", q.source_text ?? undefined, "ready")
          : placeholder(id, q.prompt ?? "TODO", q.source_text ?? undefined, q.intended_type, q);
        reportQuestion(mid, pt.code, out);
        return out;
      });
      const planned = to.planned_count !== undefined ? to.planned_count : questions.length;
      gap(mid, "Quick checks", `${pt.code}: ${questions.length} question(s) from an authored overlay list${qc ? "" : " (plan has no quick check)"}`);
      bump("topics_with_authored_quick_check");
      return { plannedCount: planned, questions };
    }
    if (!qc) {
      notes.push("no quick check in the plan");
      gap(mid, "Quick checks", `${pt.code}: NO quick check in plan (planned_count null, questions [])`);
      bump("topics_without_quick_check");
      return { plannedCount: null, questions: [] as any[] };
    }
    if (qc.kind === "list") {
      const questions = qc.items.map((item, i) => planQuestion(`${tid}.q${i + 1}`, item, mid, pt.code, notes));
      return { plannedCount: qc.items.length, questions };
    }
    // inline description: "3 numeric transform questions, plus 1 question on ..."
    const parts = splitTop(qc.text.replace(/\.\s*$/, ""), /^(,\s*plus\s+|,\s*|\s+plus\s+)/);
    const groups: { n: number; desc: string }[] = [];
    for (const p of parts) {
      const m = /^(\d+)\s+(.*)$/.exec(p);
      if (m) groups.push({ n: Number(m[1]), desc: m[2].trim() });
      else if (groups.length) groups[groups.length - 1].desc += `, ${p}`;
    }
    if (!groups.length) {
      notes.push(`quick check text not countable: ${qc.text}`);
      gap(mid, "Quick checks", `${pt.code}: quick check text not countable: "${qc.text}"`);
      return { plannedCount: null, questions: [] as any[] };
    }
    const questions: any[] = [];
    for (const g of groups) {
      const pm = /^(.*?)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)$/.exec(g.desc);
      const items = pm ? commaList(pm[2]) : [];
      const intended = /numeric/i.test(g.desc) ? "numeric" : /true or false/i.test(g.desc) ? "truefalse" : undefined;
      for (let i = 0; i < g.n; i++) {
        const id = `${tid}.q${questions.length + 1}`;
        let prompt: string;
        if (items.length === g.n && g.n > 1) prompt = `TODO: ${items[i]}`;
        else if (/^questions?$/i.test(g.desc)) prompt = `TODO: quick-check question ${i + 1} of ${g.n} (the plan names no subject)`;
        else if (pm && /^questions?$/i.test(pm[1])) prompt = `TODO: question ${i + 1} of ${g.n} on: ${pm[2]}`;
        else prompt = `TODO: ${g.desc}${g.n > 1 ? ` (${i + 1} of ${g.n})` : ""}`;
        const o = ov(id) ?? {};
        for (const n of o.notes ?? []) notes.push(`q${questions.length + 1}: ${n}`);
        const itemIntended = items.length === g.n && /numeric/i.test(items[i] ?? "") ? "numeric" : intended;
        const q = o.type
          ? questionFromOverlay(id, o, prompt.replace(/^TODO:\s*/, ""), qc.text, "draft")
          : placeholder(id, prompt, qc.text, itemIntended, o);
        reportQuestion(mid, pt.code, q);
        questions.push(q);
      }
    }
    return { plannedCount: questions.length, questions };
  }

  // ---------- project ----------
  function buildProject(pm: PlanModule, mid: string, mslug: string) {
    const p = pm.project!;
    const id = `${mid}.project`;
    const o = ov(id) ?? {};
    const crit = o.criteria ?? {};
    const extra: string[] = [];
    const pass_criteria = p.pass.map((text, i) => {
      const cid = `pc${i + 1}`;
      const metrics: any[] = crit[cid]?.metrics ?? [];
      if (!metrics.length) gap(mid, "Project", `${cid}: no machine metric ("${text}")`);
      return { id: cid, text: text.replace(/\.$/, ""), metrics };
    });
    for (const k of Object.keys(crit)) if (!pass_criteria.some((c) => c.id === k)) throw new Error(`${id}: overlay criterion ${k} unknown`);
    let widget: any = null;
    if (o.widget) {
      const labRow = doc.site?.labs.find((l) => kebab(l.name) === o.widget.id);
      widget = { id: o.widget.id, params: o.widget.params ?? {}, description: o.widget.description ?? `${o.widget.inferred ? "Inferred from C.4 " : ""}${labRow ? `${labRow.name}: ${labRow.what}` : o.widget.id}` };
      if (o.widget.inferred) gap(mid, "Project", `widget inferred: ${o.widget.id} ${JSON.stringify(o.widget.params ?? {})}`);
    } else gap(mid, "Project", "no widget");
    if (!p.statement) gap(mid, "Project", "plan has no project statement; title used");
    const pdir = `${subjectId}/${mslug}`;
    const pf = (n: string) => (env.exists(`${pdir}/project/${n}`) ? `project/${n}` : null);
    const starters = env.list(`${pdir}/project`).filter((n) => /^starter_.*\.py$/.test(n)).sort().map((n) => `project/${n}`);
    const pfiles = { statement_mdx: pf("statement.mdx"), starters, tests_hidden: pf("tests_hidden.py"), solution: pf("solution.py") };
    const pComplete = !!(pfiles.solution && pfiles.tests_hidden && starters.length);
    if (!pComplete)
      gap(mid, "Project", `files missing: ${[!pfiles.statement_mdx && "statement.mdx", !starters.length && "starter_*.py", !pfiles.tests_hidden && "tests_hidden.py", !pfiles.solution && "solution.py"].filter(Boolean).join(", ")} (under ${mslug}/project/)`);
    if (extra.length) pendingModuleNotes.set(mid, extra);
    return {
      id,
      title: o.title ?? `Project ${p.number}: ${p.title}`,
      statement: o.statement ?? p.statement ?? p.title,
      pass_criteria,
      widget,
      files: pfiles,
      status: o.status ?? (pComplete ? "ready" : "todo"),
    };
  }
  // ---------- module test ----------
  function gradingFor(text: string, o: OverlayEntry, gid: string, group: string): string {
    if (o.grading) {
      gap(group, "Graded tasks", `${gid}: grading "${o.grading}" set in overlay`);
      return o.grading;
    }
    if (/hidden|coding|implement|debug|write the .* function/i.test(text)) return "hidden-tests";
    if (/justify|self-graded|rubric/i.test(text)) return "self-rubric";
    gap(group, "Graded tasks", `${gid}: grading not derivable, set "manual"`);
    return "manual";
  }

  function buildTest(t: PlanTest, mid: string, mslug: string, tids: string[]) {
    const id = `${mid}.test`;
    const o = ov(id) ?? {};
    if (t.quickCount === null) gap(mid, "Module test", "plan gives no quick-question count");
    const pool = tids.reduce((n, x) => n + (poolSizes.get(x) ?? 0), 0);
    const planned = tids.reduce((n, x) => n + (poolSizes.has(x) ? 1 : 0), 0);
    if ((t.quickCount ?? 0) > pool)
      gap(mid, "Module test", `draws ${t.quickCount} quick questions but the module pools hold only ${pool} gradable question(s) across ${planned} topic(s)`);
    const graded = t.graded.map((g) => {
      const gid = `${id}.${g.label}`;
      const go = ov(gid) ?? {};
      const grading = gradingFor(g.text, go, gid, mid);
      return gradedTask(gid, g.label, go.statement ?? g.text, grading, go, `${subjectId}/${mslug}`, "test", g.label, mid);
    });
    return {
      id,
      duration_minutes: t.durationMinutes,
      pass_threshold: t.passThreshold,
      quick_questions: {
        count: t.quickCount ?? 10,
        from_pools: o.from_pools ?? tids,
        randomised: true,
      },
      graded_tasks: graded,
    };
  }

  /** A graded task (module test / final exam) with authored-file detection. */
  function gradedTask(gid: string, label: string, statement: string, grading: string, go: OverlayEntry, jsonDir: string, dir: string, prefix: string, group: string) {
    const files = detectFiles(env, jsonDir, dir, prefix);
    const needsStarter = grading === "hidden-tests";
    const complete = !!(files.solution && files.tests_hidden && (!needsStarter || files.starter));
    const status = go.status ?? (complete ? "ready" : "todo");
    if (status !== "ready") {
      const missing = [
        !files.statement_mdx && `${prefix}.mdx`,
        needsStarter && !files.starter && `${prefix}_starter.py`,
        !files.tests_hidden && `${prefix}_tests_hidden.py`,
        !files.solution && `${prefix}_solution.py`,
        grading === "self-rubric" && !go.rubric && "rubric",
      ].filter(Boolean);
      gap(group, "Graded tasks", `${gid} (${grading}, ${status}): missing ${missing.join(", ") || "nothing (status set in overlay)"} — ${statement}`);
    }
    return { id: gid, label, statement, grading, rubric: go.rubric, files, status };
  }

  // ---------- diagnostic ----------
  function buildDiagnostic(pm: PlanModule, mid: string) {
    const intro = pm.intro.join(" ");
    const pass = /below\s+(\d+)\s*%/.exec(intro);
    const count = /(\d+)\s+questions/.exec(intro);
    if (count && Number(count[1]) !== pm.diagnosticItems.length)
      gap(mid, "Diagnostic", `plan says ${count[1]} questions but lists ${pm.diagnosticItems.length}`);
    const id = `${mid}.diagnostic`;
    const notes: string[] = [];
    const questions = pm.diagnosticItems.map((item, i) => {
      const qid = `${id}.q${i + 1}`;
      const o = ov(qid) ?? {};
      for (const n of o.notes ?? []) notes.push(`q${i + 1}: ${n}`);
      schemaNotes(qid, o);
      const q = o.type ? questionFromOverlay(qid, o, plain(item), item, "draft") : placeholder(qid, plain(item), item, undefined, o);
      reportQuestion(mid, "Diagnostic", q);
      pendingDiagQuestionIds.push(qid);
      return q;
    });
    pendingModuleNotes.set(mid, notes);
    return {
      id,
      duration_minutes: pm.minutes ?? Number(/(\d+)[- ]minute/.exec(intro)?.[1] ?? 30),
      pass_threshold: pass ? Number(pass[1]) / 100 : 0.7,
      on_fail: sentences(intro).find((s) => /below/i.test(s)) ?? "Review the prerequisites.",
      questions,
      refreshers: refreshers(ov(id)?.refreshers ?? [], mid),
    };
  }

  /** Pass refresher areas through; check that question/topic ids look right (validator checks schema only). */
  function refreshers(areas: any[], mid: string) {
    const qids = new Set(pendingDiagQuestionIds);
    for (const a of areas) {
      for (const q of a.question_ids ?? []) if (!qids.has(q)) throw new Error(`refresher ${a.id}: unknown diagnostic question ${q}`);
      for (const t of a.topics ?? []) if (!t.startsWith(`${mid}.`)) gap(mid, "Diagnostic", `refresher ${a.id}: topic ${t} is outside ${mid}`);
    }
    if (!areas.length) gap(mid, "Diagnostic", "no refresher areas in overlay (rd.m0.diagnostic.refreshers)");
    return areas.map((a) => ({ id: a.id, title: a.title, question_ids: a.question_ids ?? [], topics: a.topics ?? [], links: a.links ?? [] }));
  }

  // ---------- labs helper ----------
  function labForTopic(tcode: string, mid: string): string | null {
    for (const l of doc.site?.labs ?? []) if (usedIn(l.usedIn).some((u) => u === topicIdByCode(tcode) || u === mid)) return kebab(l.name);
    return null;
  }
  function usedIn(cell: string): string[] {
    const out: string[] = [];
    for (const part of commaList(cell)) {
      const range = /^T(\d+)\.(\d+)\s*[–-]\s*T(\d+)\.(\d+)$/.exec(part);
      const one = /^T(\d+)\.(\d+)$/.exec(part);
      const mod = /^Module\s+(\d+)$/i.exec(part);
      if (range && range[1] === range[3]) for (let k = Number(range[2]); k <= Number(range[4]); k++) out.push(topicId(Number(range[1]), k));
      else if (one) out.push(topicId(Number(one[1]), Number(one[2])));
      else if (mod) out.push(moduleId(Number(mod[1])));
      else gap("site", "Labs", `C.4 'Used in' entry not understood: "${part}"`);
    }
    return out;
  }

  // patch module notes collected during project/diagnostic build
  for (const f of files) {
    const d: any = f.data;
    if (f.path.endsWith("/module.json") && pendingModuleNotes.get(d.id)?.length) d.notes = [...d.notes, ...pendingModuleNotes.get(d.id)!];
  }

  // ---------- final exam ----------
  const fe = S.finalExam;
  if (!fe) throw new Error("plan has no final exam section");
  const feId = `${code}.final`;
  const feo = ov(feId) ?? {};
  const finalGraded = fe.graded.map((text, i) => {
    const gid = `${feId}.t${i + 1}`;
    const go = ov(gid) ?? {};
    const grading = go.grading ?? (/coding|hidden/i.test(fe.gradedLine ?? "") ? "hidden-tests" : gradingFor(text, go, gid, feId));
    return gradedTask(gid, String(i + 1), go.statement ?? text, grading, go, subjectId, "final-exam", `t${i + 1}`, feId);
  });
  const openQs = fe.openQuestions.map((q, i) => {
    const gid = `${feId}.open${i + 1}`;
    const go = ov(gid) ?? {};
    const status = go.status ?? (go.rubric ? "draft" : "todo");
    gap(feId, "Open questions", `${gid}: rubric ${go.rubric ? `authored (${go.rubric.length} items, ${status})` : "missing (todo)"}`);
    return {
      id: gid,
      label: `open${i + 1}`,
      statement: go.statement ?? q.prompt,
      grading: go.grading ?? (/self-graded|rubric/i.test(q.text) ? "self-rubric" : "manual"),
      rubric: go.rubric,
      files: detectFiles(env, subjectId, "final-exam", `open${i + 1}`),
      status,
    };
  });
  if (feo.weighting) gap(feId, "Weighting", `weights ${JSON.stringify(feo.weighting)} chosen in overlay (plan only says "weighted toward Modules 2–4")`);
  files.push({
    path: `${subjectId}/final-exam.json`,
    data: {
      id: feId,
      duration_minutes: fe.durationMinutes,
      pass_threshold: fe.passThreshold,
      quick_questions: {
        count: fe.questionCount ?? 25,
        from_pools: feo.from_pools ?? "all",
        randomised: true,
        weighting: feo.weighting,
        weighting_note: feo.weighting_note ?? fe.questionLine ?? undefined,
      },
      graded_tasks: finalGraded,
      open_questions: openQs,
      optional_capstone: fe.capstone ?? undefined,
    },
  });
  const totalPool = [...poolSizes.values()].reduce((a, b) => a + b, 0);
  if ((fe.questionCount ?? 0) > totalPool)
    gap(feId, "Pools", `final exam draws ${fe.questionCount} questions; all topic pools hold ${totalPool} gradable question(s)`);

  // ---------- subject ----------
  const so = overlay.subject;
  const src = S.sourceCourseLine ?? "";
  const ethCode = /(\d{3}-\d{4}-\d{2}L)/.exec(src)?.[1] ?? "";
  const ethTitle = /\d{3}-\d{4}-\d{2}L\s+([^(.]+?)\s*(\(|\.)/.exec(src)?.[1] ?? "";
  const lecturers = /\(([^()]+)\)/.exec(src)?.[1].split(/,\s*/).map((x) => x.trim()) ?? [];
  const srcSentences = sentences(src);
  const summary = srcSentences.find((s) => /topics are/i.test(s)) ?? srcSentences[1] ?? "";
  const crossLine = /Cross-check against\s+(.+?)\.?$/.exec(srcSentences.find((s) => /Cross-check/i.test(s)) ?? "")?.[1] ?? "";
  let prefix = "";
  const crossCheck = crossLine
    ? crossLine.split(/,\s*|\s+and\s+(?=(?:MIT|ETH)?\s*\d)/).map((x) => {
        const p = /^(MIT|ETH)\s/.exec(x);
        if (p) prefix = p[1] + " ";
        return /^\d/.test(x) ? prefix + x : x;
      })
    : [];
  const notation: { symbol: string; meaning: string }[] = [];
  for (const sent of (S.notation ?? "").split(/(?<=\.)\s+/).filter(Boolean))
    for (const piece of splitTop(sent.replace(/\.$/, ""), /^,\s*(and\s+)?/)) {
      const m = /^(\S+)\s+(is|holds)\s+(.+)$/.exec(piece.replace(/^and\s+/, ""));
      if (m) notation.push({ symbol: m[1], meaning: m[3] });
      else gap("subject", "Subject", `notation piece not parsed: "${piece}"`);
    }
  const hours = /(\d+)\s*[–-]\s*(\d+)/.exec(S.estimatedTime ?? "");
  files.push({
    path: `${subjectId}/subject.json`,
    data: {
      id: subjectId,
      code,
      title: so.title ?? S.title,
      source_course: so.source_course ?? { eth_code: ethCode, title: ethTitle, lecturers, summary },
      cross_check: so.cross_check ?? crossCheck,
      prerequisites: so.prerequisites ?? commaList(S.prerequisites ?? ""),
      notation: so.notation ?? notation,
      estimated_hours: so.estimated_hours ?? (hours ? { min: Number(hours[1]), max: Number(hours[2]) } : { min: 0, max: 0 }),
      modules: moduleSlugs,
      final_exam: "final-exam",
      references: so.references ?? S.references.map((r, i) => ({ title: r, url: so.reference_urls?.[i] ?? undefined })),
    },
  });
  const refUrls = so.references ? so.references.filter((r: any) => r.url).length : S.references.filter((_, i) => so.reference_urls?.[i]).length;
  if (refUrls < S.references.length) gap("subject", "Subject", `${S.references.length - refUrls} reference(s) without URL`);

  // ---------- curriculum (Part A) ----------
  const C = doc.curriculum;
  if (C) {
    const col = (re: RegExp) => C.subjectHeader.findIndex((h) => re.test(h));
    const [cNum, cSubj, cPrio, cEth, cMit, cSucc] = [/^#$/, /^Subject/i, /^Priority/i, /^ETH/i, /^MIT/i, /^Success/i].map(col);
    const subjects = C.subjects.map((r) => {
      const raw = r[cSubj];
      const bold = /\*\*(.+?)\*\*/.exec(raw);
      const title = bold ? bold[1].trim() : plain(raw);
      const id = kebab(title.replace(/\s*\([^()]*\)/g, ""));
      const eth = r[cEth].trim();
      const em = /^(\d{3}-\d{4}-\d{2}L)\s*(.*)$/.exec(eth);
      return {
        number: Number(r[cNum]),
        id,
        title,
        priority: plain(r[cPrio]),
        eth: em ? { code: em[1], title: em[2] || undefined } : { code: eth },
        mit: commaList(r[cMit]),
        success_criteria: r[cSucc],
        status: "coming-soon" as "active" | "coming-soon",
      };
    });
    const active = new Set([...existingSubjectIds, subjectId]);
    for (const s of subjects) if (active.has(s.id)) s.status = "active";
    const orderLine = C.recommendedOrderLine ?? "";
    const orderNums = (/^([\d\s→,-]+)/.exec(orderLine)?.[1] ?? "").match(/\d+/g)?.map(Number) ?? [];
    const recommended = orderNums.map((n) => subjects.find((s) => s.number === n)?.id).filter(Boolean) as string[];
    const orderNotes = orderLine
      ? sentences(orderLine.replace(/^[\d\s→,-]+,?\s*/, "")).map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      : [];
    const rule = (re: RegExp) => C.passRuleBullets.find((b) => re.test(plain(b))) ?? "";
    const levels = (s: string) => (s.match(/L\d/g) ?? []) as string[];
    const pct = (s: string) => {
      const m = /(\d+(?:\.\d+)?)\s*%/.exec(s);
      return m ? Number(m[1]) / 100 : 0;
    };
    const done = rule(/^Topic done/i);
    const mastered = rule(/^Topic mastered/i);
    const black = [...C.passRuleBullets, ...C.passRuleFootnotes].find((b) => /black belt/i.test(b)) ?? "";
    files.push({
      path: "curriculum.json",
      data: {
        title: plain(doc.title),
        priorities: C.priorities,
        global_success_criterion: C.globalSuccess ?? "",
        subjects,
        recommended_order: recommended,
        order_notes: orderNotes,
        pass_rules: {
          topic_done: { quick_check_all_correct: true, retries_allowed: /retries allowed/i.test(done), tasks_required: levels(done) },
          topic_mastered: { tasks_required: [...new Set([...(/also/i.test(mastered) ? levels(done) : []), ...levels(mastered)])] },
          module_done: { project_passed: true, module_test_min_score: pct(rule(/^Module done/i)) },
          subject_done: { all_modules_done: true, final_exam_min_score: pct(rule(/^Subject done/i)) },
          black_belt_badge: { tasks_required: levels(black) },
        },
      },
    });
    const statusList = subjects.filter((s) => s.status === "active").map((s) => s.id);
    gap("site", "Curriculum", `active subjects: ${statusList.join(", ")}; ${subjects.length - statusList.length} coming-soon`);
    if (orderNotes.length) gap("site", "Curriculum", `recommended_order lists only the numbered subjects; notes kept: ${orderNotes.join(" / ")}`);
  } else gap("site", "Curriculum", "plan has no Part A; curriculum.json not written");

  // ---------- site (Part C) ----------
  const site = doc.site;
  if (site) {
    files.push({
      path: "site/labs.json",
      data: {
        labs: site.labs.map((l) => ({ id: kebab(l.name), title: l.name, description: l.what, used_in: usedIn(l.usedIn) })),
        shared_features: site.sharedFeatures,
      },
    });
    const beltLine = site.gamificationBullets.find((b) => /belts?/i.test(plain(b))) ?? "";
    const belts = [...plain(beltLine).replace(/^[^:]*:\s*/, "").matchAll(/(\w+)\s*\(([^()]*)\)/g)].map((m, i) => {
      const what = m[2];
      const mods = what.match(/\bM(\d+)\b/g);
      let requirement: any;
      if (/diagnostic/i.test(what)) requirement = { kind: "diagnostic_passed" };
      else if (/final exam/i.test(what)) requirement = { kind: "final_exam_and_all_l4" };
      else if (mods) requirement = { kind: "modules_done", modules: mods.map((x) => moduleId(Number(x.slice(1)))) };
      else throw new Error(`belt "${m[0]}" not understood`);
      return { id: m[1].toLowerCase(), order: i, subject: subjectId, requirement };
    });
    const review = site.gamificationBullets.find((b) => /spaced review/i.test(b)) ?? "";
    const days = (/after\s+([\d,\sand]+)\s*days/i.exec(review)?.[1].match(/\d+/g) ?? []).map(Number);
    const storage = site.gamificationBullets.find((b) => /stored/i.test(b)) ?? "";
    files.push({
      path: "site/gamification.json",
      data: { belts, spaced_review_days: days, progress_storage: plain(storage) },
    });
  } else gap("site", "Labs", "plan has no Part C; site/*.json not written");

  for (const f of files) if (/\/t\d+-\d+-[^/]+\.json$/.test(f.path)) bump("topic_files");
  const unusedOverlayKeys = Object.keys(overlay.entries).filter((k) => !used.has(k));
  return { files, subjectId, gaps, stats, unusedOverlayKeys };
}

export type { Json };
