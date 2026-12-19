import type en from "../en/glossary";
import type { Translation } from "../../types";

/** Polish strings for namespace "glossary". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  title: "Słownik",
  intro: "Terminy z robotyki po angielsku, polsku i ukraińsku, z typowym symbolem, krótką definicją i lekcjami, w których występują.",
  empty: "Słownik jest w przygotowaniu.",
  search: "Szukaj terminów",
  placeholder: "np. jakobian, macierz, кватерніон",
  count: { one: "{count} termin", few: "{count} terminy", many: "{count} terminów", other: "{count} terminu" },
  symbol: "Symbol",
  definition: "Definicja",
  topics: "Lekcje",
  noMatches: "Brak pasujących terminów.",
};
export default messages;
