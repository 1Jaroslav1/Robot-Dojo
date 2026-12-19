import type en from "../en/nav";
import type { Translation } from "../../types";

/** Polish strings for namespace "nav". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  main: "Główna nawigacja",
  learn: "Nauka",
  playground: "Piaskownica",
  interview: "Rekrutacja",
  progress: "Postępy",
  glossary: "Słownik",
  curriculum: "Program",
  skipToContent: "Przejdź do treści",
  search: "Szukaj",
  searchLabel: "Szukaj (Ctrl+K)",
};
export default messages;
