export const EXPORT_BUTTON_CLASS = "g-compose-export";
export const DEFAULT_EXPORT_NAME = "garden-compose.png";

/** File name for a Compose PNG. Path characters are stripped. */
export function exportName(title) {
  const safe = String(title ?? "")
    .replace(/[\\/:*?"<>|]/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  return safe ? `${safe}.png` : DEFAULT_EXPORT_NAME;
}

/**
 * Clone of the figure that will be drawn. Export buttons are not part of the
 * picture. Callers pass a real Element; this does not create a document.
 */
export function exportRoot(node) {
  if (!node) return null;
  const figure =
    typeof node.matches === "function" && node.matches("figure.g-compose")
      ? node
      : node.querySelector?.("figure.g-compose");
  if (!figure || typeof figure.cloneNode !== "function") return null;
  const copy = figure.cloneNode(true);
  for (const button of copy.querySelectorAll?.(`button.${EXPORT_BUTTON_CLASS}`) ?? []) {
    button.remove();
  }
  return copy;
}
