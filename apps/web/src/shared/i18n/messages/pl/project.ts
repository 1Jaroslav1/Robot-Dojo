import type en from "../en/project";
import type { Translation } from "../../types";

/** Polish strings for namespace "project". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  title: "Projekt",
  moduleNumber: "Moduł {number}",
  sections: { statement: "Treść", visual: "Wynik wizualny", code: "Twój kod" },
  filesComingSoon: "Pliki startowe projektu i testy ukryte są w przygotowaniu.",
  tabs: "Pliki projektu",
  editorFor: "Edytor pliku {name}",
  run: "Uruchom testy ukryte",
  passed: "projekt zaliczony",
  runOrder: "Pliki są uruchamiane w kolejności zakładek, a potem testy ukryte.",
  passCriteria: "Kryteria zaliczenia",
  met: "Spełnione: ",
  notMet: "Niespełnione: ",
  simulation: "Wynik symulacji",
  time: "czas [s]",
  sample: "próbka",
  value: "wartość (jednostki w legendzie)",
  yourRun: "Twoje uruchomienie",
  solution: "Rozwiązanie wzorcowe (tylko do odczytu)",
  compare: "Porównaj z rozwiązaniem wzorcowym",
};
export default messages;
