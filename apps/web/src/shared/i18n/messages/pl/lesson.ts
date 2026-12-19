import type en from "../en/lesson";
import type { Translation } from "../../types";

/** Polish strings for namespace "lesson". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  moduleNumber: "Moduł {number}",
  moduleProject: "Projekt modułu",
  moduleTest: "Test modułu",
  backToModule: "Wróć do modułu",
  objectives: "Cele",
  sections: {
    why: "Dlaczego to ważne",
    concept: "Koncepcja",
    widget: "Widżet interaktywny",
    worked: "Przykład obliczeniowy",
    quickCheck: "Szybki sprawdzian",
    tasks: "Zadania",
    acceptance: "Kryteria akceptacji",
    reading: "Dalsza lektura",
    terms: "Terminy w tej lekcji",
  },
  comingSoon: {
    why: "Tekst lekcji jest w przygotowaniu.",
    concept: "Opis koncepcji (z równaniami) jest w przygotowaniu.",
    widget: "Ten temat nie ma widżetu.",
    worked: "Przykład obliczeniowy jest w przygotowaniu.",
  },
  openInPlayground: { before: "Otwórz go w pełnym rozmiarze w", link: "piaskownicy", after: "." },
  fullGlossary: "Cały słownik",
  lessonNavigation: "Nawigacja po lekcjach",
  moduleProgress: "Postęp modułu: poprawne odpowiedzi, zaliczone zadania L1 i L2, projekt i test",
  moduleProgressLabel: "Postęp modułu",
  badges: { done: "ukończony", mastered: "opanowany" },
  acceptance: {
    met: "Spełnione: ",
    notMet: "Jeszcze niespełnione: ",
    refs: { task: "zadanie", quiz: "szybki sprawdzian", widget: "widżet", project: "projekt", test: "test modułu", exam: "egzamin końcowy" },
  },
};
export default messages;
