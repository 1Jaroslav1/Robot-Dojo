import type en from "../en/labkit";
import type { Translation } from "../../types";

/** Polish strings for namespace "labkit". Must have every key of the English file (checked by a unit test). */
const messages: Translation<typeof en> = {
  shell: {
    toolbar: "Pasek narzędzi: {title}",
    modes: "Tryby: {title}",
    controls: "Sterowanie",
    reset: "Resetuj",
    resetTitle: "Przywróć laboratorium do stanu początkowego",
    share: "Udostępnij",
    shareTitle: "Skopiuj link, który odtworzy dokładnie ten stan",
    seed: "Ziarno",
    seedAria: "Ziarno losowania",
    exportCsv: "Eksport CSV",
    exportCsvTitle: "Pobierz dane z wykresów jako CSV",
    showMath: "Pokaż matematykę",
    linkCopied: "Link skopiowany do schowka",
    copyBelow: "Skopiuj link poniżej",
    csvDownloaded: "Pobrano plik CSV",
    shareLink: "Link do udostępnienia",
  },
  controls: {
    value: "wartość",
  },
  plot: {
    plot: "Wykres",
    aria: "{title}: {series} ({y}) w funkcji {x}",
  },
  heatmap: {
    aria: "Mapa cieplna {value} w zależności od {x} i {y}, od {min} do {max}",
    marker: "; znacznik w punkcie {x}; {y}",
    pick: "Kliknij lub użyj strzałek, aby przesunąć znacznik.",
  },
  stub: "{title} ({variant}) — już wkrótce. Parametry:",
  matrix: "macierz",
  run: {
    play: "Start",
    pause: "Pauza",
    step: "Krok",
    pauseTitle: "Wstrzymaj symulację (spacja, gdy przycisk ma fokus)",
    resumeTitle: "Wznów symulację",
    stepTitle: "Wykonaj jeden krok fizyki",
  },
};
export default messages;
