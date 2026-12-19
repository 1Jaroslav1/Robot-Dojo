export const OPEN_PALETTE_EVENT = "rd:open-palette";
export function openPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}
