"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toPng } from "html-to-image";
import { EXPORT_BUTTON_CLASS, exportName } from "../../ui/garden/compose-export.mjs";
import { ui, type UiLang } from "../lib/i18n";

async function downloadFigure(figure: HTMLElement) {
  const filter = (node: HTMLElement) =>
    !(node instanceof HTMLButtonElement && node.classList.contains(EXPORT_BUTTON_CLASS));
  const paper = getComputedStyle(figure).getPropertyValue("--paper").trim() || "#faf9f5";
  const dataUrl = await toPng(figure, { pixelRatio: 2, cacheBust: true, filter, backgroundColor: paper });
  const link = figure.ownerDocument.createElement("a");
  link.href = dataUrl;
  link.download = exportName(
    figure.getAttribute("aria-label") ||
      figure.querySelector(".g-compose-title, .g-compose-h")?.textContent,
  );
  link.rel = "noopener";
  figure.ownerDocument.body.append(link);
  link.click();
  link.remove();
}

function paintButtons(root: ParentNode, lang: UiLang) {
  const t = ui(lang);
  for (const figure of root.querySelectorAll<HTMLElement>("figure.g-compose")) {
    if (figure.querySelector(`button.${EXPORT_BUTTON_CLASS}`)) continue;
    const button = figure.ownerDocument.createElement("button");
    button.type = "button";
    button.className = EXPORT_BUTTON_CLASS;
    button.textContent = t.exportPng;
    button.setAttribute("aria-label", t.exportPngAria);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      void downloadFigure(figure).catch(() => {});
    });
    const head = figure.querySelector(".g-compose-head");
    (head ?? figure).append(button);
  }
}

export function ComposeExport({ lang }: { lang?: UiLang }) {
  const pathname = usePathname();
  useEffect(() => {
    paintButtons(document, lang ?? "zh");
    const observer = new MutationObserver(() => paintButtons(document, lang ?? "zh"));
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [lang, pathname]);
  return null;
}
