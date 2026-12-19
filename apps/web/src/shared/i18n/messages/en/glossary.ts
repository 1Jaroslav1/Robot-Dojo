/** UI strings, namespace "glossary" (English is the source; keys are nested objects). */
const messages = {
  title: "Glossary",
  intro: "Robotics terms in English, Polish and Ukrainian, with their usual symbol, a short definition and the lessons that use them.",
  empty: "The glossary is being compiled.",
  search: "Search terms",
  placeholder: "e.g. Jacobian, macierz, кватерніон",
  count: { one: "{count} term", other: "{count} terms" },
  symbol: "Symbol",
  definition: "Definition",
  topics: "Lessons",
  noMatches: "No matching terms.",
} as const;
export default messages;
