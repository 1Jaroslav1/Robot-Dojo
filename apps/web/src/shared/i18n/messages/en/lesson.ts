/** UI strings, namespace "lesson" (English is the source; keys are nested objects). */
const messages = {
  moduleNumber: "Module {number}",
  moduleProject: "Module project",
  moduleTest: "Module test",
  backToModule: "Back to the module",
  objectives: "Objectives",
  sections: {
    why: "Why it matters",
    concept: "Concept",
    widget: "Interactive widget",
    worked: "Worked example",
    quickCheck: "Quick check",
    tasks: "Tasks",
    acceptance: "Acceptance criteria",
    reading: "Further reading",
    terms: "Terms in this lesson",
  },
  comingSoon: {
    why: "The lesson text is being written.",
    concept: "The concept text (with equations) is being written.",
    widget: "No widget for this topic.",
    worked: "The worked example is being written.",
  },
  openInPlayground: { before: "Open it full size in the", link: "playground", after: "." },
  fullGlossary: "Full glossary",
  lessonNavigation: "Lesson navigation",
  moduleProgress: "Module progress: answered questions, passed L1 and L2 tasks, project and test",
  moduleProgressLabel: "Module progress",
  badges: { done: "done", mastered: "mastered" },
  acceptance: {
    met: "Met: ",
    notMet: "Not met yet: ",
    refs: { task: "task", quiz: "quick check", widget: "widget", project: "project", test: "module test", exam: "final exam" },
  },
} as const;
export default messages;
