/** UI strings, namespace "playground" (English is the source; keys are nested objects). */
const messages = {
  title: "Playground",
  intro: "Free sandboxes, no code needed. Every lab has: {features}.",
  usedIn: "Used in {list}",
  unknownLab: "Unknown lab “{id}”.",
  loading: "Loading {title}…",
  loadFailed: "Could not load {title}: {error}",
  crashed: "{title} crashed: {error}",
} as const;
export default messages;
