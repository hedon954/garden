"use client";

import { createElement, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { GardenChoice, GardenList, GardenRelations } from "./patterns";

const ATTR: Record<string, string> = {
  class: "className",
  for: "htmlFor",
  tabindex: "tabIndex",
  readonly: "readOnly",
  maxlength: "maxLength",
  colspan: "colSpan",
  rowspan: "rowSpan",
};

function cssName(name: string) {
  return name.startsWith("--") ? name : name.replace(/-([a-z])/gu, (_, letter: string) => letter.toUpperCase());
}

function styleOf(value: string): CSSProperties {
  const style: Record<string, string> = {};
  for (const part of value.split(";")) {
    const split = part.indexOf(":");
    if (split < 0) continue;
    const key = part.slice(0, split).trim();
    const next = part.slice(split + 1).trim();
    if (key && next) style[cssName(key)] = next;
  }
  return style;
}

function readFeature(payload: string) {
  try {
    const block = JSON.parse(decodeURIComponent(payload)) as { name?: string; props?: Record<string, unknown> };
    return block?.name ? block : null;
  } catch {
    return null;
  }
}

function SceneFeature({ payload, fallback }: { payload: string; fallback: string }) {
  const block = readFeature(payload);
  const props = block?.props ?? {};
  switch (block?.name) {
    case "list":
      return <GardenList props={props} />;
    case "choice":
      return <GardenChoice props={props} />;
    case "relations":
      return <GardenRelations props={props} />;
    default:
      return <span dangerouslySetInnerHTML={{ __html: fallback }} />;
  }
}

function renderDom(node: Node, key: string): ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
  if (!(node instanceof Element)) return null;
  if (node.tagName.toLowerCase() === "garden-block") {
    return <SceneFeature key={key} payload={node.getAttribute("data-payload") ?? ""} fallback={node.innerHTML} />;
  }
  const props: Record<string, unknown> = { key };
  for (const attr of node.attributes) {
    if (attr.name === "style") props.style = styleOf(attr.value);
    else props[ATTR[attr.name] ?? attr.name] = attr.value;
  }
  return createElement(
    node.tagName.toLowerCase(),
    props,
    [...node.childNodes].map((child, index) => renderDom(child, `${key}.${index}`)),
  );
}

/** Reader Play scenes arrive as server HTML. Hydrate the nested feature blocks without the Compose parser. */
export function PlayScene({ html }: { html: string }) {
  const [tree, setTree] = useState<ReactNode>(null);
  useLayoutEffect(() => {
    if (!html || typeof DOMParser === "undefined") return;
    const doc = new DOMParser().parseFromString(html, "text/html");
    setTree([...doc.body.childNodes].map((node, index) => renderDom(node, String(index))));
  }, [html]);
  if (!tree) {
    return <div className="g-compose-host" data-scene-fallback="read-only" dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <div className="g-compose-host">{tree}</div>;
}
