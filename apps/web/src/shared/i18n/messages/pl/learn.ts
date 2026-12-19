import type en from "../en/learn";
import type { Translation } from "../../types";

/** Polish strings for namespace "learn". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  basedOn: "Na podstawie ETH {eth} · porównane z {cross} · {min}–{max} h",
  moduleNumber: "Moduł {number}",
  moduleName: "Moduł {number}: {title}",
  diagnosticBadge: "diagnostyka",
  finalExam: "Egzamin końcowy",
  minutes: { one: "{count} min", few: "{count} min", many: "{count} min", other: "{count} min" },
  passMark: "zaliczenie ≥ {percent}",
  topics: "Tematy",
  moduleTest: "Test modułu",
  project: "Projekt",
  optional: "opcjonalny",
  diagnosticTitle: "Test diagnostyczny",
  diagnosticIntro: "Krótkie sprawdzenie wymagań wstępnych. Wynik w każdym obszarze podpowie, od których lekcji powtórkowych poniżej zacząć.",
  takeDiagnostic: "Rozwiąż test diagnostyczny",
  refresherTopics: "Lekcje powtórkowe",
  refresherIntro: "Krótkie lekcje z matematyki i Pythona, które kurs zakłada. Liczą się do postępów, ale nie są wymagane do zdobycia pasów.",
  foundationsHint: "Zaliczenie daje odznakę „Podstawy”.",
};
export default messages;
