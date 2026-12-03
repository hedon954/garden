export const EXPORT_BUTTON_CLASS = "g-compose-export";
export const DEFAULT_EXPORT_NAME = "garden-compose.png";
const FILE_SELECTOR = "[data-garden-file]";
const HEAD_SELECTOR = ".g-compose-head";

/** File name for a Compose PNG. Path characters are stripped. */
export function exportName(title) {
  const safe = String(title ?? "")
    .replace(/[\\/:*?"<>|]/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  return safe ? `${safe}.png` : DEFAULT_EXPORT_NAME;
}

function figureOf(node) {
  if (!node) return null;
  if (typeof node.matches === "function" && node.matches("figure.g-compose")) return node;
  return node.querySelector?.("figure.g-compose") ?? null;
}

/**
 * What a PNG click draws. File cards are not diagrams. The picture is the
 * compose body with the title row and export button removed, not the page figure.
 */
export function exportPlan(node) {
  const figure = figureOf(node);
  const body = figure?.querySelector?.(".g-compose-body");
  if (!figure || !body || typeof body.cloneNode !== "function") return { export: false };
  if (figure.matches?.('[data-frame="none"]')) return { export: false };
  if (figure.querySelector?.(FILE_SELECTOR)) return { export: false };
  const root = body.cloneNode(true);
  for (const head of [...(root.querySelectorAll?.(HEAD_SELECTOR) ?? [])]) head.remove();
  for (const button of [...(root.querySelectorAll?.(`button.${EXPORT_BUTTON_CLASS}`) ?? [])]) button.remove();
  return { export: true, root };
}
