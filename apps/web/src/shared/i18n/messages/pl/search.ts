import type en from "../en/search";
import type { Translation } from "../../types";

/** Polish strings for namespace "search". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  pages: {
    curriculum: { title: "Program nauczania", subtitle: "Wszystkie przedmioty" },
    playground: { title: "Piaskownica", subtitle: "Wszystkie laboratoria" },
    interview: { title: "Rozmowa rekrutacyjna", subtitle: "Baza pytań" },
    progress: { title: "Postępy", subtitle: "Pasy, odznaki, powtórki" },
    glossary: { title: "Słownik", subtitle: "Terminy po angielsku, polsku i ukraińsku" },
  },
  subjectOverview: "Przegląd przedmiotu",
  diagnostic: "Test diagnostyczny",
  diagnosticSubtitle: "{subject} · sprawdzenie wymagań wstępnych",
  finalExam: "Egzamin końcowy",
  moduleName: "Moduł {number}: {title}",
  moduleNumber: "Moduł {number}",
  moduleOutline: "Plan modułu",
  moduleTest: "Test modułu {number}",
  playgroundLab: "Laboratorium w piaskownicy",
  kinds: { topic: "Lekcja", project: "Projekt", test: "Test", exam: "Egzamin", lab: "Laboratorium", page: "Strona" },
  dialogLabel: "Przejdź do",
  inputLabel: "Szukaj lekcji, projektów, testów i laboratoriów",
  placeholder: "Przejdź do lekcji, projektu, testu lub laboratorium…",
  results: "Wyniki",
  noMatches: "Brak wyników.",
  help: "↑↓ – wybór · Enter – otwórz · Esc – zamknij",
};
export default messages;
