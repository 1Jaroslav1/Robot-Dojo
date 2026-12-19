/** UI strings, namespace "learn" (subject and module pages; English is the source). */
const messages = {
  basedOn: "Based on ETH {eth} · cross-checked with {cross} · {min}–{max} h",
  moduleNumber: "Module {number}",
  moduleName: "Module {number}: {title}",
  diagnosticBadge: "diagnostic",
  finalExam: "Final exam",
  minutes: { one: "{count} min", other: "{count} min" },
  passMark: "pass ≥ {percent}",
  topics: "Topics",
  moduleTest: "Module test",
  project: "Project",
  optional: "optional",
  diagnosticTitle: "Diagnostic",
  diagnosticIntro: "A short prerequisite check. Your result per area tells you which refresher lessons below to take first.",
  takeDiagnostic: "Take the diagnostic",
  refresherTopics: "Refresher lessons",
  refresherIntro: "Short lessons on the maths and Python the course assumes. They count towards your progress but are not required for belts.",
  foundationsHint: "Passing it earns the “Foundations” badge.",
} as const;
export default messages;
