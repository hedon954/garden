export const TYPORA_LIVE_CONTROLS =
  "input, button, select, textarea, a, summary, label, iframe, [role='button'], [role='slider'], [role='tab'], [role='switch'], [role='checkbox'], [role='radio'], [role='option'], [tabindex]:not([tabindex='-1'])";

export function isGardenDiagramLang(lang) {
  const name = String(lang ?? "").toLowerCase().trim();
  return name === "garden" || name.startsWith("garden compose");
}

export function isMermaidDiagramLang(lang) {
  return String(lang ?? "").toLowerCase().trim() === "mermaid";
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

/** Resolve the full fence info string (including `#id` suffixes like `garden compose #fig-four-parts`). */
export function resolveDiagramFenceLang({ cid, editor, fence = null } = {}) {
  const nodeLang = cid && typeof editor?.getNode === "function" ? editor.getNode(cid)?.get?.("lang") : "";
  if (typeof nodeLang === "string" && nodeLang.trim()) return nodeLang;
  const attrLang = typeof fence?.getAttribute === "function" ? fence.getAttribute("lang") : "";
  if (typeof attrLang === "string" && attrLang.trim()) return attrLang;
  const cm = cid && typeof editor?.fences?.getCm === "function" ? editor.fences.getCm(cid) : null;
  const mode = typeof cm?.getOption === "function" ? cm.getOption("mode") : "";
  return typeof mode === "string" ? mode : "";
}

/** Read fence source from live CodeMirror when mounted, falling back to Typora's node model. */
export function resolveDiagramFenceSource({ cid, editor, fence = null } = {}) {
  const cmFromDom = typeof fence?.querySelector === "function" ? fence.querySelector(".CodeMirror")?.CodeMirror : null;
  const cm = cmFromDom || (cid && typeof editor?.fences?.getCm === "function" ? editor.fences.getCm(cid) : null);
  const cmVal = typeof cm?.getValue === "function" ? cm.getValue() : null;
  if (typeof cmVal === "string") return cmVal;
  const nodeVal = cid && typeof editor?.getNode === "function" ? editor.getNode(cid)?.get?.("text") : null;
  return typeof nodeVal === "string" ? nodeVal : "";
}

/**
 * Intercept both `Diagrams.isDiagramType` and `diagrams.updateDiagram` so fenced blocks with
 * `#id` info strings (e.g. `garden compose #fig-four-parts`) render instead of stalling on
 * `Painting Diagram...` when typora-community-plugin does exact-string Map lookup.
 */
export function patchDiagramRenderer({ editor, renderFence, renderMermaidFence = null, findFence = null }) {
  const diagrams = editor?.diagrams;
  if (!diagrams) return () => {};
  const restores = [];

  const ctor = diagrams.constructor;
  const prevIsDiagram = ctor?.isDiagramType;
  if (ctor && typeof prevIsDiagram === "function" && !prevIsDiagram.garden) {
    const nextIsDiagram = function gardenDiagram(lang) {
      if (isGardenDiagramLang(lang)) return true;
      return prevIsDiagram.call(this, lang);
    };
    nextIsDiagram.garden = true;
    try {
      ctor.isDiagramType = nextIsDiagram;
      restores.push(() => {
        try {
          if (ctor.isDiagramType === nextIsDiagram) ctor.isDiagramType = prevIsDiagram;
        } catch {
          // Ignore read-only teardown.
        }
      });
    } catch {
      // Fall back to exact registered modes if host property is non-writable.
    }
  }

  const prevUpdate = diagrams.updateDiagram;
  if (typeof prevUpdate === "function" && !prevUpdate.garden) {
    const nextUpdate = function gardenUpdateDiagram(cid, ...rest) {
      const fence = typeof findFence === "function" ? findFence(cid) : null;
      const lang = resolveDiagramFenceLang({ cid, editor, fence });
      if (isGardenDiagramLang(lang)) {
        return renderFence(cid);
      }
      if (isMermaidDiagramLang(lang) && typeof renderMermaidFence === "function") {
        return renderMermaidFence(cid, () => prevUpdate.call(this, cid, ...rest));
      }
      return prevUpdate.call(this, cid, ...rest);
    };
    nextUpdate.garden = true;
    try {
      diagrams.updateDiagram = nextUpdate;
      restores.push(() => {
        try {
          if (diagrams.updateDiagram === nextUpdate) diagrams.updateDiagram = prevUpdate;
        } catch {
          // Ignore read-only teardown.
        }
      });
    } catch {
      // Ignore non-writable method.
    }
  }

  return () => {
    for (const restore of restores) restore();
  };
}

/**
 * Replace any Typora-owned `.md-diagram-panel` with a fresh Garden-owned panel.
 * Detaching the old panel from `document.body` makes Typora's already-queued or
 * in-flight native `mermaidAPI.render(..., oldPreview)` fail its
 * `document.body.contains(oldPreview)` check and abort silently without writing
 * stale SVGs or error banners.
 */
export function claimMermaidDiagramPanel(fence, createPanel) {
  if (!fence || typeof fence.querySelector !== "function") return null;
  const existing = fence.querySelector(".md-diagram-panel");
  if (existing?.dataset?.gardenMermaid === "1") return existing;
  const fresh = createPanel();
  if (fresh?.dataset) fresh.dataset.gardenMermaid = "1";
  if (existing && typeof existing.replaceWith === "function") {
    existing.replaceWith(fresh);
  } else {
    if (existing && typeof existing.remove === "function") existing.remove();
    if (typeof fence.append === "function") fence.append(fresh);
  }
  return fresh;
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

function findNonFenceNeighborCid(fence) {
  for (const dir of ["nextElementSibling", "previousElementSibling"]) {
    let cur = fence?.[dir] ?? null;
    for (let steps = 0; cur && steps < 6; steps += 1) {
      const cid = typeof cur.getAttribute === "function" ? cur.getAttribute("cid") : null;
      const isFence = Boolean(cur.classList?.contains?.("md-fences"));
      if (cid && !isFence) return cid;
      cur = cur[dir] ?? null;
    }
  }
  return null;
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
  const neighborCid = findNonFenceNeighborCid(fence);
  if (neighborCid && typeof editor?.refocus === "function") {
    editor.refocus(neighborCid);
  } else if (editor && editor.focusCid === cid) {
    editor.focusCid = null;
  }
  fence.classList.remove("md-focus");
  if (fence.style && fence.style.marginBottom) fence.style.marginBottom = "";
  return true;
}
