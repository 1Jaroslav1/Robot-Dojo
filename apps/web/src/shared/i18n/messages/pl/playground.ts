import type en from "../en/playground";
import type { Translation } from "../../types";

/** Polish strings for namespace "playground". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  title: "Piaskownica",
  intro: "Swobodne eksperymenty, bez pisania kodu. Każde laboratorium ma: {features}.",
  usedIn: "Używane w: {list}",
  unknownLab: "Nieznane laboratorium „{id}”.",
  loading: "Ładowanie: {title}…",
  loadFailed: "Nie udało się załadować: {title} ({error})",
  crashed: "Błąd w laboratorium {title}: {error}",
};
export default messages;
