/** UI strings, namespace "privacy" (Polish). */
import type en from "../en/privacy";
import type { Translation } from "../../types";

const messages: Translation<typeof en> = {
  title: "Prywatność",
  intro: "Z całego kursu można korzystać bez konta. Wtedy postępy zostają w przeglądarce i nie są do nas wysyłane.",
  dataHeading: "Co przechowuje konto",
  data: "Adres e-mail, dane logowania obsługiwane przez Google Firebase (hasło jest przechowywane tylko jako skrót) oraz postępy: odpowiedzi, wyniki testów i kod napisany w zadaniach.",
  whyHeading: "Po co",
  why: "Tylko po to, by zalogować i pokazać postępy na różnych urządzeniach. Bez reklam i analityki danych z konta.",
  whereHeading: "Gdzie",
  where: "Dane przetwarza dla nas Google Firebase (Authentication i Cloud Firestore). Przeglądarka przechowuje też token logowania i kopię postępów.",
  deleteHeading: "Usuwanie danych",
  delete: "Otwórz Konto i wybierz „Usuń konto”. Usuwa to konto i zapisane postępy. „Wyzeruj postępy” na stronie postępów usuwa postępy, ale zostawia konto.",
  contact: "Pytania: {email}",
};
export default messages;
