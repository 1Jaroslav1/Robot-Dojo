/**
 * Robot Dojo content schema: the contract between the plan converter
 * (tools/plan-to-content) and the web app. Every file under content/ must
 * parse with the schema matching its path (see validate.ts).
 *
 * Layout:
 *   content/curriculum.json                         -> Curriculum      (plan Part A)
 *   content/site/labs.json                          -> Labs            (plan C.4)
 *   content/site/gamification.json                  -> Gamification    (plan C.5)
 *   content/<subject>/subject.json                  -> Subject
 *   content/<subject>/<module-slug>/module.json     -> Module (incl. project + module test / diagnostic)
 *   content/<subject>/<module-slug>/<topic>.json    -> Topic           (file name = topic file slug, e.g. t1-1-rotation-representations)
 *   content/<subject>/final-exam.json               -> FinalExam
 *
 * Status of authored assets:
 *   ready  = complete and taken from the plan (answer stated in the plan)
 *   draft  = converter filled parts the plan does not state (e.g. MCQ distractors); needs human review
 *   todo   = only a description exists in the plan (e.g. "1 question on DH meaning"); must be authored
 */
import { z } from "zod";

// ---------- primitives ----------
export const Status = z.enum(["ready", "draft", "todo"]);
export const Priority = z.enum(["P0", "P1", "P2"]);
export const Level = z.enum(["beginner", "mid", "senior"]);
export const TaskLevelCode = z.enum(["L1", "L2", "L3", "L4"]);
export const TaskLevel = z.enum(["easy", "medium", "hard", "expert"]);
export const WidgetId = z.enum([
  "frame-lab",
  "arm-lab",
  "dynamics-lab",
  "control-lab",
  "legged-lab",
  "drone-lab",
  "vector-lab",
  "matrix-lab",
  "math-lab",
]);

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "kebab-case slug");
/** Dotted content id, e.g. rd.m1.t1-1, rd.m1.t1-1.L2, rd.m1.t1-1.q1, rd.m1.project */
const contentId = z.string().regex(/^[a-z0-9]+(\.[A-Za-z0-9-]+)+$/, "dotted content id");
/** Reference used by acceptance criteria: <kind>:<content id> */
export const VerifierRef = z
  .string()
  .regex(/^(task|quiz|widget|project|test|exam):[a-z0-9]+(\.[A-Za-z0-9-]+)+$/, "verifier ref like task:rd.m1.t1-1.L2");

/** Path relative to the file's own folder, e.g. tasks/L1_starter.py. null = not authored yet. */
const assetPath = z.string().min(1).nullable();

/** A measurable pass criterion, e.g. "position error < 1e-6 m". */
export const Metric = z.object({
  name: z.string(), // snake_case metric name, e.g. position_error
  comparator: z.enum(["<", "<=", ">", ">=", "==", "within"]),
  value: z.number(),
  /** for comparator "within": value ± tolerance */
  tolerance: z.number().optional(),
  unit: z.string().optional(),
  /** fraction of time the condition must hold, e.g. 0.9 for "90% of the time" */
  fraction_of_time: z.number().min(0).max(1).optional(),
});

export const Criterion = z.object({
  id: z.string(), // pc1, pc2 ...
  text: z.string(),
  /** zero or more measurable conditions, all must hold */
  metrics: z.array(Metric).default([]),
});

// ---------- questions ----------
const QuestionBase = z.object({
  id: contentId, // e.g. rd.m1.t1-1.q1
  prompt: z.string(),
  explanation: z.string().optional(),
  status: Status,
  /** Original line from the plan, kept for traceability. */
  source_text: z.string().optional(),
  /** Interview tagging; null when the plan does not say. */
  difficulty: z.enum(["junior", "mid", "senior"]).nullable().default(null),
});

export const NumericQuestion = QuestionBase.extend({
  type: z.literal("numeric"),
  answer: z.union([z.number(), z.array(z.number()).min(1)]).nullable(),
  tolerance: z.number().nonnegative().default(1e-3),
  unit: z.string().optional(),
  /** labels for array answers, e.g. ["w","x","y","z"] */
  answer_labels: z.array(z.string()).optional(),
  /** other answers that are equally correct, e.g. -q for a quaternion */
  alternatives: z.array(z.union([z.number(), z.array(z.number()).min(1)])).default([]),
});

export const McqQuestion = QuestionBase.extend({
  type: z.literal("mcq"),
  options: z.array(z.string()).min(2),
  /** indices of correct options (one or more) */
  answer: z.array(z.number().int().nonnegative()).min(1).nullable(),
});

export const TrueFalseQuestion = QuestionBase.extend({
  type: z.literal("truefalse"),
  answer: z.boolean().nullable(),
});

export const SliderTargetQuestion = QuestionBase.extend({
  type: z.literal("slider-target"),
  widget: WidgetId,
  widget_params: z.record(z.string(), z.unknown()).default({}),
  /** the widget output that must reach the target */
  target: z.object({ output: z.string(), value: z.number(), tolerance: z.number() }).nullable(),
});

/** Small coding exercise graded in Pyodide with the runner contract (test_* functions). */
export const CodeQuestion = QuestionBase.extend({
  type: z.literal("code"),
  starter: z.string(),
  /** python source defining test_* functions; run after the learner code in the same namespace */
  tests: z.string(),
});

/** Placeholder: the plan only describes the question ("1 question on frame naming"). */
export const PlaceholderQuestion = QuestionBase.extend({
  type: z.literal("placeholder"),
  status: z.literal("todo"),
  /** intended type once authored */
  intended_type: z.enum(["numeric", "mcq", "truefalse", "slider-target", "code"]).optional(),
});

export const Question = z.discriminatedUnion("type", [
  NumericQuestion,
  McqQuestion,
  TrueFalseQuestion,
  SliderTargetQuestion,
  CodeQuestion,
  PlaceholderQuestion,
]);

// ---------- tasks ----------
export const TaskFiles = z.object({
  statement_mdx: assetPath,
  starter: assetPath,
  tests_visible: assetPath,
  tests_hidden: assetPath,
  solution: assetPath,
});

export const Task = z.object({
  id: contentId, // rd.m1.t1-1.L1
  level_code: TaskLevelCode,
  level: TaskLevel, // L1 easy, L2 medium, L3 hard, L4 expert
  title: z.string(), // short title (<= ~8 words)
  statement: z.string(), // full task text from the plan
  /** Answer stated in the plan, verbatim (e.g. "(1, 1)"). */
  reference_answer: z.string().optional(),
  /** Machine-readable form of reference_answer when it is numeric. */
  reference_value: z.union([z.number(), z.array(z.number()), z.array(z.array(z.number()))]).optional(),
  hints: z.array(z.string()).default([]),
  files: TaskFiles,
  /** L4 tasks are optional (black-belt). */
  optional: z.boolean(),
  status: Status,
});

/** A graded task inside a module test / final exam. */
export const GradedTask = z.object({
  id: contentId, // rd.m1.test.a
  label: z.string(), // "a", "b", ...
  statement: z.string(),
  grading: z.enum(["hidden-tests", "auto-numeric", "self-rubric", "manual"]),
  rubric: z.array(z.string()).optional(),
  files: TaskFiles,
  status: Status,
});

// ---------- topic ----------
export const AcceptanceCriterion = z.object({
  id: z.string().regex(/^ac\d+$/),
  text: z.string(),
  /** at least one verifier; resolved against ids in the subject by the validator */
  verified_by: z.array(VerifierRef).min(1),
});

export const Widget = z.object({
  id: WidgetId,
  /** lab mode / preset, e.g. { mode: "euler-zyx", showGimbalLock: true } */
  params: z.record(z.string(), z.unknown()).default({}),
  description: z.string(), // widget text from the plan
});

export const Link = z.object({
  title: z.string(),
  url: z.string().url().optional(),
  note: z.string().optional(),
});

export const Topic = z.object({
  id: contentId, // rd.m1.t1-1
  code: z.string().regex(/^T\d+\.\d+$/), // T1.1
  slug, // rotation-representations (used in the URL)
  file_slug: slug, // t1-1-rotation-representations (file name)
  module_id: contentId, // rd.m1
  order: z.number().int().positive(),
  title: z.string(),
  minutes: z.number().int().positive(),
  /** where minutes came from */
  minutes_source: z.enum(["plan", "derived-from-module-hours"]),
  level: Level.nullable(),
  objectives: z.array(z.string()).min(1),
  acceptance_criteria: z.array(AcceptanceCriterion).min(1),
  widget: Widget.nullable(),
  quick_check: z.object({
    /** number of questions the plan asks for; null when the plan has no quick check for this topic */
    planned_count: z.number().int().nonnegative().nullable(),
    questions: z.array(Question),
  }),
  tasks: z.array(Task).length(4),
  further_reading: z.array(Link).default([]),
  /** free-form authoring notes from the converter (gaps, assumptions) */
  notes: z.array(z.string()).default([]),
});

// ---------- module ----------
export const Project = z.object({
  id: contentId, // rd.m1.project
  title: z.string(),
  statement: z.string(),
  pass_criteria: z.array(Criterion).min(1),
  widget: Widget.nullable(),
  files: z.object({
    statement_mdx: assetPath,
    starters: z.array(z.string()).default([]),
    tests_hidden: assetPath,
    solution: assetPath,
  }),
  status: Status,
});

export const QuestionDraw = z.object({
  count: z.number().int().positive(),
  /** topic ids whose quick_check questions form the pool, or "all" */
  from_pools: z.union([z.array(contentId).min(1), z.literal("all")]),
  randomised: z.boolean().default(true),
  /** relative weights per module id, e.g. { "rd.m2": 2 }; omitted = uniform */
  weighting: z.record(z.string(), z.number()).optional(),
  weighting_note: z.string().optional(),
});

export const ModuleTest = z.object({
  id: contentId, // rd.m1.test
  duration_minutes: z.number().int().positive(),
  pass_threshold: z.number().min(0).max(1), // 0.8
  quick_questions: QuestionDraw,
  graded_tasks: z.array(GradedTask),
  retry_after_hours: z.number().int().positive().default(24),
});

/** A prerequisite area: which diagnostic questions test it and where to refresh it. */
export const RefresherArea = z.object({
  id: slug, // e.g. linear-algebra
  title: z.string(),
  /** diagnostic question ids that belong to this area */
  question_ids: z.array(contentId).default([]),
  /** refresher topic ids inside the course (Module 0 topics) */
  topics: z.array(contentId).default([]),
  /** external links */
  links: z.array(z.object({ title: z.string(), url: z.string().url().optional(), note: z.string().optional() })).default([]),
});

export const Diagnostic = z.object({
  id: contentId, // rd.m0.diagnostic
  duration_minutes: z.number().int().positive(),
  pass_threshold: z.number().min(0).max(1), // 0.7
  on_fail: z.string(),
  questions: z.array(Question).min(1),
  /** areas shown after the diagnostic, weakest first (missed questions -> area -> refresher topics) */
  refreshers: z.array(RefresherArea).default([]),
});

export const Module = z
  .object({
    id: contentId, // rd.m1
    slug, // m1-kinematics
    number: z.number().int().nonnegative(),
    kind: z.enum(["diagnostic", "standard"]),
    title: z.string(),
    estimated_hours: z.number().positive().nullable(),
    /** topic file slugs in order, e.g. ["t1-1-rotation-representations", ...] */
    topics: z.array(slug),
    project: Project.nullable(),
    test: ModuleTest.nullable(),
    diagnostic: Diagnostic.nullable(),
    notes: z.array(z.string()).default([]),
  })
  .superRefine((m, ctx) => {
    if (m.kind === "diagnostic" && !m.diagnostic)
      ctx.addIssue({ code: "custom", message: "diagnostic module needs `diagnostic`" });
    // A diagnostic module may also carry refresher topics and a (harder) module test; the project stays optional.
    if (m.kind === "diagnostic" && m.topics.length > 0 && !m.test)
      ctx.addIssue({ code: "custom", message: "diagnostic module with refresher topics needs a module test" });
    if (m.kind === "standard" && (!m.project || !m.test || m.topics.length === 0))
      ctx.addIssue({ code: "custom", message: "standard module needs topics, project and test" });
  });

// ---------- subject ----------
export const Subject = z.object({
  id: slug, // robot-dynamics
  code: z.string().regex(/^[a-z]+$/), // rd (prefix of every content id)
  title: z.string(),
  source_course: z.object({
    eth_code: z.string(),
    title: z.string(),
    lecturers: z.array(z.string()).default([]),
    summary: z.string(),
  }),
  cross_check: z.array(z.string()).default([]),
  prerequisites: z.array(z.string()),
  notation: z.array(z.object({ symbol: z.string(), meaning: z.string() })),
  estimated_hours: z.object({ min: z.number(), max: z.number() }),
  /** module slugs in order */
  modules: z.array(slug).min(1),
  final_exam: z.literal("final-exam"),
  references: z.array(Link),
});

export const FinalExam = z.object({
  id: contentId, // rd.final
  duration_minutes: z.number().int().positive(),
  pass_threshold: z.number().min(0).max(1), // 0.75
  quick_questions: QuestionDraw,
  graded_tasks: z.array(GradedTask),
  open_questions: z.array(GradedTask).default([]),
  optional_capstone: z.string().optional(),
  retry_after_hours: z.number().int().positive().default(24),
});

// ---------- curriculum (Part A) ----------
export const CurriculumSubject = z.object({
  number: z.number().int().positive(),
  id: slug, // robot-dynamics
  title: z.string(),
  priority: Priority,
  eth: z.object({ code: z.string(), title: z.string().optional() }),
  mit: z.array(z.string()),
  success_criteria: z.string(),
  status: z.enum(["active", "coming-soon"]),
});

export const PassRules = z.object({
  topic_done: z.object({ quick_check_all_correct: z.literal(true), retries_allowed: z.boolean(), tasks_required: z.array(TaskLevelCode) }),
  topic_mastered: z.object({ tasks_required: z.array(TaskLevelCode) }),
  module_done: z.object({ project_passed: z.literal(true), module_test_min_score: z.number() }),
  subject_done: z.object({ all_modules_done: z.literal(true), final_exam_min_score: z.number() }),
  black_belt_badge: z.object({ tasks_required: z.array(TaskLevelCode) }),
});

export const Curriculum = z.object({
  title: z.string(),
  priorities: z.array(z.object({ id: Priority, meaning: z.string() })),
  global_success_criterion: z.string(),
  subjects: z.array(CurriculumSubject).min(1),
  /** subject ids in the recommended order */
  recommended_order: z.array(slug),
  order_notes: z.array(z.string()).default([]),
  pass_rules: PassRules,
});

// ---------- site (Part C) ----------
export const Labs = z.object({
  labs: z.array(
    z.object({
      id: WidgetId,
      title: z.string(),
      description: z.string(),
      /** topic ids / module ids that use the lab */
      used_in: z.array(contentId),
    }),
  ),
  shared_features: z.array(z.string()),
});

export const BeltRequirement = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("diagnostic_passed") }),
  z.object({ kind: z.literal("modules_done"), modules: z.array(contentId).min(1) }),
  z.object({ kind: z.literal("final_exam_and_all_l4") }),
]);

export const Gamification = z.object({
  belts: z.array(
    z.object({
      id: z.enum(["white", "yellow", "orange", "green", "blue", "brown", "black"]),
      order: z.number().int().nonnegative(),
      subject: slug,
      requirement: BeltRequirement,
    }),
  ),
  spaced_review_days: z.array(z.number().int().positive()),
  progress_storage: z.string(),
});

// ---------- glossary (multilingual by nature; not translated through i18n files) ----------
export const Glossary = z.object({
  terms: z.array(
    z.object({
      id: slug,
      /** term in each language; uk is optional */
      en: z.string(),
      pl: z.string(),
      uk: z.string().optional(),
      /** notation, e.g. "ẋ" or "[a]×" */
      symbol: z.string().optional(),
      definition: z.object({ en: z.string(), pl: z.string() }),
      /** topic ids where the term is used */
      topics: z.array(contentId).default([]),
    }),
  ),
});
export type Glossary = z.infer<typeof Glossary>;

export type Curriculum = z.infer<typeof Curriculum>;
export type Subject = z.infer<typeof Subject>;
export type Module = z.infer<typeof Module>;
export type Topic = z.infer<typeof Topic>;
export type Task = z.infer<typeof Task>;
export type Question = z.infer<typeof Question>;
export type FinalExam = z.infer<typeof FinalExam>;
export type Labs = z.infer<typeof Labs>;
export type Gamification = z.infer<typeof Gamification>;
