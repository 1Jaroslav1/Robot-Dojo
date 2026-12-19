/** UI strings, namespace "labkit" (English is the source; keys are nested objects). */
const messages = {
  shell: {
    toolbar: "{title} toolbar",
    modes: "{title} modes",
    controls: "Controls",
    reset: "Reset",
    resetTitle: "Reset the lab to its starting state",
    share: "Share",
    shareTitle: "Copy a link that restores this exact state",
    seed: "Seed",
    seedAria: "Random seed",
    exportCsv: "Export CSV",
    exportCsvTitle: "Download the plotted data as CSV",
    showMath: "Show the math",
    linkCopied: "Link copied to clipboard",
    copyBelow: "Copy the link below",
    csvDownloaded: "CSV downloaded",
    shareLink: "Share link",
  },
  controls: {
    value: "value",
  },
  plot: {
    plot: "Plot",
    aria: "{title}: {series} ({y}) against {x}",
  },
  heatmap: {
    aria: "Heatmap of {value} over {x} and {y}, from {min} to {max}",
    marker: "; marker at {x}, {y}",
    pick: "Click or use arrow keys to move the marker.",
  },
  stub: "{title} ({variant}) — coming soon. Params:",
  matrix: "matrix",
  run: {
    play: "Play",
    pause: "Pause",
    step: "Step",
    pauseTitle: "Pause the simulation (Space while focused)",
    resumeTitle: "Resume the simulation",
    stepTitle: "Advance one physics step",
  },
} as const;
export default messages;
