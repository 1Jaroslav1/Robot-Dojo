/** UI strings, namespace "interview" (English is the source; keys are nested objects). */
const messages = {
  title: "Interview prep",
  intro: "Every quick-check and diagnostic question, tagged junior / mid / senior. Filter, answer, or practise a random set.",
  module0: "Module 0",
  moduleNumber: "Module {number}",
  diagnostic: "Diagnostic",
  filterModule: "Module",
  allModules: "All modules",
  level: "Level",
  levels: { all: "all", junior: "junior", mid: "mid", senior: "senior" },
  unrated: "unrated",
  showPending: "show questions still being written",
  practice: "Practise 10 random",
  practiceDone: "Practice done: {correct}/{total} correct on the first try.",
  backToBank: "Back to the bank",
  questionOf: "Question {n} of {total}",
  next: "Next question",
  stop: "Stop",
  summary: {
    one: "{count} question ({ready} ready). Levels come from each question, or from its topic level when a question has none.",
    other: "{count} questions ({ready} ready). Levels come from each question, or from its topic level when a question has none.",
  },
} as const;
export default messages;
