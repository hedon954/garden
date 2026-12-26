"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { renderGardenMermaid } from "../../ui/garden/mermaid-render.mjs";
import { useUi } from "./UiLang";

const COPY_ICON = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5" />
    <path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
  </svg>
);

const loadToPng = () => import("html-to-image").then((mod) => mod.toPng);

function writeClipboardText(text: string) {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  return new Promise<void>((resolve, reject) => {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try {
      if (document.execCommand("copy")) resolve();
      else reject(new Error("copy"));
    } catch (error) {
      reject(error);
    } finally {
      area.remove();
    }
  });
}

async function mermaidPngBlob(figure: HTMLElement) {
  const target = figure.querySelector<HTMLElement>(".g-mermaid-out");
  if (!target) throw new Error("missing mermaid");
  const paper = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#faf9f5";
  const toPng = await loadToPng();
  const dataUrl = await toPng(target, {
    pixelRatio: 2,
    cacheBust: true,
    backgroundColor: paper,
  });
  const response = await fetch(dataUrl);
  return response.blob();
}

async function writeClipboardPng(figure: HTMLElement) {
  const blob = await mermaidPngBlob(figure);
  if (navigator.clipboard?.write && window.isSecureContext && typeof ClipboardItem === "function") {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "mermaid.png";
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

function MermaidCopyMenu({ source, figure }: { source: string; figure: RefObject<HTMLElement | null> }) {
  const t = useUi();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef(0);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const markCopied = () => {
    setDone(true);
    setOpen(false);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1500);
  };

  return (
    <div className="g-mermaid-copy" ref={rootRef}>
      <button
        type="button"
        className={`ux-btn ux-copy${done ? " ux-done" : ""}`}
        aria-label={done ? t.copied : t.copyMermaid}
        title={done ? t.copied : t.copyMermaid}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        {done ? t.copied : COPY_ICON}
      </button>
      {open ? (
        <div className="g-mermaid-copy-menu" id={menuId} role="menu" aria-label={t.copyMermaid}>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              void writeClipboardText(source).then(markCopied).catch(() => setOpen(false));
            }}
          >
            {t.copyMermaidCode}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const node = figure.current;
              if (!node) return;
              void writeClipboardPng(node).then(markCopied).catch(() => setOpen(false));
            }}
          >
            {t.copyMermaidPng}
          </button>
        </div>
      ) : null}
      <span className="ux-live" aria-live="polite">{done ? t.copiedLive : ""}</span>
    </div>
  );
}

export function MermaidDiagram({ source }: { source: string }) {
  const reactId = useId();
  const figureRef = useRef<HTMLElement>(null);
  const [svg, setSvg] = useState("");
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const sync = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const draw = async () => {
      setSvg("");
      try {
        const id = `mermaid-${reactId.replaceAll(":", "")}-${theme}`;
        const result = await renderGardenMermaid(source, { id, dark: theme === "dark" });
        if (active) setSvg(result.svg);
      } catch {
        if (active) setSvg("");
      }
    };
    void draw();
    return () => {
      active = false;
    };
  }, [reactId, source, theme]);

  return (
    <figure
      ref={figureRef}
      className={`g-mermaid mermaid-block language-mermaid${svg ? " ok" : ""}`}
      data-g="mermaid"
      data-mermaid-theme="a2"
    >
      {svg ? <MermaidCopyMenu source={source} figure={figureRef} /> : null}
      {svg ? <div className="g-mermaid-out mermaid-svg" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
      <pre className="code mermaid-src">
        <code>{source}</code>
      </pre>
    </figure>
  );
}
