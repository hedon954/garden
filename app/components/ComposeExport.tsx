"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toPng } from "html-to-image";
import { EXPORT_BUTTON_CLASS, exportName, exportPlan } from "../../ui/garden/compose-export.mjs";
import { ui, type UiLang } from "../lib/i18n";

function contentWidth(figure: HTMLElement) {
  const style = getComputedStyle(figure);
  const pad = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
  return Math.max(1, Math.round(figure.clientWidth - pad));
}

async function downloadFigure(figure: HTMLElement) {
  const plan = exportPlan(figure);
  if (!plan.export) return;
  const doc = figure.ownerDocument;
  const sheet = doc.createElement("div");
  sheet.className = "g-compose-export-sheet";
  sheet.append(plan.root);
  const style = getComputedStyle(figure);
  const paper = style.getPropertyValue("--paper").trim() || "#faf9f5";
  sheet.style.width = `${contentWidth(figure)}px`;
  sheet.style.position = "fixed";
  sheet.style.left = "-10000px";
  sheet.style.top = "0";
  doc.body.append(sheet);
  try {
    const width = Math.ceil(sheet.scrollWidth);
    const height = Math.ceil(sheet.scrollHeight);
    const dataUrl = await toPng(sheet, {
      width,
      height,
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: paper,
      style: { position: "static", left: "0", top: "0", margin: "0", overflow: "visible", transform: "none" },
    });
    const link = doc.createElement("a");
    link.href = dataUrl;
    link.download = exportName(
      figure.getAttribute("aria-label") ||
        figure.querySelector(".g-compose-title, .g-compose-h")?.textContent,
    );
    link.rel = "noopener";
    doc.body.append(link);
    link.click();
    link.remove();
  } finally {
    sheet.remove();
  }
}

function exportHead(figure: HTMLElement) {
  const existing = figure.querySelector<HTMLElement>(".g-compose-head");
  if (existing) return existing;
  const body = figure.querySelector<HTMLElement>(".g-compose-body");
  const head = figure.ownerDocument.createElement("header");
  head.className = "g-compose-head";
  head.setAttribute("data-export-head", "");
  (body ?? figure).prepend(head);
  return head;
}

function paintButtons(root: ParentNode, lang: UiLang) {
  const t = ui(lang);
  for (const figure of root.querySelectorAll<HTMLElement>("figure.g-compose")) {
    const existing = figure.querySelector<HTMLButtonElement>(`button.${EXPORT_BUTTON_CLASS}`);
    if (!exportPlan(figure).export) {
      existing?.remove();
      figure.querySelector("header.g-compose-head[data-export-head]")?.remove();
      continue;
    }
    if (existing) continue;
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
    exportHead(figure).append(button);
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
