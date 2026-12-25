/**
 * Shared Garden Mermaid renderer for the blog, Compose <Diagram />, and Typora.
 * Mermaid 13 draws with the built-in layered engine unless ELK is registered;
 * this module registers ELK once and falls back to layered if ELK cannot load.
 */

const LIGHT = {
  paper: "#faf9f5",
  well: "#f0eee6",
  ink: "#1b1a18",
  muted: "#6e6b64",
  rule: "#e2ded5",
  ruleStrong: "#d6d2c9",
  nodeBorder: "#cbc6bc",
};

const DARK = {
  paper: "#1f1e1d",
  well: "#272624",
  ink: "#eeece7",
  muted: "#a09b91",
  rule: "#3d3d3a",
  ruleStrong: "#4d4c48",
  nodeBorder: "#57554f",
};

const FONT =
  '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Noto Sans CJK SC", "Microsoft YaHei", "Segoe UI", system-ui, sans-serif';

let renderQueue = Promise.resolve();
let elkReady = null;

function tokens(dark) {
  return dark ? DARK : LIGHT;
}

function readToken(name, fallback) {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** Garden A1 paper-ink palette: paper nodes, warm-well clusters, muted lines. */
export function gardenMermaidTheme({ dark = false, fontFamily = "" } = {}) {
  const palette = tokens(dark);
  const paper = readToken("--paper", palette.paper);
  const well = readToken("--well", palette.well);
  const ink = readToken("--ink", palette.ink);
  const muted = readToken("--muted", palette.muted);
  const clusterBorder = palette.rule;
  const ruleStrong = readToken("--rule-strong", palette.ruleStrong);
  const nodeBorder = palette.nodeBorder;
  const font = fontFamily || readToken("--sans", FONT);
  return {
    darkMode: Boolean(dark),
    background: paper,
    primaryColor: paper,
    mainBkg: paper,
    primaryBorderColor: nodeBorder,
    nodeBorder,
    primaryTextColor: ink,
    textColor: ink,
    nodeTextColor: ink,
    lineColor: muted,
    arrowheadColor: muted,
    secondaryColor: well,
    tertiaryColor: well,
    clusterBkg: well,
    clusterBorder,
    titleColor: muted,
    edgeLabelBackground: paper,
    fontSize: "13.5px",
    fontFamily: font,
    dropShadow: "none",
    actorBkg: paper,
    actorBorder: nodeBorder,
    actorTextColor: ink,
    actorLineColor: muted,
    signalColor: muted,
    signalTextColor: ink,
    labelBoxBkgColor: well,
    labelBoxBorderColor: clusterBorder,
    labelTextColor: muted,
    loopTextColor: ink,
    noteBkgColor: well,
    noteBorderColor: ruleStrong,
    noteTextColor: ink,
    activationBkgColor: well,
    activationBorderColor: ruleStrong,
    sequenceNumberColor: paper,
  };
}

/** Strip decorative classDef/style so old posts stay on the Garden palette. */
export function prepareMermaidSource(source) {
  const text = String(source ?? "");
  if (/^\s*%%\s*garden-keep-style\b/mu.test(text)) return text;
  return text.replace(/^\s*classDef .*$/gmu, "").replace(/^\s*style .*$/gmu, "");
}

function addRoundRect(svg, className, radius) {
  const pattern = new RegExp(
    `(<g\\b[^>]*\\bclass="[^"]*\\b${className}\\b[^"]*"[^>]*>\\s*<rect\\b)([^>]*?)(/?)>`,
    "gu",
  );
  return svg.replace(pattern, (match, start, attrs, close) => {
    if (/\brx=/u.test(attrs)) return match;
    return `${start}${attrs} rx="${radius}" ry="${radius}"${close}>`;
  });
}

/** Round node/cluster boxes, drop remote @import, and give the SVG a natural size. */
export function polishMermaidSvg(svg) {
  let out = String(svg ?? "");
  out = out.replace(/@import[^;]+;/gu, "");
  out = addRoundRect(out, "node", 8);
  out = addRoundRect(out, "cluster", 10);
  out = addRoundRect(out, "actor", 8);
  out = out.replace(
    /(<g\b[^>]*\bclass="[^"]*\bedgeLabel\b[^"]*"[^>]*>\s*<rect\b[^>]*?\bstroke=")var\(--_l\)(")/gu,
    "$1var(--mermaid-edgeLabelBorder,var(--_nb))$2",
  );
  const viewBox = /\bviewBox="([^"]+)"/u.exec(out);
  if (viewBox) {
    const parts = viewBox[1].trim().split(/\s+/u).map(Number);
    const width = parts[2];
    const height = parts[3];
    if (width > 0 && height > 0) {
      out = out.replace(/<svg\b([^>]*)>/u, (_, attrs) => {
        let next = attrs;
        if (/\swidth="/u.test(next)) next = next.replace(/\swidth="[^"]*"/u, ` width="${width}"`);
        else next += ` width="${width}"`;
        if (/\sheight="/u.test(next)) next = next.replace(/\sheight="[^"]*"/u, ` height="${height}"`);
        else next += ` height="${height}"`;
        if (/\sstyle="/u.test(next)) {
          next = next.replace(/\sstyle="([^"]*)"/u, (__, style) => {
            const cleaned = style.replace(/max-width:\s*[^;]+;?/u, "").trim();
            return ` style="${cleaned}${cleaned && !cleaned.endsWith(";") ? ";" : ""}max-width:100%;height:auto;"`;
          });
        } else {
          next += ` style="max-width:100%;height:auto;"`;
        }
        return `<svg${next}>`;
      });
    }
  }
  return out;
}

const FLAT_NODE_SHAPES = new Set([undefined, "rect", "rounded"]);
const TITLE_CLEARANCE = 10;
const EDGE_CLEARANCE = 14;

function isVerticalDirection(dir) {
  return dir === "TB" || dir === "BT";
}

function effectiveGroupDirections(graph) {
  const byId = new Map(graph.groups.map((g) => [g.id, g]));
  const parentOf = new Map();
  for (const g of graph.groups) if (g.parent !== undefined) parentOf.set(g.id, g.parent);
  for (const n of graph.nodes) if (n.parent !== undefined) parentOf.set(n.id, n.parent);

  const isInside = (id, ancestor) => {
    for (let cur = id; cur !== undefined; cur = parentOf.get(cur)) {
      if (cur === ancestor) return true;
    }
    return false;
  };

  // Match @mermaid-js/layout-elk hierarchyHandling: a group lays out in its own
  // direction only when no edge crosses its border.
  const separate = new Set();
  for (const g of graph.groups) {
    if (!g.direction) continue;
    const crossed = graph.edges.some((e) => isInside(e.source, g.id) !== isInside(e.target, g.id));
    if (!crossed) separate.add(g.id);
  }

  const dirs = new Map();
  const resolve = (id) => {
    if (id === undefined) return graph.direction;
    if (dirs.has(id)) return dirs.get(id);
    const g = byId.get(id);
    const dir = separate.has(id) ? g.direction : resolve(g?.parent);
    dirs.set(id, dir);
    return dir;
  };
  for (const g of graph.groups) resolve(g.id);
  return dirs;
}

function groupDepth(g, byId) {
  let depth = 0;
  for (let cur = g.parent; cur !== undefined; cur = byId.get(cur)?.parent) depth += 1;
  return depth;
}

function widenVerticalGroupTitles(graph, result, savedTitles) {
  if (savedTitles.size === 0) return;
  const byId = new Map(graph.groups.map((g) => [g.id, g]));
  const children = new Map();
  for (const item of [...graph.nodes, ...graph.groups]) {
    if (item.parent === undefined) continue;
    const list = children.get(item.parent) ?? [];
    list.push(item.id);
    children.set(item.parent, list);
  }

  const ordered = [...graph.groups].sort((a, b) => groupDepth(b, byId) - groupDepth(a, byId));
  const widened = new Map();
  for (const g of ordered) {
    const r = result.groups.get(g.id);
    if (!r) continue;
    const title = savedTitles.get(g.id) ?? g.title;
    const { left, right } = g.padding;
    const need = (title?.width ?? 0) + left + right;
    let x0 = Math.min(r.x - r.width / 2, r.x - need / 2);
    let x1 = Math.max(r.x + r.width / 2, r.x + need / 2);
    for (const childId of children.get(g.id) ?? []) {
      const cr = result.groups.get(childId) ?? result.nodes.get(childId);
      if (!cr) continue;
      x0 = Math.min(x0, cr.x - cr.width / 2 - left);
      x1 = Math.max(x1, cr.x + cr.width / 2 + right);
    }
    const oldLeft = r.x - r.width / 2;
    const oldRight = r.x + r.width / 2;
    if (x0 < oldLeft - 0.01 || x1 > oldRight + 0.01) {
      widened.set(g.id, { oldLeft, oldRight, newLeft: x0, newRight: x1 });
      r.x = (x0 + x1) / 2;
      r.width = x1 - x0;
    }
    if (r.title && title?.width > 0) {
      if (g.titlePosition?.endsWith("left")) r.title.x = r.x - r.width / 2 + left + title.width / 2;
      else if (g.titlePosition?.endsWith("right")) r.title.x = r.x + r.width / 2 - right - title.width / 2;
      else r.title.x = r.x;
    }
  }
  if (widened.size === 0) return;

  for (const e of graph.edges) {
    const em = result.edges.get(e.id);
    if (!em || em.points.length < 2) continue;
    const fromW = widened.get(e.source);
    if (fromW) {
      const p = em.points[0];
      if (Math.abs(p.x - fromW.oldLeft) < 1) em.points.unshift({ x: fromW.newLeft, y: p.y, axis: "h" });
      else if (Math.abs(p.x - fromW.oldRight) < 1) em.points.unshift({ x: fromW.newRight, y: p.y, axis: "h" });
    }
    const toW = widened.get(e.target);
    if (toW) {
      const p = em.points[em.points.length - 1];
      if (Math.abs(p.x - toW.oldLeft) < 1) em.points.push({ x: toW.newLeft, y: p.y, axis: "h" });
      else if (Math.abs(p.x - toW.oldRight) < 1) em.points.push({ x: toW.newRight, y: p.y, axis: "h" });
    }
  }

  let minX = Infinity;
  let maxX = -Infinity;
  for (const r of [...result.nodes.values(), ...result.groups.values()]) {
    minX = Math.min(minX, r.x - r.width / 2);
    maxX = Math.max(maxX, r.x + r.width / 2);
  }
  for (const em of result.edges.values()) {
    for (const p of em.points) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
    }
  }
  const pad = graph.diagramPadding ?? 0;
  const dx = minX < pad ? pad - minX : 0;
  if (dx > 0) {
    for (const r of result.nodes.values()) r.x += dx;
    for (const r of result.groups.values()) {
      r.x += dx;
      if (r.title) r.title.x += dx;
    }
    for (const em of result.edges.values()) {
      for (const p of em.points) p.x += dx;
      if (em.label) em.label.x += dx;
      if (em.startLabel) em.startLabel.x += dx;
      if (em.endLabel) em.endLabel.x += dx;
    }
  }
  result.width = Math.max(result.width + dx, maxX + dx + pad);
}

function verticalHitsRect(x, y1, y2, box) {
  const lo = Math.min(y1, y2);
  const hi = Math.max(y1, y2);
  return x >= box.x1 && x <= box.x2 && hi > box.y1 && lo < box.y2;
}

function slideVerticalEdgesOffTitles(graph, result, savedTitles) {
  if (savedTitles.size === 0) return;
  const titles = [];
  for (const g of graph.groups) {
    const title = savedTitles.get(g.id) ?? g.title;
    const gr = result.groups.get(g.id);
    if (!title?.width || !title?.height || !gr?.title) continue;
    titles.push({
      x1: gr.title.x - title.width / 2,
      x2: gr.title.x + title.width / 2,
      y1: gr.title.y - title.height / 2,
      y2: gr.title.y + title.height / 2,
    });
  }
  if (titles.length === 0) return;

  const nodeShape = new Map(graph.nodes.map((n) => [n.id, n.shape]));
  const nodeBoxes = new Map();
  for (const n of graph.nodes) {
    const r = result.nodes.get(n.id);
    if (!r) continue;
    nodeBoxes.set(n.id, {
      x1: r.x - r.width / 2,
      x2: r.x + r.width / 2,
      y1: r.y - r.height / 2,
      y2: r.y + r.height / 2,
    });
  }

  for (const e of graph.edges) {
    const em = result.edges.get(e.id);
    if (!em || em.points.length < 2) continue;
    const pts = em.points;
    for (let i = 0; i < pts.length - 1; i += 1) {
      if (Math.abs(pts[i].x - pts[i + 1].x) > 0.5) continue;
      let first = i;
      let last = i + 1;
      while (first > 0 && Math.abs(pts[first - 1].x - pts[i].x) <= 0.5) first -= 1;
      while (last < pts.length - 1 && Math.abs(pts[last + 1].x - pts[i].x) <= 0.5) last += 1;
      i = last - 1;

      if (first > 0 && Math.abs(pts[first - 1].y - pts[first].y) > 0.5) continue;
      if (last < pts.length - 1 && Math.abs(pts[last + 1].y - pts[last].y) > 0.5) continue;

      const origX = pts[first].x;
      const y1 = pts[first].y;
      const y2 = pts[last].y;
      const hit = titles.find((t) => verticalHitsRect(origX, y1, y2, t));
      if (!hit) continue;

      const candidates = [hit.x2 + TITLE_CLEARANCE, hit.x1 - TITLE_CLEARANCE].sort(
        (a, b) => Math.abs(a - origX) - Math.abs(b - origX),
      );
      const edgeMargin = 8;
      for (const nx of candidates) {
        if (first === 0) {
          const sb = nodeBoxes.get(e.source);
          if (!sb || !FLAT_NODE_SHAPES.has(nodeShape.get(e.source)) || nx < sb.x1 + edgeMargin || nx > sb.x2 - edgeMargin) continue;
        }
        if (last === pts.length - 1) {
          const tb = nodeBoxes.get(e.target);
          if (!tb || !FLAT_NODE_SHAPES.has(nodeShape.get(e.target)) || nx < tb.x1 + edgeMargin || nx > tb.x2 - edgeMargin) continue;
        }
        let blocked = titles.some((t) => verticalHitsRect(nx, y1, y2, t));
        if (!blocked) {
          for (const [nid, nb] of nodeBoxes) {
            if (nid === e.source || nid === e.target) continue;
            if (verticalHitsRect(nx, y1, y2, nb)) {
              blocked = true;
              break;
            }
          }
        }
        if (!blocked) {
          const lo = Math.min(y1, y2);
          const hi = Math.max(y1, y2);
          for (const [otherId, other] of result.edges) {
            if (otherId === e.id) continue;
            for (let j = 0; j < other.points.length - 1; j += 1) {
              const oa = other.points[j];
              const ob = other.points[j + 1];
              if (Math.abs(oa.x - ob.x) <= 0.5 && Math.abs(oa.x - nx) < EDGE_CLEARANCE) {
                if (Math.max(oa.y, ob.y) > lo && Math.min(oa.y, ob.y) < hi) {
                  blocked = true;
                  break;
                }
              }
            }
            if (blocked) break;
          }
        }
        if (blocked) continue;
        for (let k = first; k <= last; k += 1) pts[k].x = nx;
        if (em.label && Math.abs(em.label.x - origX) < 1 && em.label.y >= Math.min(y1, y2) && em.label.y <= Math.max(y1, y2)) {
          em.label.x = nx;
        }
        break;
      }
    }
  }
}

/**
 * Work around an elkjs 0.12 GraphTransformer.transpose() bug on vertical (TB/BT)
 * compound graphs: elk.nodeSize.minimum is not transposed before
 * HierarchicalNodeResizingProcessor runs, so @mermaid-js/layout-elk's
 * `(titleWidth, 0)` minimum constraint inflates subgraph height instead of width.
 */
export function wrapElkLayouts(loaders) {
  return loaders.map((loader) => {
    if (loader.name !== "elk" && loader.name !== "elk.layered") return loader;
    return {
      ...loader,
      async loader() {
        const engine = await loader.loader();
        return (graph, ctx) => {
          const dirs = effectiveGroupDirections(graph);
          const savedTitles = new Map();
          const groups = graph.groups.map((g) => {
            if (isVerticalDirection(dirs.get(g.id)) && g.title?.width > 0) {
              savedTitles.set(g.id, g.title);
              return { ...g, title: { width: 0, height: g.title.height } };
            }
            return g;
          });
          const result = engine(savedTitles.size ? { ...graph, groups } : graph, ctx);
          widenVerticalGroupTitles(graph, result, savedTitles);
          slideVerticalEdgesOffTitles(graph, result, savedTitles);
          return result;
        };
      },
    };
  });
}

async function loadMermaid() {
  const mermaid = (await import("mermaid")).default;
  if (!elkReady) {
    elkReady = import("@mermaid-js/layout-elk")
      .then((mod) => {
        mermaid.registerLayoutLoaders(wrapElkLayouts(mod.default ?? mod.elkLayouts));
        return true;
      })
      .catch(() => false);
  }
  const elk = await elkReady;
  return { mermaid, elk };
}

function gardenConfig({ dark, fontFamily, elk }) {
  const themeVariables = gardenMermaidTheme({ dark, fontFamily });
  return {
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    layout: elk ? "elk" : "layered",
    fontFamily: themeVariables.fontFamily,
    themeVariables,
    flowchart: {
      wrappingWidth: 240,
      minNodeWidth: 96,
      nodeSpacing: 32,
      rankSpacing: 44,
      padding: 16,
      curve: "rounded",
    },
    state: { wrappingWidth: 240 },
    elk: elk
      ? { preset: "default", straightenEdges: true, orientFeedbackEdges: true, mergeEdges: false }
      : undefined,
  };
}

async function renderOnce(source, id, options) {
  const { mermaid, elk } = await loadMermaid();
  mermaid.initialize(gardenConfig({ ...options, elk }));
  try {
    return await mermaid.render(id, prepareMermaidSource(source));
  } catch (error) {
    if (!elk) throw error;
    mermaid.initialize(gardenConfig({ ...options, elk: false }));
    return mermaid.render(`${id}-layered`, prepareMermaidSource(source));
  }
}

/** Queue Mermaid renders: initialize() is global and cannot overlap. */
export function renderGardenMermaid(source, { id, dark = false, fontFamily = "" } = {}) {
  const renderId = id || `garden-mermaid-${Math.random().toString(36).slice(2, 10)}`;
  const task = renderQueue.then(async () => {
    const result = await renderOnce(source, renderId, { dark, fontFamily });
    return { ...result, svg: polishMermaidSvg(result.svg) };
  });
  renderQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}
