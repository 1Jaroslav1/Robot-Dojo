/**
 * Plan markdown -> PlanDoc (a plain, content-agnostic tree of what the plan says).
 * Pure and deterministic: no ids, no overlay, no file IO. See README.md for the
 * markdown conventions this parser relies on.
 */

// ---------- generic markdown helpers ----------

export interface Section {
  level: number; // 1 = "#", 2 = "##", 3 = "###"
  heading: string;
  body: string[]; // lines until the next heading of any level
  children: Section[];
}

/** Build a heading tree. Lines inside ``` fences are never headings. */
export function sectionTree(md: string): Section {
  const root: Section = { level: 0, heading: "", body: [], children: [] };
  const stack: Section[] = [root];
  let inFence = false;
  for (const line of md.replace(/\r\n?/g, "\n").split("\n")) {
    if (line.startsWith("```")) inFence = !inFence;
    const m = !inFence && /^(#{1,6})\s+(.*)$/.exec(line);
    if (m) {
      const s: Section = { level: m[1].length, heading: m[2].trim(), body: [], children: [] };
      while (stack[stack.length - 1].level >= s.level) stack.pop();
      stack[stack.length - 1].children.push(s);
      stack.push(s);
    } else stack[stack.length - 1].body.push(line);
  }
  return root;
}

/** Strip markdown emphasis/code markers. */
export const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/`(.+?)`/g, "$1").trim();

/** Split on `sep` only outside (), [], {}. */
export function splitTop(s: string, sep: RegExp): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ("([{".includes(ch)) depth++;
    if (")]}".includes(ch)) depth = Math.max(0, depth - 1);
    if (depth === 0) {
      const rest = s.slice(i);
      const m = sep.exec(rest);
      if (m && m.index === 0 && m[0].length > 0) {
        out.push(cur);
        cur = "";
        i += m[0].length - 1;
        continue;
      }
    }
    cur += ch;
  }
  out.push(cur);
  return out.map((x) => x.trim()).filter(Boolean);
}

/** Split a comma list, dropping a leading "and " on the last item. */
export const commaList = (s: string) => splitTop(s.replace(/\.\s*$/, ""), /^,\s*/).map((x) => x.replace(/^and\s+/, "").trim());

/** Sentence split: ". " followed by an upper-case letter, digit or bracket. */
export const sentences = (s: string) =>
  s
    .split(/(?<=\.)\s+(?=[A-Z0-9(\[])/)
    .map((x) => x.trim())
    .filter(Boolean);

export interface Bullet {
  text: string;
  children: string[];
}

/** Parse "- item" bullets (2+ space indented "- " = child). Stops at first non-bullet, non-blank line after bullets started. */
export function bullets(lines: string[], start = 0): { items: Bullet[]; end: number } {
  const items: Bullet[] = [];
  let i = start;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) {
      if (items.length && !/^\s*-\s/.test(lines[i + 1] ?? "")) break;
      continue;
    }
    const top = /^-\s+(.*)$/.exec(l);
    const child = /^\s{2,}-\s+(.*)$/.exec(l);
    if (top) items.push({ text: top[1].trim(), children: [] });
    else if (child && items.length) items[items.length - 1].children.push(child[1].trim());
    else break;
  }
  return { items, end: i };
}

/** Parse "1. item" numbered lists. */
export function numbered(lines: string[], start = 0): { items: string[]; end: number } {
  const items: string[] = [];
  let i = start;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (!l.trim()) {
      if (items.length && !/^\d+\.\s/.test(lines[i + 1] ?? "")) break;
      continue;
    }
    const m = /^\d+\.\s+(.*)$/.exec(l);
    if (m) items.push(m[1].trim());
    else break;
  }
  return { items, end: i };
}

/** Parse a GFM table starting at the first "|" line. Returns rows of cells (header excluded). */
export function table(lines: string[]): { header: string[]; rows: string[][] } | null {
  const i = lines.findIndex((l) => l.trim().startsWith("|"));
  if (i < 0) return null;
  const cells = (l: string) =>
    l
      .trim()
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((c) => c.trim());
  const header = cells(lines[i]);
  const rows: string[][] = [];
  for (let j = i + 2; j < lines.length && lines[j].trim().startsWith("|"); j++) rows.push(cells(lines[j]));
  return { header, rows };
}

/** Paragraph text: non-empty lines joined, excluding bullets, lists, tables, bold-label lines. */
export function paragraphs(lines: string[]): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  const flush = () => {
    if (cur.length) out.push(cur.join(" "));
    cur = [];
  };
  for (const l of lines) {
    if (!l.trim() || /^\s*(-|\d+\.|\||```)/.test(l) || /^\*\*[^*]+\*\*/.test(l) || l.trim() === "---") flush();
    else cur.push(l.trim());
  }
  flush();
  return out;
}

/** Value of an inline "**Label:** value" line. */
export function labelled(lines: string[], label: string): string | null {
  const re = new RegExp(`^\\*\\*${label}:\\*\\*\\s*(.*)$`, "i");
  for (const l of lines) {
    const m = re.exec(l.trim());
    if (m) return m[1].trim();
  }
  return null;
}

/** Index of a block-label line "**Label**" (no colon), or -1. */
export function blockLabel(lines: string[], label: string): number {
  const re = new RegExp(`^\\*\\*${label}\\*\\*\\s*$`, "i");
  return lines.findIndex((l) => re.test(l.trim()));
}

// ---------- plan document model ----------

export interface PlanTopic {
  code: string; // T1.1
  major: number;
  minor: number;
  title: string;
  objectives: string[];
  objectivesText: string;
  acceptance: string[];
  widget: string | null;
  tasks: { level: string; text: string }[];
  quickCheck: { kind: "list"; items: string[] } | { kind: "inline"; text: string } | null;
}

export interface PlanProject {
  number: number;
  title: string;
  statement: string | null;
  pass: string[]; // one entry per criterion
}

export interface PlanTestItem {
  label: string;
  text: string;
}

export interface PlanTest {
  heading: string;
  durationMinutes: number;
  passThreshold: number;
  quickCount: number | null;
  quickLine: string | null;
  graded: PlanTestItem[];
}

export interface PlanModule {
  number: number;
  title: string;
  headingParen: string | null; // raw text of the trailing parenthetical
  hours: number | null;
  minutes: number | null; // for modules sized in minutes (diagnostic)
  intro: string[];
  diagnosticItems: string[];
  topics: PlanTopic[];
  project: PlanProject | null;
  test: PlanTest | null;
}

export interface PlanFinalExam {
  title: string;
  durationMinutes: number;
  passThreshold: number;
  questionCount: number | null;
  questionLine: string | null;
  gradedLine: string | null;
  graded: string[];
  openQuestions: { text: string; prompt: string }[];
  capstone: string | null;
}

export interface PlanSubject {
  title: string;
  sourceCourseLine: string | null;
  prerequisites: string | null;
  notation: string | null;
  estimatedTime: string | null;
  modules: PlanModule[];
  finalExam: PlanFinalExam | null;
  references: string[];
}

export interface PlanCurriculum {
  title: string;
  priorities: { id: string; meaning: string }[];
  globalSuccess: string | null;
  subjectHeader: string[];
  subjects: string[][];
  recommendedOrderLine: string | null;
  passRuleBullets: string[];
  passRuleFootnotes: string[];
}

export interface PlanSite {
  labs: { name: string; what: string; usedIn: string }[];
  sharedFeatures: string[];
  gamificationBullets: string[];
}

export interface PlanDoc {
  frontmatter: Record<string, string>;
  title: string;
  curriculum: PlanCurriculum | null;
  subject: PlanSubject | null;
  site: PlanSite | null;
}

// ---------- parsing ----------

const findChild = (s: Section, re: RegExp) => s.children.find((c) => re.test(c.heading));

function frontmatter(md: string): { fm: Record<string, string>; rest: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(md);
  if (!m) return { fm: {}, rest: md };
  const fm: Record<string, string> = {};
  for (const l of m[1].split(/\r?\n/)) {
    const kv = /^([\w-]+):\s*(.*)$/.exec(l);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return { fm, rest: md.slice(m[0].length) };
}

/** "(45 min, pass ≥ 80%)" -> {45, 0.8} */
function durationAndPass(heading: string): { duration: number; pass: number } {
  const d = /(\d+)\s*min/.exec(heading);
  const p = /pass\s*[≥>]=?\s*(\d+(?:\.\d+)?)\s*%/.exec(heading);
  if (!d || !p) throw new Error(`cannot read duration/pass threshold from heading "${heading}"`);
  return { duration: Number(d[1]), pass: Number(p[1]) / 100 };
}

function parseTopic(s: Section): PlanTopic {
  const m = /^T(\d+)\.(\d+)\s+(.+)$/.exec(s.heading)!;
  const L = s.body;
  const objectivesText = labelled(L, "Objectives") ?? "";
  const acIdx = blockLabel(L, "Acceptance criteria");
  const acceptance =
    acIdx < 0
      ? []
      : bullets(L, acIdx + 1).items.map((b) => (b.children.length ? `${b.text} ${b.children.join("; ")}` : b.text));
  const tIdx = blockLabel(L, "Tasks");
  const tasks =
    tIdx < 0
      ? []
      : bullets(L, tIdx + 1).items.map((b) => {
          const tm = /^\*\*(L\d):\*\*\s*(.*)$/.exec(b.text);
          if (!tm) throw new Error(`${s.heading}: task bullet without **Lx:** label: ${b.text}`);
          return { level: tm[1], text: tm[2].trim() };
        });
  let quickCheck: PlanTopic["quickCheck"] = null;
  const qInline = labelled(L, "Quick check");
  const qIdx = blockLabel(L, "Quick check");
  if (qInline) quickCheck = { kind: "inline", text: qInline };
  else if (qIdx >= 0) quickCheck = { kind: "list", items: numbered(L, qIdx + 1).items };
  return {
    code: `T${m[1]}.${m[2]}`,
    major: Number(m[1]),
    minor: Number(m[2]),
    title: m[3].trim(),
    objectives: sentences(objectivesText),
    objectivesText,
    acceptance,
    widget: labelled(L, "Widget"),
    tasks,
    quickCheck,
  };
}

function parseProject(s: Section): PlanProject {
  const m = /Project\s+(\d+):\s*(.+)$/.exec(s.heading)!;
  const L = s.body;
  const passIdx = L.findIndex((l) => /^-\s+\*\*Pass:\*\*/.test(l));
  let pass: string[] = [];
  if (passIdx >= 0) {
    const b = bullets(L, passIdx).items[0];
    const inline = b.text.replace(/^\*\*Pass:\*\*\s*/, "").trim();
    pass = b.children.length ? b.children : commaList(inline);
  }
  const para = paragraphs(L.slice(0, passIdx < 0 ? L.length : passIdx));
  return { number: Number(m[1]), title: m[2].trim(), statement: para.length ? para.join("\n\n") : null, pass };
}

function parseTest(s: Section): PlanTest {
  const { duration, pass } = durationAndPass(s.heading);
  const items = bullets(s.body).items;
  let quickCount: number | null = null;
  let quickLine: string | null = null;
  const graded: PlanTestItem[] = [];
  for (const b of items) {
    const q = /^(\d+)\s+quick questions/i.exec(b.text);
    if (q) {
      quickCount = Number(q[1]);
      quickLine = b.text;
    } else if (/graded tasks?/i.test(b.text)) {
      for (const c of b.children) {
        const g = /^\(([a-z])\)\s*(.*)$/.exec(c);
        graded.push(g ? { label: g[1], text: g[2].trim() } : { label: String.fromCharCode(97 + graded.length), text: c });
      }
    }
  }
  return { heading: s.heading, durationMinutes: duration, passThreshold: pass, quickCount, quickLine, graded };
}

function parseModule(s: Section): PlanModule {
  const m = /^Module\s+(\d+):\s*(.+)$/.exec(s.heading)!;
  let title = m[2].trim();
  let headingParen: string | null = null;
  const pm = /\s*\(([^()]*)\)\s*$/.exec(title);
  if (pm && /(\d+\s*(h|min))\b/.test(pm[1])) {
    headingParen = pm[1];
    title = title.slice(0, pm.index).trim();
  }
  const hours = headingParen && /(\d+(?:\.\d+)?)\s*h\b/.exec(headingParen);
  const mins = headingParen && /(\d+)\s*min/.exec(headingParen);
  const topics: PlanTopic[] = [];
  let project: PlanProject | null = null;
  let test: PlanTest | null = null;
  for (const c of s.children) {
    if (/^T\d+\.\d+\s/.test(c.heading)) topics.push(parseTopic(c));
    else if (/Project\s+\d+:/.test(c.heading)) project = parseProject(c);
    else if (/Module\s+\d+\s+test/i.test(c.heading)) test = parseTest(c);
  }
  return {
    number: Number(m[1]),
    title,
    headingParen,
    hours: hours ? Number(hours[1]) : null,
    minutes: mins ? Number(mins[1]) : null,
    intro: paragraphs(s.body),
    diagnosticItems: (() => {
      const i = s.body.findIndex((l) => /^\d+\.\s/.test(l));
      return i < 0 ? [] : numbered(s.body, i).items;
    })(),
    topics,
    project,
    test,
  };
}

function parseFinalExam(s: Section): PlanFinalExam {
  const { duration, pass } = durationAndPass(s.heading);
  const title = s.heading.replace(/^[^\w]*Final exam:\s*/i, "").replace(/\s*\([^()]*\)\s*$/, "").trim();
  const items = bullets(s.body).items;
  let questionCount: number | null = null;
  let questionLine: string | null = null;
  const graded: string[] = [];
  let gradedLine: string | null = null;
  const openQuestions: { text: string; prompt: string }[] = [];
  for (const b of items) {
    const q = /^(\d+)\s+questions/i.exec(b.text);
    if (q) {
      questionCount = Number(q[1]);
      questionLine = b.text;
    } else if (/graded .*tasks?/i.test(b.text)) {
      gradedLine = b.text;
      graded.push(...b.children.map((c) => c.replace(/\.$/, "")));
    }
    else if (/open .*question/i.test(b.text)) {
      const p = /"([^"]+)"/.exec(b.text);
      openQuestions.push({ text: b.text, prompt: p ? p[1] : b.text });
    }
  }
  return {
    title,
    durationMinutes: duration,
    passThreshold: pass,
    questionCount,
    questionLine,
    gradedLine,
    graded,
    openQuestions,
    capstone: labelled(s.body, "Optional real-robot capstone"),
  };
}

function parseSubject(part: Section): PlanSubject {
  const title = part.heading.replace(/^Part\s+\w+:\s*/i, "").replace(/,\s*the full plan$/i, "").trim();
  const modules: PlanModule[] = [];
  let finalExam: PlanFinalExam | null = null;
  let references: string[] = [];
  for (const c of part.children) {
    if (/^Module\s+\d+:/.test(c.heading)) modules.push(parseModule(c));
    else if (/Final exam/i.test(c.heading)) finalExam = parseFinalExam(c);
    else if (/^References$/i.test(c.heading)) references = bullets(c.body).items.map((b) => plain(b.text));
  }
  return {
    title,
    sourceCourseLine: labelled(part.body, "Source course"),
    prerequisites: labelled(part.body, "Prerequisites"),
    notation: labelled(part.body, "Notation"),
    estimatedTime: labelled(part.body, "Estimated time"),
    modules,
    finalExam,
    references,
  };
}

function parseCurriculum(part: Section): PlanCurriculum {
  const prio = findChild(part, /priorities/i);
  const list = findChild(part, /subject list/i);
  const format = findChild(part, /common format|one subject/i);
  const pt = prio ? table(prio.body) : null;
  const globalLine = prio ? labelled(prio.body, "Global success criterion") : null;
  const lt = list ? table(list.body) : null;
  let passRuleBullets: string[] = [];
  let passRuleFootnotes: string[] = [];
  if (format) {
    const i = format.body.findIndex((l) => /^\*\*Pass rules/i.test(l.trim()));
    if (i >= 0) {
      const b = bullets(format.body, i + 1);
      passRuleBullets = b.items.map((x) => x.text);
      passRuleFootnotes = paragraphs(format.body.slice(b.end));
    }
  }
  return {
    title: part.heading,
    priorities: (pt?.rows ?? []).map((r) => ({ id: plain(r[0]), meaning: r[1] })),
    globalSuccess: globalLine,
    subjectHeader: lt?.header ?? [],
    subjects: lt?.rows ?? [],
    recommendedOrderLine: list ? labelled(list.body, "Recommended order") : null,
    passRuleBullets,
    passRuleFootnotes,
  };
}

function parseSite(part: Section): PlanSite {
  const labsSec = findChild(part, /labs/i);
  const gam = findChild(part, /gamification/i);
  const t = labsSec ? table(labsSec.body) : null;
  let sharedFeatures: string[] = [];
  if (labsSec) {
    const i = labsSec.body.findIndex((l) => /shared features/i.test(l));
    if (i >= 0) sharedFeatures = bullets(labsSec.body, i + 1).items.map((b) => plain(b.text));
  }
  return {
    labs: (t?.rows ?? []).map((r) => ({ name: plain(r[0]), what: r[1], usedIn: r[2] })),
    sharedFeatures,
    gamificationBullets: gam ? bullets(gam.body).items.map((b) => b.text) : [],
  };
}

export function parsePlan(md: string): PlanDoc {
  const { fm, rest } = frontmatter(md);
  const root = sectionTree(rest);
  const top = root.children.find((c) => c.level === 1 && !/^Part\s/i.test(c.heading));
  // Parts are level-1 headings "Part A: ...", "Part B: ...", "Part C: ..."
  const parts = root.children.filter((c) => /^Part\s+\w+:/i.test(c.heading));
  const partA = parts.find((p) => /curriculum/i.test(p.heading));
  const partC = parts.find((p) => /website|site/i.test(p.heading));
  const partB = parts.find((p) => p !== partA && p !== partC && p.children.some((c) => /^Module\s+\d+:/.test(c.heading)));
  return {
    frontmatter: fm,
    title: fm.title ?? top?.heading ?? "",
    curriculum: partA ? parseCurriculum(partA) : null,
    subject: partB ? parseSubject(partB) : null,
    site: partC ? parseSite(partC) : null,
  };
}
