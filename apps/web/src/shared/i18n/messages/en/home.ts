/** UI strings, namespace "home" (English is the source; keys are nested objects). */
const messages = {
  headline: "Learn robotics by experimenting with the robots you build",
  intro: "Rotations, kinematics, dynamics and control, taught with live simulations, auto-graded Python tasks in your browser, module tests and spaced review. No install; an account is optional.",
  startDiagnostic: "Start with the diagnostic",
  browse: "Browse {subject}",
  browseCourse: "Browse the course",
  heroLabel: "Live Arm Lab: drag and orbit a 6-axis arm",
  cards: {
    learn: { title: "Learn", text: "Modules → topics, each with a widget, a quick check and four levelled tasks." },
    playground: {
      title: "Playground",
      text: { one: "{count} lab: frames, arms, dynamics, control, legged robots and drones.", other: "{count} labs: frames, arms, dynamics, control, legged robots and drones." },
    },
    interview: { title: "Interview", text: "A question bank tagged junior, mid and senior, with a practice mode." },
  },
  tipBefore: "Tip: press",
  tipAfter: "to jump to any lesson.",
} as const;
export default messages;
