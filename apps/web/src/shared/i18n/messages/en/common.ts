/** UI strings, namespace "common" (English is the source; keys are nested objects). */
const messages = {
  siteDescription: "Learn robotics by experimenting with the robots you build.",
  footer: "Robot Dojo · learn robotics by experimenting · progress stays in this browser unless you sign in",
  breadcrumb: "Breadcrumb",
  comingSoon: "Coming soon.",
  language: { label: "Language", switchTo: "Switch to {language}" },
  redirect: { open: "Open Robot Dojo in {language}" },
  notFound: { title: "Page not found", home: "Back home" },
  levels: { beginner: "beginner", mid: "mid", senior: "senior" },
  levelNotRated: "level not rated yet",
  notTranslated: {
    lesson: "Not yet translated: this lesson text is only available in English for now.",
    statement: "This statement is not translated yet; it is shown in English.",
  },
  progressSummary: "{percent} · topics done {done}/{total}",
  theme: { toDark: "Switch to dark theme", toLight: "Switch to light theme", toggle: "Toggle theme" },
} as const;
export default messages;
