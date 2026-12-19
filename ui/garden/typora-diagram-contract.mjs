export const TYPORA_LIVE_CONTROLS =
  "input, button, select, textarea, a, summary, label, iframe, [role='button'], [role='slider'], [role='tab'], [role='switch'], [role='checkbox'], [role='radio'], [role='option'], [tabindex]:not([tabindex='-1'])";

export function isGardenDiagramLang(lang) {
  const name = String(lang ?? "").toLowerCase().trim();
  return name === "garden" || name.startsWith("garden compose");
}

/**
 * Clicking interactive widgets INSIDE the preview root operates them instead of revealing source.
 * Ancestors outside `root` (such as Typora's `#write[tabindex="-1"]`) must never suppress preview clicks.
 */
export function shouldOpenSourceOnClick(target, { root = null, selector = TYPORA_LIVE_CONTROLS } = {}) {
  if (!target || typeof target.closest !== "function") return false;
  const hit = target.closest(selector);
  if (!hit) return true;
  if (root && typeof root.contains === "function") return !root.contains(hit);
  return false;
}

/** Ensure a Typora fence element carries Mermaid-equivalent diagram classes and no stale bottom gap. */
export function upgradeGardenFenceElement(fence) {
  if (!fence || !fence.classList) return false;
  const lang = typeof fence.getAttribute === "function" ? fence.getAttribute("lang") : "";
  if (!isGardenDiagramLang(lang)) return false;
  fence.classList.add("md-diagram", "md-fences-advanced", "garden-typora-fence");
  if (fence.style && fence.style.marginBottom) fence.style.marginBottom = "";
  return true;
}

/**
 * Reveal a Garden fence's CodeMirror source through Typora's own refocus() lifecycle
 * so clicking outside later always fires losefocus and collapses back to preview-only.
 */
export function focusGardenFence({ fence, editor }) {
  if (!fence || !fence.classList) return false;
  fence.classList.add("md-diagram", "md-fences-advanced", "garden-typora-fence");
  const cid = typeof fence.getAttribute === "function" ? fence.getAttribute("cid") : null;
  const cmFromEditor = cid && editor?.fences?.getCm ? editor.fences.getCm(cid) : null;
  const cmEl = typeof fence.querySelector === "function" ? fence.querySelector(".CodeMirror") : null;
  const cm = cmFromEditor || cmEl?.CodeMirror || null;
  if (cid && typeof editor?.refocus === "function") {
    editor.refocus(cid);
  }
  fence.classList.add("md-focus");
  if (fence.style && fence.style.marginBottom) fence.style.marginBottom = "";
  cm?.refresh?.();
  cm?.focus?.();
  return Boolean(cm || cid);
}

/** Collapse an open Garden fence back to preview-only and sync Typora's focus state. */
export function collapseGardenFence({ fence, editor }) {
  if (!fence || !fence.classList) return false;
  const cid = typeof fence.getAttribute === "function" ? fence.getAttribute("cid") : null;
  if (cid && typeof editor?.fences?.syncToNode === "function") {
    editor.fences.syncToNode(cid);
  }
  const cmEl = typeof fence.querySelector === "function" ? fence.querySelector(".CodeMirror") : null;
  const cm = cmEl?.CodeMirror || (cid && editor?.fences?.getCm ? editor.fences.getCm(cid) : null);
  const input = typeof cm?.getInputField === "function" ? cm.getInputField() : null;
  input?.blur?.();
  fence.classList.remove("md-focus");
  if (fence.style && fence.style.marginBottom) fence.style.marginBottom = "";
  if (editor && editor.focusCid === cid) editor.focusCid = null;
  return true;
}
