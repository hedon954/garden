"use client";

import { useEffect, useId, useRef, useState } from "react";
import { asNumber, asString, expandChildren, propValue, registerComponents, RenderNodes, useRuntime } from "../runtime";
import type { Env, UiNode } from "../types";
import { codeLanguageLabel } from "../../garden/code-language.mjs";
import { renderGardenMermaid } from "../../garden/mermaid-render.mjs";
import { useRuntimeText } from "../lang";

function Image({ node, env }: { node: UiNode; env: Env }) {
  const runtime = useRuntime();
  const tx = useRuntimeText();
  const src = asString(propValue(runtime, node, "src", env));
  const alt = asString(propValue(runtime, node, "alt", env));
  const ratio = asString(propValue(runtime, node, "ratio", env));
  const hotspots = expandChildren(runtime, node.c, env).filter((item) => item.node.n === "Hotspot");
  const [selected, setSelected] = useState<number | null>(null);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const ratioMatch = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/u.exec(ratio);
  const current = selected !== null ? hotspots[selected] : null;
  return (
    <div className="garden-ui-image">
      <div className="garden-ui-image-stage" style={ratioMatch ? { aspectRatio: `${ratioMatch[1]} / ${ratioMatch[2]}` } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} />
        {hotspots.map((item, index) => {
          const x = Math.max(0, Math.min(1, asNumber(propValue(runtime, item.node, "x", item.env)) ?? 0));
          const y = Math.max(0, Math.min(1, asNumber(propValue(runtime, item.node, "y", item.env)) ?? 0));
          return (
            <button
              key={index}
              ref={(element) => {
                refs.current[index] = element;
              }}
              type="button"
              className="garden-ui-hotspot"
              style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
              aria-pressed={selected === index}
              aria-label={`${index + 1}. ${asString(propValue(runtime, item.node, "title", item.env))}`}
              onClick={() => setSelected(index)}
              onKeyDown={(event) => {
                if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                event.preventDefault();
                const next = (index + (event.key === "ArrowRight" ? 1 : -1) + hotspots.length) % hotspots.length;
                setSelected(next);
                refs.current[next]?.focus();
              }}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
      <div className="garden-ui-note" aria-live="polite">
        {current ? (
          <>
            <strong>{`${(selected ?? 0) + 1}. ${asString(propValue(runtime, current.node, "title", current.env))}`}</strong>
            <RenderNodes nodes={current.node.c} env={current.env} />
          </>
        ) : (
          <p>{tx.tapNumbers}</p>
        )}
      </div>
    </div>
  );
}

function parseHighlight(value: unknown) {
  const lines = new Set<number>();
  for (const part of String(value ?? "").split(",")) {
    const match = /^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/u.exec(part);
    if (!match) continue;
    const start = Number(match[1]);
    const end = Number(match[2] ?? match[1]);
    for (let line = start; line <= end && line - start < 200; line += 1) lines.add(line);
  }
  return lines;
}

function Code({ node, env }: { node: UiNode; env: Env }) {
  const runtime = useRuntime();
  const lang = asString(propValue(runtime, node, "lang", env));
  const code = asString(propValue(runtime, node, "code", env)).replace(/^\n/u, "");
  const highlight = parseHighlight(propValue(runtime, node, "highlight", env));
  return (
    <pre className="garden-ui-code" data-language={codeLanguageLabel(lang) || undefined}>
      <code>
        {code.split("\n").map((line, index) => (
          <span key={index} className="garden-ui-code-line" data-highlight={highlight.has(index + 1) ? "true" : undefined}>
            <span className="garden-ui-code-number" aria-hidden="true">{index + 1}</span>
            {line || " "}
            {"\n"}
          </span>
        ))}
      </code>
    </pre>
  );
}

function Diagram({ node, env }: { node: UiNode; env: Env }) {
  const runtime = useRuntime();
  const tx = useRuntimeText();
  const source = asString(propValue(runtime, node, "mermaid", env)).trim();
  const highlightValue = propValue(runtime, node, "highlight", env);
  const edgesValue = propValue(runtime, node, "edges", env);
  const highlight = (Array.isArray(highlightValue) ? highlightValue : []).map(String);
  const edges = (Array.isArray(edgesValue) ? edgesValue : []).map(String);
  const reactId = useId().replaceAll(":", "");
  const [svg, setSvg] = useState("");
  const [failed, setFailed] = useState(false);
  const [theme, setTheme] = useState("light");
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const host = canvasRef.current?.closest("[data-theme]") ?? document.documentElement;
      setTheme(host.getAttribute("data-theme") === "dark" ? "dark" : "light");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    renderGardenMermaid(source, { id: `garden-ui-mermaid-${reactId}-${theme}`, dark: theme === "dark" }).then(
      (result) => {
        if (!active) return;
        setSvg(result.svg);
        setFailed(false);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [source, reactId, theme]);

  const highlightKey = highlight.join("|");
  const edgesKey = edges.join("|");
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.querySelectorAll(".garden-ui-diagram-on").forEach((element) => element.classList.remove("garden-ui-diagram-on"));
    const clean = (value: string) => value.replace(/[^\w-]/gu, "");
    for (const id of highlightKey.split("|").map(clean).filter(Boolean)) {
      canvas.querySelectorAll(`[id*="-${id}-"], [id$="-${id}"], [data-id="${id}"]`).forEach((element) => {
        (element.closest(".node, .statediagram-state") ?? element).classList.add("garden-ui-diagram-on");
      });
    }
    for (const edge of edgesKey.split("|").filter(Boolean)) {
      const [from, to] = edge.split("->").map((part) => clean(part.trim()));
      if (!from || !to) continue;
      canvas
        .querySelectorAll(`[id*="L-${from}-${to}"], [id*="L_${from}_${to}"], [data-id*="${from}_${to}"]`)
        .forEach((element) => element.classList.add("garden-ui-diagram-on"));
    }
  }, [svg, highlightKey, edgesKey]);

  return (
    <div className="garden-ui-diagram">
      {failed ? <p className="garden-ui-error-inline">{tx.mermaidFailed}</p> : null}
      {failed ? <pre className="garden-ui-code"><code>{source}</code></pre> : null}
      {!svg && !failed ? <p className="garden-ui-note">{tx.drawing}</p> : null}
      <div ref={canvasRef} className="garden-ui-diagram-canvas" dangerouslySetInnerHTML={{ __html: svg }} />
      {highlight.length ? <p className="garden-ui-sr-only" aria-live="polite">{tx.highlighted(highlight)}</p> : null}
    </div>
  );
}

registerComponents({ Image, Code, Diagram });
