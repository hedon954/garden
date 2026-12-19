/**
 * ChatGPT-shaped DIL play surface for `garden compose`.
 *
 * Authors write Markdown + lowercase tags + {@body} / {expr} / {#if} / {#each}.
 * This module lowers that document to the existing Ui IR so leaf components
 * (Slider, Chart, …) and the whitelist expression interpreter stay in place.
 * PascalCase is an internal compile target, not the author language.
 *
 */

import { parse as parseYaml, stringify } from "yaml";
import { parse as parseJs, parseExpressionAt, tokenizer } from "acorn";
import { CATALOG_TAGS } from "./markup.mjs";
import { COMPONENTS } from "../core/catalog.mjs";
import { analyzeExpr, createBudget, evaluate, pruneExpr } from "../core/expr.mjs";
import { mapNativeScenes } from "./scenes.mjs";
import { replaceSvgIslands, stripComposeIslands } from "../garden/svg-content.mjs";

const DIL_BODY_RE = /\{@body\b/u;
const DIL_IF_RE = /\{#if\b/u;
const DIL_EACH_RE = /\{#each\b/u;

/** Lowercase play-only tags. Do NOT list diagram tags (stack/card/badge/…) — those would steal static compose fences. */
const CORE_PLAY_TAG_RE =
  /<\/?(?:slider|button|choice|segmented-control|toggle|stat|chart|pie|pie-chart|meter|checklist|stepper|sandbox)\b/iu;

const TAG_MAP = {
  slider: "Slider",
  button: "Button",
  choice: "Choice",
  "segmented-control": "Choice",
  toggle: "Toggle",
  stat: "Stat",
  chart: "Chart",
  pie: "Pie",
  "pie-chart": "Pie",
  stack: "Stack",
  columns: "Columns",
  card: "Card",
  meter: "Meter",
  badge: "Badge",
  table: "Table",
  caption: "Caption",
  cite: "Cite",
  checklist: "Checklist",
  stepper: "Stepper",
  line: "Line",
  area: "Area",
  bar: "Bar",
  slice: "Slice",
  divider: "Divider",
  sandbox: "Sandbox",
};

const DECLARATIONS = new Set(["State", "Let", "If", "Each", "Content", "Svg", "Scene"]);
for (const name of Object.keys(COMPONENTS)) {
  if (!DECLARATIONS.has(name)) {
    const tag=name.replace(/([a-z0-9])([A-Z])/gu,"$1-$2").toLowerCase();
    TAG_MAP[tag] ??= name;
  }
}

const PLAY_TAG_RE = new RegExp(`</?(?:${Object.keys(TAG_MAP).filter(tag=>!CATALOG_TAGS.includes(tag)).join("|")})\\b`, "iu");
export const AUTHOR_PLAY_TAGS = Object.freeze({...TAG_MAP});
const MATH_FNS = [
  "abs", "min", "max", "floor", "ceil", "round", "trunc", "sqrt", "cbrt",
  "pow", "exp", "log", "log2", "log10", "sin", "cos", "tan", "atan2",
];

export function looksLikeDilPlay(body) {
  const text = mapNativeScenes(stripComposeIslands(body), () => "");
  return DIL_BODY_RE.test(text) || DIL_IF_RE.test(text) || DIL_EACH_RE.test(text) || CORE_PLAY_TAG_RE.test(text) || PLAY_TAG_RE.test(text);
}

export function looksLikePlayCompose(body) {
  const {yamlText}=splitHeader(body);
  return /^\s*(?:---\s*)?(?:id|caption|intent|frame)\s*:/u.test(yamlText)||looksLikeDilPlay(body);
}

function rewriteExpr(expr) {
  const source = String(expr).trim();
  try {
    const tokens = [...tokenizer(source, { ecmaVersion: "latest" })];
    const edits = [];
    for (let i = 0; i < tokens.length - 2; i++) {
      const [owner, dot, name] = tokens.slice(i, i + 3);
      if (owner.type.label === "name" && owner.value === "Math" && dot.type.label === "." && MATH_FNS.includes(name.value)) {
        edits.push([owner.start, name.start]);
      }
    }
    return edits.reverse().reduce((value, [start, end]) => value.slice(0, start) + value.slice(end), source);
  } catch {
    return source; // The compiler supplies the author-facing expression diagnostic.
  }
}

// Find complete expressions, rather than matching innermost braces inside a
// quoted Code/Sandbox payload. Acorn's lexer preserves nested template literals.
function mapExpressions(source, transform) {
  let out = "";
  let position = 0;
  while (position < source.length) {
    const start = source.indexOf("{", position);
    if (start < 0) return out + source.slice(position);
    out += source.slice(position, start);
    let depth = 0;
    let closing;
    try {
      for (const token of tokenizer(source.slice(start), { ecmaVersion: "latest" })) {
        if (token.type.label === "{" || token.type.label === "${") depth++;
        if (token.type.label === "}" && --depth === 0) {
          closing = start + token.start;
          break;
        }
      }
    } catch { /* Leave malformed input intact for the compiler diagnostic. */ }
    if (closing === undefined) return out + source.slice(start);
    out += `{${transform(source.slice(start + 1, closing))}}`;
    position = closing + 1;
  }
  return out;
}

function protectExpressionLiterals(expr, literals) {
  const source = rewriteExpr(expr);
  try {
    const root = parseExpressionAt(source, 0, { ecmaVersion: "latest" });
    const edits = [];
    function visit(node) {
      if (!node || typeof node !== "object") return;
      if (node.type === "TemplateLiteral" || (node.type === "Literal" && typeof node.value === "string")) {
        const token = `GARDENDILLITERAL${literals.length}END`;
        literals.push({ token: JSON.stringify(token), source: source.slice(node.start, node.end) });
        edits.push([node.start, node.end, JSON.stringify(token)]);
        return;
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach(visit);
        else if (value && typeof value === "object") visit(value);
      }
    }
    visit(root);
    return edits.sort((a, b) => b[0] - a[0]).reduce((value, [start, end, text]) => value.slice(0, start) + text + value.slice(end), source);
  } catch {
    return source;
  }
}

function splitHeader(raw) {
  const lines = String(raw ?? "").replace(/\r\n?/gu, "\n").split("\n");
  const sep = lines.findIndex((line, index) => index > 0 && /^---\s*$/u.test(line));
  if (sep < 0) return { yamlText: "", tree: lines.join("\n") };
  const head = lines.slice(0, sep).join("\n");
  // Only treat head as "not YAML" when DIL/markup starts a line. Prose in intent
  // may mention `{@body}` mid-sentence without being a real body statement.
  if (
    /(?:^|\n)\s*<\/?[A-Za-z]/m.test(head) ||
    /(?:^|\n)\s*\{@body\b/m.test(head) ||
    /(?:^|\n)\s*\{#(?:if|each)\b/m.test(head)
  ) {
    return { yamlText: "", tree: lines.join("\n") };
  }
  return { yamlText: head, tree: lines.slice(sep + 1).join("\n") };
}

/**
 * Pull ChatGPT `{@body …}` statements. Supports:
 *   const [name, setName] = DIL.useState(init)
 *   const name = expr
 */
function extractBodyBlocks(source) {
  const blocks = [];
  const text = String(source ?? "");
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf("{@body", i);
    if (start < 0) break;
    let j = start + 6;
    while (j < text.length && /\s/u.test(text[j])) j += 1;
    let depth = 1;
    let k = j;
    while (k < text.length) {
      const ch = text[k];
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        depth -= 1;
        if (depth === 0) break;
      } else if (ch === '"' || ch === "'" || ch === "`") {
        const quote = ch;
        k += 1;
        while (k < text.length) {
          if (text[k] === "\\") { k += 2; continue; }
          if (text[k] === quote) break;
          k += 1;
        }
      }
      k += 1;
    }
    if (depth !== 0) {
      blocks.push({ full: text.slice(start), raw: text.slice(j), error: "未闭合的 {@body}" });
      break;
    }
    blocks.push({ full: text.slice(start, k + 1), raw: text.slice(j, k) });
    i = k + 1;
  }
  return blocks;
}

function parseBodyBlockStatements(raw, state, lets, errors) {
  let program;
  try {
    program = parseJs(raw, { ecmaVersion: "latest" });
  } catch {
    errors.push(`不支持的 {@body}：${raw.slice(0, 80)}`);
    return;
  }
  for (const stmt of program.body) {
    if (stmt.type === "EmptyStatement") continue;
    if (stmt.type !== "VariableDeclaration" || (stmt.kind !== "const" && stmt.kind !== "let")) {
      errors.push(`不支持的 {@body}：${raw.slice(stmt.start, stmt.end).slice(0, 80)}`);
      continue;
    }
    for (const decl of stmt.declarations) {
      const init = decl.init;
      if (
        decl.id.type === "ArrayPattern" &&
        decl.id.elements.length >= 1 &&
        decl.id.elements[0]?.type === "Identifier" &&
        init?.type === "CallExpression" &&
        init.callee.type === "MemberExpression" &&
        !init.callee.computed &&
        init.callee.object.type === "Identifier" &&
        init.callee.object.name === "DIL" &&
        init.callee.property.type === "Identifier" &&
        init.callee.property.name === "useState" &&
        init.arguments.length >= 1
      ) {
        const arg0 = init.arguments[0];
        state[decl.id.elements[0].name] = rewriteExpr(raw.slice(arg0.start, arg0.end));
        continue;
      }
      if (decl.id.type === "Identifier" && init) {
        lets.push({ name: decl.id.name, expr: rewriteExpr(raw.slice(init.start, init.end)) });
        continue;
      }
      errors.push(`不支持的 {@body}：${raw.slice(decl.start, decl.end).slice(0, 80)}`);
    }
  }
}

function parseBodies(source) {
  const state = {};
  const lets = [];
  const errors = [];
  let cleaned = source;
  const replacements = [];
  for (const match of extractBodyBlocks(source)) {
    if (match.error) {
      errors.push(match.error);
      replacements.push(match.full);
      continue;
    }
    parseBodyBlockStatements(match.raw.trim(), state, lets, errors);
    replacements.push(match.full);
  }
  for (const chunk of replacements) cleaned = cleaned.replace(chunk, "");
  return { state, lets, errors, rest: cleaned };
}

/**
 * Plain Markdown / text inside {#if}/{#each} must become a painted leaf.
 * If the body already has a component tag, leave it alone; otherwise wrap in Caption
 * (always visible in the play runtime) so derived copy cannot silently vanish.
 */
function wrapFlowBody(body) {
  const text = String(body ?? "");
  if (!text.trim()) return text;
  if (/<[A-Za-z][\w-]*/u.test(text) || /GARDENCONTENTISLAND\d+END/u.test(text)) return text;
  // Preserve leading/trailing newlines for readability in lowered source.
  const lead = text.match(/^\s*/u)?.[0] ?? "";
  const trail = text.match(/\s*$/u)?.[0] ?? "";
  const inner = text.trim();
  return `${lead}<Caption>${inner}</Caption>${trail}`;
}

function expandControl(source) {
  let text = source;
  text = text.replace(
    /\{#each\s+([^]+?)\s+as\s+([A-Za-z_]\w*)(?:\s*,\s*([A-Za-z_]\w*))?\s*\}([\s\S]*?)\{\/each\}/gu,
    (_, list, asName, indexName, body) => {
      const index = indexName ? ` index="${indexName}"` : "";
      return `<Each of={${rewriteExpr(list)}} as="${asName}"${index}>${wrapFlowBody(body)}</Each>`;
    },
  );

  for (let pass = 0; pass < 20; pass += 1) {
    const next = text.replace(/\{#if\s+([^}]+)\}([\s\S]*?)\{\/if\}/gu, (_, cond, inner) => {
      const elseIfRe = /\{:else\s+if\s+([^}]+)\}/gu;
      const elseRe = /\{:else\}/u;
      const markers = [];
      let m;
      while ((m = elseIfRe.exec(inner))) {
        markers.push({ kind: "elseif", cond: m[1], index: m.index, end: m.index + m[0].length });
      }
      const elseMatch = elseRe.exec(inner);
      if (elseMatch) markers.push({ kind: "else", index: elseMatch.index, end: elseMatch.index + elseMatch[0].length });
      markers.sort((a, b) => a.index - b.index);

      const conditions = [{ cond: rewriteExpr(cond), start: 0 }];
      for (const marker of markers) {
        conditions[conditions.length - 1].end = marker.index;
        if (marker.kind === "elseif") conditions.push({ cond: rewriteExpr(marker.cond), start: marker.end });
        else conditions.push({ cond: null, start: marker.end });
      }
      conditions[conditions.length - 1].end = inner.length;

      const parts = [];
      const priorConds = [];
      for (const piece of conditions) {
        const body = inner.slice(piece.start, piece.end);
        const negated = priorConds.map((prev) => `!(${prev})`);
        if (piece.cond == null) {
          const guard = negated.length ? negated.join(" && ") : "false";
          parts.push(`<If test={${guard}}>${wrapFlowBody(body)}</If>`);
        } else {
          const guard = negated.length ? `${negated.join(" && ")} && (${piece.cond})` : piece.cond;
          parts.push(`<If test={${guard}}>${wrapFlowBody(body)}</If>`);
          priorConds.push(piece.cond);
        }
      }
      return parts.join("\n");
    });
    if (next === text) break;
    text = next;
  }
  return text;
}

function rewriteTags(source) {
  const literals = [];
  const masked = mapExpressions(source, expr => protectExpressionLiterals(expr, literals));
  const lowered = rewriteTagsUnmasked(masked);
  return literals.reduce((value, literal) => value.replaceAll(literal.token, literal.source), lowered);
}

function rewriteTagsUnmasked(source) {
  let text = source;

  text = text.replace(/<slider\b([^>]*)\/?\s*>/giu, (_full, attrs) => {
    let next = attrs;
    const valueBind = /\bvalue=\{\s*([A-Za-z_]\w*)\s*\}/u.exec(next);
    const onChange = /\bonChange=\{\s*set([A-Za-z_]\w*)\s*\}/u.exec(next);
    if (valueBind && !/\bbind=/u.test(next)) {
      next = next.replace(valueBind[0], `bind="${valueBind[1]}"`);
    }
    if (onChange) next = next.replace(onChange[0], "");
    // Self-closing preserved if original ended with /
    const self = /\/\s*$/u.test(attrs) ? " /" : "";
    return `<Slider${next.replace(/\/\s*$/u, "")}${self}>`;
  });
  text = text.replace(/<\/slider>/giu, "</Slider>");

  text = text.replace(/<(segmented-control|choice)\b([^>]*)\/?\s*>/giu, (_full, _name, attrs) => {
    let next = attrs;
    const valueBind = /\bvalue=\{\s*([A-Za-z_]\w*)\s*\}/u.exec(next);
    const onChange = /\bonChange=\{\s*set([A-Za-z_]\w*)\s*\}/u.exec(next);
    if (valueBind && !/\bbind=/u.test(next)) {
      next = next.replace(valueBind[0], `bind="${valueBind[1]}"`);
    }
    if (onChange) next = next.replace(onChange[0], "");
    const self = /\/\s*$/u.test(attrs) ? " /" : "";
    return `<Choice${next.replace(/\/\s*$/u, "")}${self}>`;
  });
  text = text.replace(/<\/(?:segmented-control|choice)>/giu, "</Choice>");

  text = text.replace(/<pie-chart\b/giu, "<Pie");
  text = text.replace(/<\/pie-chart>/giu, "</Pie>");

  // ChatGPT: onClick={setName(expr)} / onClick={setName} → Ui Button set={{ name: expr }}
  text = text.replace(/<button\b([^>]*)>([\s\S]*?)<\/button>/giu, (_full, attrs, body) => {
    let next = attrs;
    const call = /\bonClick=\{\s*set([A-Za-z_]\w*)\s*\(([^)]*)\)\s*\}/u.exec(next);
    const bare = /\bonClick=\{\s*set([A-Za-z_]\w*)\s*\}/u.exec(next);
    if (call) {
      const name = call[1][0].toLowerCase() + call[1].slice(1);
      const value = call[2].trim() === "" ? "true" : rewriteExpr(call[2]);
      next = next.replace(call[0], ` set={{ ${name}: ${value} }}`);
    } else if (bare) {
      const name = bare[1][0].toLowerCase() + bare[1].slice(1);
      next = next.replace(bare[0], ` set={{ ${name}: true }}`);
    }
    if (/\breset\b/u.test(next) === false && /\bonClick=\{\s*reset\s*\}/u.test(attrs)) {
      next = attrs.replace(/\bonClick=\{\s*reset\s*\}/u, " reset");
    }
    return `<Button${next}>${body}</Button>`;
  });
  text = text.replace(/<button\b([^>]*)\/\s*>/giu, (_full, attrs) => `<Button${attrs} />`);

  for (const [from, to] of Object.entries(TAG_MAP)) {
    if (from === "slider" || from === "choice" || from === "segmented-control" || from === "pie-chart" || from === "button") continue;
    text = text.replace(new RegExp(`<${from}\\b`, "giu"), `<${to}`);
    text = text.replace(new RegExp(`</${from}>`, "giu"), `</${to}>`);
  }

  // <Pie slices={[{label, value}, ...]} /> → <Pie><Slice …/></Pie> (after tag rename)
  text = text.replace(/<Pie\b([^>]*?)\bslices=\{(\[[\s\S]*?\])\}([^>]*)\/\s*>/gu, (_full, pre, arrSrc, post) => {
    try {
      const expr = pruneExpr(parseExpressionAt(arrSrc, 0, { ecmaVersion: "latest" }));
      if (analyzeExpr(expr).problems.length) return _full;
      const items = evaluate(expr, () => ({ found: false, value: undefined }), createBudget(2000));
      if (!Array.isArray(items)) return _full;
      const kids = items.map((item) => {
        const label = item?.label ?? item?.name ?? "";
        const value = item?.value ?? item?.v ?? 0;
        return `<Slice label={${JSON.stringify(String(label))}} value={${Number(value)}} />`;
      }).join("\n  ");
      return `<Pie${pre}${post}>\n  ${kids}\n</Pie>`;
    } catch {
      return _full;
    }
  });


  return text;
}

function emitDecls(state, lets) {
  const lines = [];
  const entries = Object.entries(state);
  if (entries.length) {
    lines.push(`<State ${entries.map(([name, init]) => `${name}={${init}}`).join(" ")} />`);
  }
  for (const item of lets) {
    lines.push(`<Let ${item.name}={${item.expr}} />`);
  }
  return lines.join("\n");
}

function buildUiSource(headerProps, children) {
  const header = {
    id: headerProps.id || "compose-play",
    caption: headerProps.caption ?? "",
    intent: headerProps.intent ?? "",
    ...(headerProps.expect ? { expect: headerProps.expect } : {}),
    ...(headerProps.frame ? { frame: headerProps.frame } : {}),
  };
  const yaml = stringify(header);
  return {
    ok: true,
    error: null,
    source: `---\n${yaml}---\n${children}`,
    dil: true,
  };
}

function svgIslandSourceExpr(source) {
  const src = String(source ?? "");
  let tpl = "";
  let pos = 0;
  let inTag = false;
  let quote = "";
  let hasExpr = false;
  let rawBefore = "";

  const pushLiteral = (ch) => {
    rawBefore += ch;
    if (ch === "\\" || ch === "`") tpl += `\\${ch}`;
    else if (ch === "$" && src[pos + 1] === "{") tpl += "\\$";
    else tpl += ch;
  };

  while (pos < src.length) {
    if (!inTag && src.startsWith("<!--", pos)) {
      const end = src.indexOf("-->", pos + 4);
      const stop = end < 0 ? src.length : end + 3;
      while (pos < stop) { pushLiteral(src[pos]); pos += 1; }
      continue;
    }
    const ch = src[pos];
    if (ch === "{") {
      let depth = 0;
      let closing;
      try {
        for (const token of tokenizer(src.slice(pos), { ecmaVersion: "latest" })) {
          if (token.type.label === "{" || token.type.label === "${") depth += 1;
          if (token.type.label === "}" && --depth === 0) {
            closing = pos + token.start;
            break;
          }
        }
      } catch { /* fall through to literal brace */ }
      if (closing !== undefined) {
        const expr = rewriteExpr(src.slice(pos + 1, closing));
        if (expr) {
          hasExpr = true;
          if (inTag && !quote && /=\s*$/u.test(rawBefore)) {
            tpl += `"\${${expr}}"`;
          } else {
            tpl += `\${${expr}}`;
          }
          rawBefore = "";
          pos = closing + 1;
          continue;
        }
      }
    }
    if (inTag) {
      if (quote) { if (ch === quote) quote = ""; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === ">") inTag = false;
    } else if (ch === "<") {
      inTag = true;
      quote = "";
    }
    pushLiteral(ch);
    pos += 1;
  }
  return hasExpr ? `\`${tpl}\`` : JSON.stringify(src);
}

function parseSandboxAttrs(raw) {
  const attrs = {};
  const re = /([A-Za-z][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gu;
  let m;
  while ((m = re.exec(String(raw ?? "")))) attrs[m[1]] = m[2] ?? m[3] ?? "";
  return attrs;
}

function maskSandboxBlocks(source, islands) {
  return String(source ?? "").replace(/<sandbox\b([^>]*)>([\s\S]*?)<\/sandbox\s*>/giu, (whole, attrRaw, inner) => {
    if (/\/\s*$/u.test(attrRaw)) return whole;
    const attrs = parseSandboxAttrs(attrRaw);
    let rest = inner;
    const take = (tags) => {
      for (const tag of tags) {
        const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}\\s*>`, "iu");
        const match = re.exec(rest);
        if (match) {
          rest = rest.slice(0, match.index) + rest.slice(match.index + match[0].length);
          return match[1].replace(/^\r?\n/u, "").replace(/\s+$/u, "");
        }
      }
      return null;
    };
    const html = take(["template", "html"]);
    const css = take(["style", "css"]);
    const js = take(["script", "js"]);
    const fallback = take(["fallback"]);
    const resolvedHtml = html !== null ? html : rest.trim();
    const parts = [];
    if (attrs.title) parts.push(`title={${JSON.stringify(attrs.title)}}`);
    if (attrs.preset) parts.push(`preset={${JSON.stringify(attrs.preset)}}`);
    parts.push(`html={${JSON.stringify(resolvedHtml)}}`);
    if (css !== null) parts.push(`css={${JSON.stringify(css)}}`);
    if (js !== null) parts.push(`js={${JSON.stringify(js)}}`);
    if (fallback !== null) parts.push(`fallback={${JSON.stringify(fallback)}}`);
    const token = `GARDENCONTENTISLAND${islands.length}END`;
    islands.push({ token, props: parts.join(" "), component: "Sandbox" });
    return token;
  });
}

/** Lower a DIL play body to the `ui` fence source compileUiBlock expects. */
export function dilToUiSource({ id, props = {}, body = "" }) {
  const { tree } = splitHeader(String(body ?? ""));
  const headerProps = { ...props, id: id || props.id || "compose-play" };
  const islands = [];
  let masked = maskSandboxBlocks(tree, islands);
  masked = masked.replace(/<(markdown|html)\s*>([\s\S]*?)<\/\1\s*>/giu, (_whole, tag, source) => {
    const token = `GARDENCONTENTISLAND${islands.length}END`;
    const isHtml = tag.toLowerCase() === "html";
    islands.push({ token, props: `source={${JSON.stringify(source)}}${isHtml ? ' format="html"' : ""}`, component: "Content" });
    return token;
  });
  masked = replaceSvgIslands(masked, (source) => {
    const token = `GARDENCONTENTISLAND${islands.length}END`;
    islands.push({ token, props: `source={${svgIslandSourceExpr(source)}}`, component: "Svg" });
    return token;
  });
  masked = mapNativeScenes(masked, source => {
    const token = `GARDENCONTENTISLAND${islands.length}END`;
    islands.push({ token, props: `source={${JSON.stringify(source)}}`, component: "Scene" });
    return token;
  });
  const { state, lets, errors, rest } = parseBodies(masked);
  if (errors.length) {
    return { ok: false, error: errors[0], source: null, dil: true };
  }
  const children = [emitDecls(state, lets), rewriteTags(expandControl(rest))]
    .filter((part) => String(part).trim())
    .join("\n\n");
  const restored = islands.reduce((value, island) => value.replace(island.token, () => `<${island.component} ${island.props} />`), children);
  return buildUiSource(headerProps, restored);
}

/**
 * Parse a compose play fence into the block shape garden parse expects.
 */
export function parsePlayCompose(header, body) {
  const raw = String(body ?? "");
  const { yamlText, tree } = splitHeader(raw);

  let props = {};
  let error = null;
  if (yamlText.trim()) {
    try {
      const parsed = parseYaml(yamlText);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        error = { code: "garden-yaml", message: "YAML 必须是一组键值，或条目列表。" };
      } else props = parsed;
    } catch (err) {
      error = {
        code: "garden-yaml",
        message: `YAML 解析失败：${err instanceof Error ? err.message : "解析失败"}`,
      };
    }
  }
  if (header.id && props.id == null) props.id = header.id;
  const allowed = new Set(["id", "caption", "intent", "expect", "frame"]);
  const unknown = Object.keys(props).filter((key) => !allowed.has(key));
  if (!error && unknown.length) {
    error = {
      code: "garden-yaml",
      message: `不支持的键 ${unknown.join("、")}`,
      unknown,
      allowed: [...allowed],
    };
  }

  const lowered = dilToUiSource({ id: header.id ?? props.id, props, body: tree });

  if (!lowered.ok && !error) {
    error = { code: "compose-dil", message: lowered.error || "DIL 解析失败" };
  }

  const block = {
    name: "compose",
    mode: "play",
    dil: Boolean(lowered.dil),
    props,
    children: tree,
    uiSource: lowered.source,
    id: header.id ?? props.id ?? null,
    idea: typeof props.intent === "string" ? props.intent : "",
  };
  if (error) return { ...block, error };
  return block;
}
