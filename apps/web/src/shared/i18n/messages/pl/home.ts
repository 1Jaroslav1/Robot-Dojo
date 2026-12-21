import type en from "../en/home";
import type { Translation } from "../../types";

/** Polish strings for namespace "home". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  headline: "Ucz się robotyki, eksperymentując z robotami, które sam budujesz",
  intro: "Rotacje, kinematyka, dynamika i sterowanie – z symulacjami na żywo, zadaniami w Pythonie ocenianymi automatycznie w przeglądarce, testami modułowymi i powtórkami w odstępach. Bez instalacji; konto jest opcjonalne.",
  startDiagnostic: "Zacznij od testu diagnostycznego",
  browse: "Przeglądaj: {subject}",
  browseCourse: "Przeglądaj kurs",
  heroLabel: "Laboratorium manipulatora na żywo: przeciągaj i obracaj ramię o sześciu osiach",
  cards: {
    learn: { title: "Nauka", text: "Moduły → tematy, a w każdym widżet, szybki sprawdzian i cztery zadania o rosnącym poziomie trudności." },
    playground: {
      title: "Piaskownica",
      text: {
        one: "{count} laboratorium: układy odniesienia, manipulatory, dynamika, sterowanie, roboty kroczące i drony.",
        few: "{count} laboratoria: układy odniesienia, manipulatory, dynamika, sterowanie, roboty kroczące i drony.",
        many: "{count} laboratoriów: układy odniesienia, manipulatory, dynamika, sterowanie, roboty kroczące i drony.",
        other: "{count} laboratorium: układy odniesienia, manipulatory, dynamika, sterowanie, roboty kroczące i drony.",
      },
    },
    interview: { title: "Rozmowa rekrutacyjna", text: "Baza pytań oznaczonych jako junior, mid i senior, z trybem ćwiczeń." },
  },
  tipBefore: "Wskazówka: naciśnij",
  tipAfter: "– przejdziesz do dowolnej lekcji.",
};
export default messages;
