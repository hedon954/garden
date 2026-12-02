/** Safe static vector island for Garden Compose. Pure JS; runs in Node and browsers. */
import { parseFragment } from 'parse5';

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const TEXT_TAGS = new Set(['text', 'tspan', 'textPath', 'title', 'desc']);
const HREF_TAGS = new Set(['use', 'linearGradient', 'radialGradient', 'pattern', 'textPath']);
const URL_REF_ATTRS = new Set(['fill', 'stroke', 'clip-path', 'mask', 'marker-start', 'marker-mid', 'marker-end']);
const LOCAL_ID_RE = /^[A-Za-z_][\w-]*$/u;
const LOCAL_HREF_RE = /^#([A-Za-z_][\w-]*)$/u;
const CSS_FUNCS = new Set(['rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'oklab', 'lab', 'lch', 'color', 'color-mix', 'var', 'calc', 'translate', 'translatex', 'translatey', 'scale', 'scalex', 'scaley', 'rotate', 'skewx', 'skewy', 'matrix']);
const VOID_SVG_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'stop', 'use']);

export const SVG_TAGS = new Set([
  'svg', 'g', 'defs', 'symbol', 'title', 'desc', 'path', 'rect', 'circle', 'ellipse',
  'line', 'polyline', 'polygon', 'text', 'tspan', 'textPath', 'marker', 'clipPath', 'mask',
  'linearGradient', 'radialGradient', 'stop', 'pattern', 'use',
]);

export const SVG_ATTRIBUTES = new Set([
  'viewBox', 'width', 'height', 'preserveAspectRatio', 'xmlns', 'id', 'role', 'focusable',
  'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'dx', 'dy', 'd', 'points',
  'pathLength', 'transform', 'transform-origin',
  'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'opacity', 'color', 'vector-effect', 'paint-order', 'shape-rendering', 'visibility', 'display', 'style',
  'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'word-spacing',
  'text-anchor', 'dominant-baseline', 'alignment-baseline', 'baseline-shift', 'text-decoration',
  'text-rendering', 'direction', 'writing-mode', 'startOffset', 'method', 'spacing', 'side',
  'marker-start', 'marker-mid', 'marker-end', 'markerWidth', 'markerHeight', 'markerUnits',
  'refX', 'refY', 'orient', 'clip-path', 'clip-rule', 'clipPathUnits',
  'mask', 'maskUnits', 'maskContentUnits',
  'gradientUnits', 'gradientTransform', 'spreadMethod', 'offset', 'stop-color', 'stop-opacity',
  'fx', 'fy', 'fr', 'patternUnits', 'patternContentUnits', 'patternTransform', 'href',
]);

export const SVG_CSS_PROPERTIES = new Set([
  'color', 'display', 'fill', 'fill-opacity', 'fill-rule', 'font-family', 'font-size', 'font-style',
  'font-weight', 'letter-spacing', 'opacity', 'paint-order', 'shape-rendering', 'stop-color',
  'stop-opacity', 'stroke', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap',
  'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'stroke-width', 'text-anchor',
  'text-decoration', 'transform', 'transform-origin', 'vector-effect', 'visibility',
  'clip-path', 'mask', 'marker-start', 'marker-mid', 'marker-end',
]);

export class SvgContentError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SvgContentError';
    this.code = 'compose-svg';
  }
}

/** @returns {never} */
const fail = (message) => { throw new SvgContentError(message); };

const escAttr = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

const escText = (value) => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

function normalizeScope(scope) {
  const clean = String(scope ?? '').replace(/[^A-Za-z0-9_-]/gu, '');
  if (!clean) return '';
  return /^[A-Za-z_]/u.test(clean) ? clean : `g-${clean}`;
}

function validateViewBox(value) {
  const parts = String(value ?? '').trim().split(/[\s,]+/u).filter(Boolean);
  if (parts.length !== 4) fail('<svg> 必须提供合法的 viewBox（四个数值：minX minY width height）。');
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n)) || nums[2] <= 0 || nums[3] <= 0) {
    fail('<svg> 的 viewBox 宽高必须为正数。');
  }
  return nums.join(' ');
}

function validateAndScopeUrlRefs(value, prefix, attrName) {
  const text = String(value);
  if (/(?:javascript|vbscript|data)\s*:/iu.test(text)) fail(`SVG 属性 ${attrName} 不支持脚本或 data URL。`);
  if (!/url\s*\(/iu.test(text)) return text;
  if (!URL_REF_ATTRS.has(attrName)) fail(`SVG 属性 ${attrName} 不支持 url(...) 引用。`);
  return text.replace(/url\s*\(([^)]*)\)/giu, (_whole, inner) => {
    const trimmed = String(inner).trim().replace(/^(['"])(.*)\1$/u, '$2').trim();
    const match = LOCAL_HREF_RE.exec(trimmed);
    if (!match) fail(`SVG 属性 ${attrName} 的 url(...) 仅支持同图局部 #id 引用，不支持外部资源。`);
    const id = match[1];
    return `url(#${prefix ? `${prefix}-${id}` : id})`;
  });
}

function validateSvgStyle(value, prefix) {
  const text = String(value);
  if (/[{}<>@\\]|\/\*|\*\//u.test(text)) fail('SVG style 不能包含规则、注释、转义或外部资源。');
  const declarations = [];
  let part = '';
  let quote = '';
  let depth = 0;
  for (const char of text) {
    if (quote) { if (char === quote) quote = ''; part += char; continue; }
    if (char === '"' || char === "'") { quote = char; part += char; continue; }
    if (char === '(') depth += 1;
    if (char === ')' && --depth < 0) fail('SVG style 的括号不匹配。');
    if (char === ';' && depth === 0) { declarations.push(part); part = ''; }
    else part += char;
  }
  if (quote || depth) fail('SVG style 的引号或括号不匹配。');
  declarations.push(part);

  const out = [];
  for (const declaration of declarations) {
    if (!declaration.trim()) continue;
    const colon = declaration.indexOf(':');
    if (colon < 1) fail('SVG style 必须使用 property: value 声明。');
    const name = declaration.slice(0, colon).trim().toLowerCase();
    let cssValue = declaration.slice(colon + 1).trim();
    if (!SVG_CSS_PROPERTIES.has(name) || !cssValue || cssValue.includes('!')) {
      fail(`SVG style 不支持 ${name}；仅允许静态矢量绘制与排版属性，且不能使用 !important。`);
    }
    if (/(?:javascript|vbscript|data)\s*:/iu.test(cssValue)) fail('SVG style 不支持脚本或 data URL。');
    for (const match of cssValue.matchAll(/([a-z-]+)\s*\(/giu)) {
      const fn = match[1].toLowerCase();
      if (fn === 'url') continue;
      if (!CSS_FUNCS.has(fn)) fail(`SVG style 使用了不支持的 CSS 函数 ${fn}。`);
    }
    cssValue = validateAndScopeUrlRefs(cssValue, prefix, name);
    out.push(`${name}:${cssValue}`);
  }
  return out.join(';');
}

function parseRootSvg(source) {
  const raw = String(source ?? '').trim();
  if (!raw) fail('<svg> 不能为空。');
  const fragment = parseFragment(raw);
  const meaningful = (fragment.childNodes ?? []).filter((node) => {
    if (node.nodeName === '#comment') return false;
    if (node.nodeName === '#text') return Boolean(String(node.value ?? '').trim());
    return true;
  });
  if (meaningful.length !== 1 || meaningful[0].tagName !== 'svg' || meaningful[0].namespaceURI !== SVG_NS) {
    fail('<svg> 内容岛必须且只能包含一个根级 <svg> 元素。');
  }
  return meaningful[0];
}

function sanitizeNode(node, depth, prefix) {
  const tag = node.tagName;
  if (node.namespaceURI !== SVG_NS || !SVG_TAGS.has(tag)) {
    fail(`SVG 不支持 <${tag}>；仅允许静态矢量几何、文字与渐变/标记定义。`);
  }
  if (depth > 0 && tag === 'svg') {
    fail('SVG 内容岛不支持嵌套 <svg>。');
  }

  const attrs = [];
  const seenAttr = new Set();
  let hasViewBox = false;
  for (const attr of node.attrs ?? []) {
    const rawName = attr.prefix ? `${attr.prefix}:${attr.name}` : attr.name;
    let value = String(attr.value ?? '');
    // Tolerate harmless SVG 1.1 boilerplate emitted by LLMs (still strictly stripped/validated).
    if (rawName === 'version' && tag === 'svg') continue;
    if (rawName === 'xmlns:xlink' && tag === 'svg') {
      if (value.trim() !== XLINK_NS) fail('SVG xmlns:xlink 只能为标准 XLink 命名空间。');
      continue;
    }
    if (rawName === 'class') continue;
    const name = rawName === 'xlink:href' ? 'href' : rawName;
    if (seenAttr.has(name)) continue;
    const isAria = /^aria-[a-z0-9-]+$/u.test(name);
    if (!SVG_ATTRIBUTES.has(name) && !isAria) {
      fail(`SVG <${tag}> 不支持属性 ${rawName}（事件处理器与外部引用不可用）。`);
    }
    if (name === 'viewBox') {
      if (tag !== 'svg' && tag !== 'marker' && tag !== 'pattern' && tag !== 'symbol') fail(`SVG <${tag}> 不支持 viewBox。`);
      value = validateViewBox(value);
      if (tag === 'svg') hasViewBox = true;
    } else if (name === 'id') {
      if (!LOCAL_ID_RE.test(value)) fail(`SVG id "${value}" 格式非法。`);
      if (prefix) value = `${prefix}-${value}`;
    } else if (name === 'href') {
      if (!HREF_TAGS.has(tag)) fail(`SVG <${tag}> 不支持 href。`);
      const match = LOCAL_HREF_RE.exec(value.trim());
      if (!match) fail('SVG href 仅支持同图局部 #id 引用，不支持外部 URL。');
      value = `#${prefix ? `${prefix}-${match[1]}` : match[1]}`;
    } else if (name === 'style') {
      value = validateSvgStyle(value, prefix);
    } else if (name === 'xmlns') {
      if (tag !== 'svg' || value.trim() !== SVG_NS) fail('SVG xmlns 只能为标准 SVG 命名空间。');
      value = SVG_NS;
    } else {
      value = validateAndScopeUrlRefs(value, prefix, name);
    }
    seenAttr.add(name);
    attrs.push([name, value]);
  }

  if (depth === 0 && !hasViewBox) {
    fail('<svg> 必须声明 viewBox，以便在不同屏幕和导出场景下自适应缩放。');
  }

  const children = [];
  for (const child of node.childNodes ?? []) {
    if (child.nodeName === '#comment') continue;
    if (child.nodeName === '#text') {
      const text = String(child.value ?? '');
      if (TEXT_TAGS.has(tag)) children.push(escText(text));
      continue;
    }
    if (child.tagName) {
      children.push(sanitizeNode(child, depth + 1, prefix));
    }
  }

  const attrStr = attrs.map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  if (!children.length && VOID_SVG_TAGS.has(tag)) return `<${tag}${attrStr}/>`;
  return `<${tag}${attrStr}>${children.join('')}</${tag}>`;
}

/** Validate and serialize a static `<svg>` vector island. */
export function renderSvgContent(source, { scope = '' } = {}) {
  const root = parseRootSvg(source);
  const prefix = normalizeScope(scope);
  return sanitizeNode(root, 0, prefix);
}

/** Extract reader-visible labels from `<title>`, `<desc>`, `<text>`, and `<tspan>`. */
export function svgContentText(source) {
  let root;
  try {
    root = parseRootSvg(source);
  } catch {
    return '';
  }
  const parts = [];
  const collect = (node, insideText) => {
    if (node.nodeName === '#text') {
      if (insideText) {
        const text = String(node.value ?? '').replace(/\s+/gu, ' ').trim();
        if (text) parts.push(text);
      }
      return;
    }
    if (!node.tagName) return;
    if (node.tagName === 'text' || node.tagName === 'title' || node.tagName === 'desc') {
      const buf = [];
      const walkText = (cur) => {
        if (cur.nodeName === '#text') buf.push(String(cur.value ?? ''));
        for (const ch of cur.childNodes ?? []) walkText(ch);
      };
      walkText(node);
      const line = buf.join('').replace(/\s+/gu, ' ').trim();
      if (line) parts.push(line);
      return;
    }
    for (const ch of node.childNodes ?? []) collect(ch, false);
  };
  collect(root, false);
  return parts.join('\n');
}

/** Replace standalone `<svg>...</svg>` islands while ignoring `<svg>` inside other tags' quoted attributes. */
export function replaceSvgIslands(source, replacer) {
  const src = String(source ?? '');
  let out = '';
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt < 0) { out += src.slice(i); break; }
    out += src.slice(i, lt);
    const openMatch = /^<([A-Za-z][\w-]*)\b((?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^"'<>])*)>/u.exec(src.slice(lt));
    if (!openMatch) {
      out += '<';
      i = lt + 1;
      continue;
    }
    const [fullOpen, rawName, body] = openMatch;
    const tagEnd = lt + fullOpen.length;
    if (rawName.toLowerCase() !== 'svg') {
      out += fullOpen;
      i = tagEnd;
      continue;
    }
    let end = tagEnd;
    if (!/\/\s*$/u.test(body)) {
      const re = /<(\/)?svg(?:\s(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^"'<>])*)?>/giu;
      re.lastIndex = tagEnd;
      let depth = 1;
      let match;
      while ((match = re.exec(src))) {
        if (match[1]) {
          depth -= 1;
          if (depth === 0) { end = re.lastIndex; break; }
        } else if (!/\/\s*>$/u.test(match[0])) {
          depth += 1;
        }
      }
      if (depth !== 0) {
        out += fullOpen;
        i = tagEnd;
        continue;
      }
    }
    out += replacer(src.slice(lt, end));
    i = end;
  }
  return out;
}

/** Strip `<markdown>`, `<html>`, and `<svg>` islands before scanning outer Compose/Play tags. */
export function stripComposeIslands(source) {
  return replaceSvgIslands(String(source ?? '').replace(/<(markdown|html)>[\s\S]*?<\/\1>/giu, ''), () => '');
}
