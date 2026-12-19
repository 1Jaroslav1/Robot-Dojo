import type en from "../en/interview";
import type { Translation } from "../../types";

/** Polish strings for namespace "interview". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  title: "Przygotowanie do rozmowy rekrutacyjnej",
  intro: "Wszystkie pytania z szybkich sprawdzianów i testu diagnostycznego, oznaczone jako junior / mid / senior. Filtruj, odpowiadaj albo ćwicz na losowym zestawie.",
  module0: "Moduł 0",
  moduleNumber: "Moduł {number}",
  diagnostic: "Test diagnostyczny",
  filterModule: "Moduł",
  allModules: "Wszystkie moduły",
  level: "Poziom",
  levels: { all: "wszystkie", junior: "junior", mid: "mid", senior: "senior" },
  unrated: "bez oceny",
  showPending: "pokaż pytania w przygotowaniu",
  practice: "Ćwicz na 10 losowych",
  practiceDone: "Koniec ćwiczenia: {correct}/{total} dobrych odpowiedzi za pierwszym razem.",
  backToBank: "Wróć do bazy pytań",
  questionOf: "Pytanie {n} z {total}",
  next: "Następne pytanie",
  stop: "Zakończ",
  summary: {
    one: "{count} pytanie (gotowe: {ready}). Poziom pochodzi z pytania, a gdy go brak – z poziomu tematu.",
    few: "{count} pytania (gotowe: {ready}). Poziom pochodzi z pytania, a gdy go brak – z poziomu tematu.",
    many: "{count} pytań (gotowe: {ready}). Poziom pochodzi z pytania, a gdy go brak – z poziomu tematu.",
    other: "{count} pytania (gotowe: {ready}). Poziom pochodzi z pytania, a gdy go brak – z poziomu tematu.",
  },
};
export default messages;
