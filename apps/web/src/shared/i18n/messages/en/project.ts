/** UI strings, namespace "project" (English is the source; keys are nested objects). */
const messages = {
  title: "Project",
  moduleNumber: "Module {number}",
  sections: { statement: "Statement", visual: "Visual result", code: "Your code" },
  filesComingSoon: "The project starter files and hidden tests are being authored.",
  tabs: "Project files",
  editorFor: "Editor for {name}",
  run: "Run hidden tests",
  passed: "project passed",
  runOrder: "Files run in tab order, then the hidden tests.",
  passCriteria: "Pass criteria",
  met: "Met: ",
  notMet: "Not met: ",
  simulation: "Simulation result",
  time: "time [s]",
  sample: "sample",
  value: "value (see legend for units)",
  yourRun: "Your run",
  solution: "Reference solution (read only)",
  compare: "Compare with the reference solution",
} as const;
export default messages;
