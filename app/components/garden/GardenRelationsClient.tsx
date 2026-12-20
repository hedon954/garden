"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import {
  circled,
  labelFits,
  legendLine,
  placeMarks,
  relationKeyAction,
  RELATION_COMPACT_WIDTH,
  RELATION_LABEL_FONT_MIN,
  relationEdges,
  relationHeights,
  relationIndex,
  relationLayout,
  relationLines,
  type RelationEdge as Edge,
} from "../../../ui/garden/relations.mjs";
import { useUi, useUiLang } from "../UiLang";

export type PreparedRelationItem = {
  title: string;
  titleHtml: string;
  textHtml?: string;
};

export type PreparedRelationsProps = {
  title?: string;
  titleHtml?: string;
  captionHtml?: string;
  center?: unknown;
  links?: unknown;
  edges?: unknown;
  items: PreparedRelationItem[];
};

type Box = { x: number; y: number; w: number; h: number };
type Pt = { x: number; y: number };
type Drawn = { d: string; dashed: boolean; both: boolean; label: string; at: Pt };
type Placed = Drawn & { badge: number };

const center = (box: Box): Pt => ({ x: box.x + box.w / 2, y: box.y + box.h / 2 });

function edge(box: Box, to: Pt, gap = 6): Pt {
  const c = center(box);
  const dx = to.x - c.x;
  const dy = to.y - c.y;
  if (!dx && !dy) return c;
  const scale = Math.min(dx ? (box.w / 2 + gap) / Math.abs(dx) : Infinity, dy ? (box.h / 2 + gap) / Math.abs(dy) : Infinity);
  return { x: c.x + dx * scale, y: c.y + dy * scale };
}

let measureCanvas: HTMLCanvasElement | null = null;
function textWidth(text: string, font: string) {
  measureCanvas ??= document.createElement("canvas");
  const ctx = measureCanvas.getContext("2d");
  if (!ctx) return text.length * 7;
  ctx.font = font;
  return ctx.measureText(text).width;
}

function fitLines(el: HTMLElement, full: string, lines: number): string | null {
  const probe = el.cloneNode(false) as HTMLElement;
  probe.style.cssText = `display:block;-webkit-line-clamp:none;overflow:visible;position:absolute;visibility:hidden;left:0;top:0;width:${el.clientWidth}px`;
  el.parentElement?.appendChild(probe);
  const style = getComputedStyle(probe);
  const line = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.35;
  const fits = (text: string) => { probe.textContent = text; return probe.scrollHeight <= line * lines + 1 && probe.scrollWidth <= probe.clientWidth + 1; };
  let result: string | null = null;
  if (!fits(full)) {
    const parts = /\s/u.test(full.trim()) ? full.split(/(?<=\s)/u) : [...full];
    let lo = 0;
    let hi = parts.length - 1;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (fits(`${parts.slice(0, mid).join("").trimEnd()}\u2060…`)) lo = mid; else hi = mid - 1;
    }
    if (lo === 0 && parts.length > 1) {
      const chars = [...parts[0].trimEnd()];
      let c = chars.length;
      while (c > 1 && !fits(`${chars.slice(0, c).join("")}\u2060…`)) c -= 1;
      result = `${chars.slice(0, c).join("")}\u2060…`;
    } else result = `${parts.slice(0, Math.max(lo, 1)).join("").trimEnd()}\u2060…`;
  }
  probe.remove();
  return result;
}

function HtmlSpan({ html }: { html: string }) {
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Lean interactive relations ring; rich text is pre-rendered on the server. */
export function GardenRelationsClient({ props }: { props: PreparedRelationsProps }) {
  const t = useUi();
  const lang = useUiLang();
  const items = props.items.slice(0, 6);
  const titles = items.map((item) => item.title);
  const edges = relationEdges(props as Record<string, unknown>, titles);
  const lines = relationLines(edges, titles);
  const n = items.length;
  const centre = props.center == null ? -1 : relationIndex(props.center, titles);
  const layout = relationLayout(n, centre);
  const ringRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<Placed[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [clipped, setClipped] = useState<Record<number, [string | null, string | null]>>({});
  const fullText = useRef<{ key: string; text: [string, string][] } | null>(null);
  const base = useId().replace(/:/gu, "");
  const edgeKey = JSON.stringify({ edges, centre, n });

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    const { edges: parsed, centre: middle, n: count } = JSON.parse(edgeKey) as { edges: Edge[]; centre: number; n: number };
    let lastWidth = -1;
    const draw = () => {
      const width = ring.clientWidth;
      if (!width || width === lastWidth) return;
      lastWidth = width;
      const small = width < RELATION_COMPACT_WIDTH;
      const figure = ring.closest("figure");
      if (small) figure?.setAttribute("data-compact", "true");
      else figure?.removeAttribute("data-compact");
      setCompact(small);
      const { spots, outer } = relationLayout(count, middle, small);
      const nodes = [...ring.querySelectorAll<HTMLElement>(":scope > .g-rel-node")];
      nodes.forEach((node, i) => { node.style.left = `${spots[i].x}%`; node.style.width = `${spots[i].w}%`; });
      if (!fullText.current || fullText.current.key !== edgeKey) {
        fullText.current = { key: edgeKey, text: nodes.map((node) => [node.querySelector(".g-rel-t")?.textContent ?? "", node.querySelector(".g-rel-x")?.textContent ?? ""]) };
      }
      const cut: Record<number, [string | null, string | null]> = {};
      nodes.forEach((node, i) => {
        const pair: [string | null, string | null] = [null, null];
        (["g-rel-t", "g-rel-x"] as const).forEach((cls, k) => {
          const el = node.querySelector<HTMLElement>(`.${cls}`);
          const full = fullText.current?.text[i][k] ?? "";
          if (!el || !full || getComputedStyle(el).display === "none") return;
          pair[k] = fitLines(el, full, k === 0 ? 2 : small ? 2 : 3);
        });
        if (pair[0] !== null || pair[1] !== null) cut[i] = pair;
      });
      setClipped(cut);
      const minRy = small ? Math.max(90, width * 0.26) : Math.min(200, Math.max(120, width * 0.2)) * (middle >= 0 ? 1.25 : 1);
      const heights = nodes.map((node) => node.offsetHeight);
      const place = (ry: number) => {
        const { ys, height } = relationHeights(spots, heights, small ? 40 : 48, ry);
        nodes.forEach((node, i) => { node.style.top = `${ys[i]}px`; });
        ring.style.height = `${Math.ceil(height)}px`;
        const frame = ring.getBoundingClientRect();
        const boxes = nodes.map((node) => {
          const r = node.getBoundingClientRect();
          return { x: r.left - frame.left, y: r.top - frame.top, w: r.width, h: r.height };
        });
        return { frame, boxes };
      };
      const target = small ? 24 : 48;
      const shortest = (boxes: Box[]) => Math.min(Infinity, ...parsed.map((link) => {
        const a = edge(boxes[link.from], center(boxes[link.to]), link.both ? (small ? 7 : 8) : 6);
        const b = edge(boxes[link.to], center(boxes[link.from]), small ? 7 : 8);
        return Math.hypot(b.x - a.x, b.y - a.y);
      }));
      let ry = minRy;
      let { frame, boxes } = place(ry);
      for (let step = 0; step < 10; step += 1) {
        const short = shortest(boxes);
        if (short >= target) break;
        ry += Math.max(12, (target - short) * 1.5);
        ({ frame, boxes } = place(ry));
      }
      const hub = { x: frame.width / 2, y: frame.height / 2 };
      const pairKey = (l: Edge) => (l.from < l.to ? `${l.from}-${l.to}` : `${l.to}-${l.from}`);
      const pairCount = new Map<string, number>();
      const pairIndex = parsed.map((l) => { const k = pairKey(l); const i = pairCount.get(k) ?? 0; pairCount.set(k, i + 1); return i; });
      const geometry = parsed.map((link, index) => {
        const from = boxes[link.from];
        const to = boxes[link.to];
        const cf = center(from);
        const ct = center(to);
        const endGap = small ? 7 : 8;
        const gapStart = link.both ? endGap : 6;
        const rf = spots[link.from].ring;
        const rt = spots[link.to].ring;
        const neighbours = rf >= 0 && rt >= 0 && outer > 3 && (Math.abs(rf - rt) === 1 || Math.abs(rf - rt) === outer - 1);
        const total = pairCount.get(pairKey(link)) ?? 1;
        const mid = { x: (cf.x + ct.x) / 2, y: (cf.y + ct.y) / 2 };
        const span = Math.hypot(ct.x - cf.x, ct.y - cf.y) || 1;
        const lo = link.from < link.to ? cf : ct;
        const hi = link.from < link.to ? ct : cf;
        let nx = -(hi.y - lo.y) / span;
        let ny = (hi.x - lo.x) / span;
        let bow = 0;
        if (neighbours) {
          if (nx * (mid.x - hub.x) + ny * (mid.y - hub.y) < 0) { nx = -nx; ny = -ny; }
          bow = Math.min(small ? 22 : 40, span / 4);
        }
        if (total > 1) bow += (pairIndex[index] - (total - 1) / 2) * (small ? 30 : 40) * 2;
        if (!bow) {
          const a = edge(from, ct, gapStart);
          const b = edge(to, cf, endGap);
          const at = (k: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
          return { d: `M${a.x},${a.y} L${b.x},${b.y}`, a, b, at, link };
        }
        const c = { x: mid.x + nx * bow, y: mid.y + ny * bow };
        const a = edge(from, c, gapStart);
        const b = edge(to, c, endGap);
        const at = (k: number) => ({ x: (1 - k) ** 2 * a.x + 2 * (1 - k) * k * c.x + k ** 2 * b.x, y: (1 - k) ** 2 * a.y + 2 * (1 - k) * k * c.y + k ** 2 * b.y });
        return { d: `M${a.x},${a.y} Q${c.x},${c.y} ${b.x},${b.y}`, a, b, at, link };
      });
      const font = `500 ${RELATION_LABEL_FONT_MIN + 0.5}px ${getComputedStyle(ring).fontFamily}`;
      const marks = geometry.map((g) => {
        if (!g.link.label) return { a: g.a, b: g.b, at: g.at, w: 0, h: 0, badge: false };
        const s = { width: textWidth(g.link.label, font) + 12, height: 20 };
        return { a: g.a, b: g.b, at: g.at, w: s.width, h: s.height, badge: !labelFits(s, g.a, g.b, g.at(0.5), []) };
      });
      const spots2 = placeMarks(marks, boxes, { w: frame.width, h: frame.height });
      let badge = 0;
      setDrawn(geometry.map((g, i) => {
        const spot = spots2[i];
        const number = spot?.badge ? badge++ : -1;
        return { d: g.d, dashed: g.link.dashed, both: g.link.both, label: g.link.label, at: spot ?? g.at(0.5), badge: number };
      }));
      setSize({ w: frame.width, h: frame.height });
    };
    draw();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => draw());
    observer.observe(ring);
    return () => observer.disconnect();
  }, [edgeKey]);

  const label = props.title || t.relations;
  const legend = drawn.map((line, index) => ({ line, edge: edges[index] })).filter(({ line }) => line.badge >= 0);
  return (
    <figure
      className="g-rel"
      role="group"
      aria-label={label}
      data-compact={compact ? "true" : undefined}
      onKeyDown={(event) => {
        const action = relationKeyAction(event.key, open);
        if (!action.close) return;
        event.preventDefault();
        setOpen(null);
        if (action.focus !== null) ringRef.current?.querySelectorAll<HTMLElement>(":scope > .g-rel-node")[action.focus]?.focus();
      }}
    >
      {props.titleHtml ? <p className="g-rel-h"><HtmlSpan html={props.titleHtml} /></p> : null}
      <div className="g-rel-ring" ref={ringRef} data-n={n} data-center={layout.centre >= 0 ? "true" : undefined}>
        {items.map((item, index) => {
          const spot = layout.spots[index];
          return (
            <button
              type="button"
              className="g-rel-node"
              key={index}
              data-i={index + 1}
              data-center={index === layout.centre ? "true" : undefined}
              aria-expanded={open === index}
              aria-controls={`${base}-d`}
              tabIndex={0}
              onClick={() => setOpen(open === index ? null : index)}
              style={{ "--x": `${spot.x}%`, "--y": `${50 + spot.s * 38}%`, "--w": `${spot.w}%` } as CSSProperties}
            >
              <span className="g-rel-t">{clipped[index]?.[0] ?? <HtmlSpan html={item.titleHtml} />}</span>
              {item.textHtml ? <span className="g-rel-x">{clipped[index]?.[1] ?? <HtmlSpan html={item.textHtml} />}</span> : null}
              {lines[index].length ? (
                <span className="g-rel-out">
                  {lines[index].map((line, k) => (
                    <span key={k}>
                      {k ? " · " : null}
                      {line.mark} {line.to}{line.label ? ` ${line.label}` : ""}
                    </span>
                  ))}
                </span>
              ) : null}
            </button>
          );
        })}
        {size.w ? (
          <svg className="g-rel-svg" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true">
            <defs>
              <marker id={`${base}-a`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M1,1 L9,5 L1,9 Z" />
              </marker>
            </defs>
            {drawn.map((line, index) => (
              <path
                key={index}
                d={line.d}
                className={line.dashed ? "dash" : undefined}
                markerEnd={`url(#${base}-a)`}
                markerStart={line.both ? `url(#${base}-a)` : undefined}
              />
            ))}
          </svg>
        ) : null}
        {drawn.map((line, index) => line.label ? (
          <span
            key={`l${index}`}
            className={line.badge >= 0 ? "g-rel-label g-rel-badge" : "g-rel-label"}
            aria-hidden="true"
            style={{ left: `${line.at.x}px`, top: `${line.at.y}px` }}
          >{line.badge >= 0 ? circled(line.badge) : line.label}</span>
        ) : null)}
      </div>
      {open !== null ? (
        <div className="g-rel-detail" id={`${base}-d`} aria-live="polite">
          <span className="g-rel-detail-t"><HtmlSpan html={items[open].titleHtml} /></span>
          {items[open]?.textHtml ? <span className="g-rel-detail-x"><HtmlSpan html={items[open].textHtml!} /></span> : null}
        </div>
      ) : null}
      {legend.length ? (
        <ol className="g-rel-legend" aria-label={t.relationsLegend}>
          {legend.map(({ line, edge: e }) => <li key={line.badge}>{legendLine(line.badge, e, titles, lang === "en" ? "en" : "zh")}</li>)}
        </ol>
      ) : null}
      {props.captionHtml ? <figcaption><HtmlSpan html={props.captionHtml} /></figcaption> : null}
    </figure>
  );
}
