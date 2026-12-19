/** UI strings, namespace "search" (English is the source; keys are nested objects). */
const messages = {
  pages: {
    curriculum: { title: "Curriculum", subtitle: "All subjects" },
    playground: { title: "Playground", subtitle: "All labs" },
    interview: { title: "Interview", subtitle: "Question bank" },
    progress: { title: "Progress", subtitle: "Belts, badges, review" },
    glossary: { title: "Glossary", subtitle: "Terms in English, Polish and Ukrainian" },
  },
  subjectOverview: "Subject overview",
  diagnostic: "Diagnostic",
  diagnosticSubtitle: "{subject} · prerequisite check",
  finalExam: "Final exam",
  moduleName: "Module {number}: {title}",
  moduleNumber: "Module {number}",
  moduleOutline: "Module outline",
  moduleTest: "Module {number} test",
  playgroundLab: "Playground lab",
  kinds: { topic: "Lesson", project: "Project", test: "Test", exam: "Exam", lab: "Lab", page: "Page" },
  dialogLabel: "Jump to",
  inputLabel: "Search lessons, projects, tests and labs",
  placeholder: "Jump to a lesson, project, test or lab…",
  results: "Results",
  noMatches: "No matches.",
  help: "↑↓ to move · Enter to open · Esc to close",
} as const;
export default messages;
