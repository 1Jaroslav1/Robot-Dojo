import type en from "../en/task";
import type { Translation } from "../../types";

/** Polish strings for namespace "task". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  levels: { easy: "łatwe", medium: "średnie", hard: "trudne", expert: "eksperckie" },
  optionalBlackBelt: "opcjonalne · czarny pas",
  passed: "zaliczone",
  statementNotTranslated: "To zadanie nie jest jeszcze przetłumaczone; wyświetlamy wersję angielską.",
  comingSoon: "Edytor i testy do tego zadania są w przygotowaniu.",
  editorLabel: "Edytor Pythona do zadania {code}: {title}",
  examples: {
    title: "Przykład",
    intro: "Pełne wywołanie z testów (przykładowe wejście) i to, co zwraca rozwiązanie wzorcowe (przykładowe wyjście). Liczby zaokrąglono do 6 cyfr znaczących.",
    input: "Przykładowe wejście",
    output: "Przykładowe wyjście",
  },
  run: "Uruchom",
  runTitle: "Uruchom jawne testy przykładowe",
  noVisibleTests: "To zadanie nie ma jawnych testów",
  submit: "Wyślij",
  submission: "Zgłoszenie",
  resetCode: "Przywróć kod startowy",
  runHelp: "Uruchom = testy jawne · Wyślij = testy jawne + ukryte",
  hint: "Podpowiedź {n}:",
  showHint: "Pokaż podpowiedź {n}/{total}",
  referenceSolution: "Rozwiązanie wzorcowe",
  solutionReadOnly: "Rozwiązanie wzorcowe (tylko do odczytu)",
  solutionWarning: "Obejrzenie rozwiązania kończy Twoją własną próbę. Pokazać je?",
  showSolution: "Pokaż rozwiązanie",
  showSolutionConfirm: "Pokaż rozwiązanie…",
  keepTrying: "Próbuję dalej",
  solutionUnlock: {
    one: "Rozwiązanie odblokuje się po zaliczeniu albo po {count} nieudanym zgłoszeniu ({fails}/{count}).",
    few: "Rozwiązanie odblokuje się po zaliczeniu albo po {count} nieudanych zgłoszeniach ({fails}/{count}).",
    many: "Rozwiązanie odblokuje się po zaliczeniu albo po {count} nieudanych zgłoszeniach ({fails}/{count}).",
    other: "Rozwiązanie odblokuje się po zaliczeniu albo po {count} nieudanego zgłoszenia ({fails}/{count}).",
  },
  grader: {
    loading: "Ładowanie środowiska Pythona (Pyodide + numpy, za pierwszym razem ok. 15 MB)…",
    running: "Uruchamianie Twojego kodu (limit 10 s)…",
    error: "Nie udało się załadować środowiska Pythona: {error}. Sprawdź połączenie i spróbuj ponownie.",
  },
  results: {
    timeout: "Przekroczono limit czasu",
    infra: "Nie udało się uruchomić: {error}",
    loadError: "Twój kod zgłosił błąd, zanim uruchomiły się testy",
    none: "Nie uruchomiono żadnych testów",
    passed: { one: "Zaliczono {passed}/{count} test", few: "Zaliczono {passed}/{count} testy", many: "Zaliczono {passed}/{count} testów", other: "Zaliczono {passed}/{count} testu" },
    hidden: "test ukryty {n}",
    output: "Wyjście (print)",
  },
};
export default messages;
