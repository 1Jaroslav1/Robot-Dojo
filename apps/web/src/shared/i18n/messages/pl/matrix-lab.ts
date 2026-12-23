import type en from "../en/matrix-lab";
import type { Translation } from "../../types";

/** Polish strings for namespace "matrix-lab". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  title: "Laboratorium macierzy",
  modes: {
    product: "Iloczyn AB",
    determinant: "Wyznacznik",
    inverse: "Macierz odwrotna i uwarunkowanie",
  },
  descriptions: {
    product: "Macierz przesuwa całą płaszczyznę. AB oznacza: najpierw B, potem A, więc jednostkowy kwadrat (przerywany) ląduje w innym miejscu niż przy BA. Obserwuj narożnik (1, 1): niebieski i pomarańczowy punkt spotkają się tylko wtedy, gdy macierze są przemienne.",
    determinant: "Jednostkowy kwadrat zamienia się w równoległobok rozpięty na kolumnach Ae₁ i Ae₂. Jego pole to |det A|. Znak mówi, czy płaszczyzna została odwrócona (kolor czerwony). Przy det A = 0 kwadrat zapada się w odcinek i nie da się go odtworzyć.",
    inverse: "A zamienia przerywany okrąg jednostkowy w elipsę, a A⁻¹ to cofa: punkt x trafia do y = Ax i z powrotem. Im bardziej płaska elipsa, tym większy współczynnik uwarunkowania κ i tym więcej cyfr traci odwracanie lub rozwiązywanie układu.",
  },
  groups: {
    a: "Macierz A",
    b: "Macierz B",
    x: "Punkt x",
  },
  readouts: {
    commutator: "‖AB − BA‖",
    detA: "det A",
    detB: "det B",
    detAB: "det(AB)",
    det: "det A",
    area: "Pole obrazu |det A|",
    cond: "Współczynnik uwarunkowania κ",
    digits: "Utracone cyfry, ok. log₁₀ κ",
  },
  hints: {
    commute: "Tu AB = BA: te macierze są przemienne. Spróbuj obrotu i rozciągnięcia jednej osi, aby to zepsuć.",
    collapsed: "det A = 0: kwadrat jest spłaszczony do odcinka (lub punktu). Informacja przepada, więc macierz odwrotna nie istnieje.",
    flipped: "det A < 0: orientacja jest odwrócona, jak przy odbiciu. Pole nadal wynosi |det A|.",
    singular: "det A = 0: A jest osobliwa i nie ma macierzy odwrotnej. Elipsa spłaszczyła się do odcinka.",
    illConditioned: "Elipsa jest prawie płaska: κ jest duże. Mały błąd w y zostaje wzmocniony w x nawet κ razy.",
  },
  sceneAria: {
    product: "Widok 2D płaszczyzny: przerywany kwadrat jednostkowy i jego obrazy przy AB (niebieski) oraz przy BA (pomarańczowy). Norma macierzy AB minus BA wynosi {commutator}.",
    determinant: "Widok 2D płaszczyzny: przerywany kwadrat jednostkowy i jego obraz, równoległobok rozpięty na kolumnach A. Wyznacznik wynosi {det}.",
    inverse: "Widok 2D płaszczyzny: przerywany okrąg jednostkowy, jego obraz przy A (elipsa), punkt x i jego obraz y = Ax. Wyznacznik wynosi {det}.",
  },
};
export default messages;
