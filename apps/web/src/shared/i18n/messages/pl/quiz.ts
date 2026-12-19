import type en from "../en/quiz";
import type { Translation } from "../../types";

/** Polish strings for namespace "quiz". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  true: "Prawda",
  false: "Fałsz",
  check: "Sprawdź",
  checkAgain: "Sprawdź ponownie",
  correct: "Dobrze",
  notQuite: "Niezupełnie, spróbuj jeszcze raz",
  showAnswer: "Pokaż odpowiedź",
  answerLabel: "Odpowiedź:",
  answerField: "Odpowiedź",
  alsoAccepted: "akceptowane również: {list}",
  done: "zaliczone",
  beingWritten: "To pytanie jest jeszcze w przygotowaniu.",
  widgetUnavailable: "Widżet nie jest tu dostępny.",
  current: "Bieżąca wartość {output}:",
  codeFor: "Kod do: {prompt}",
  loadingPython: "Ładowanie Pythona…",
  running: "Uruchamianie…",
  runTests: "Uruchom testy",
  allTestsPassed: "Wszystkie testy zaliczone.",
  feedback: {
    "no-answer": "To pytanie nie ma jeszcze odpowiedzi.",
    "enter-number": "Wpisz liczbę w każde pole (np. 0,707, sqrt(2)/2, pi/4, 90°).",
    "publish-output": "Poruszaj widżetem, aby pojawiła się wartość {output}.",
  },
  quickCheckComingSoon: "Szybki sprawdzian do tego tematu jest w przygotowaniu.",
};
export default messages;
