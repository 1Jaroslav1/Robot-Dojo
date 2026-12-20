import type en from "../en/common";
import type { Translation } from "../../types";

/** Polish strings for namespace "common". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  siteDescription: "Ucz się robotyki, eksperymentując z robotami, które sam budujesz.",
  footer: "Robot Dojo · nauka robotyki przez eksperymenty · bez logowania postępy zostają w tej przeglądarce",
  breadcrumb: "Ścieżka nawigacji",
  comingSoon: "Wkrótce.",
  language: { label: "Język", switchTo: "Przełącz na: {language}" },
  redirect: { open: "Otwórz Robot Dojo – {language}" },
  notFound: { title: "Nie znaleziono strony", home: "Wróć na stronę główną" },
  levels: { beginner: "początkujący", mid: "średniozaawansowany", senior: "zaawansowany" },
  levelNotRated: "poziom jeszcze nieokreślony",
  notTranslated: {
    lesson: "Jeszcze nieprzetłumaczone: tekst tej lekcji jest na razie dostępny tylko po angielsku.",
    statement: "Ta treść nie jest jeszcze przetłumaczona; wyświetlamy wersję angielską.",
  },
  progressSummary: "{percent} · ukończone tematy {done}/{total}",
  theme: { toDark: "Włącz motyw ciemny", toLight: "Włącz motyw jasny", toggle: "Przełącz motyw" },
};
export default messages;
