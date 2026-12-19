/** UI strings, namespace "quiz" (English is the source; keys are nested objects). */
const messages = {
  true: "True",
  false: "False",
  check: "Check",
  checkAgain: "Check again",
  correct: "Correct",
  notQuite: "Not quite, try again",
  showAnswer: "Show answer",
  answerLabel: "Answer:",
  answerField: "Answer",
  alsoAccepted: "also accepted: {list}",
  done: "done",
  beingWritten: "This question is still being written.",
  widgetUnavailable: "Widget not available here.",
  current: "Current {output}:",
  codeFor: "Code for: {prompt}",
  loadingPython: "Loading Python…",
  running: "Running…",
  runTests: "Run tests",
  allTestsPassed: "All tests passed.",
  feedback: {
    "no-answer": "This question has no answer yet.",
    "enter-number": "Enter a number in every field (e.g. 0.707, sqrt(2)/2, pi/4, 90°).",
    "publish-output": "Move the widget so that {output} is published.",
  },
  quickCheckComingSoon: "The quick check for this topic is being written.",
} as const;
export default messages;
