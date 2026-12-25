import { parseCompose } from "../compose/parse.mjs";
import { renderCompose } from "../compose/render.mjs";
import { renderArticleContent } from "../garden/article-content.mjs";
import { resolveSidecarPath } from "./fence.mjs";
import { PAYLOAD_VERSION, readPayload } from "./payload.mjs";
import { checkUiBlock } from "./validate.mjs";

export { PAYLOAD_VERSION, readPayload };

function stripTree(node, resolveImage) {
  if (Array.isArray(node)) return node.map((child) => stripTree(child, resolveImage));
  if (!node || typeof node !== "object") return node;
  const output = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === "l" || key === "s") continue;
    output[key] = value && typeof value === "object" ? stripTree(value, resolveImage) : value;
  }
  if (output.t === "rich") {
    output.h = renderArticleContent(output.v ?? "", { inline: true });
  } else if (output.t === "rich-block") {
    output.h = renderArticleContent(output.v ?? "");
  } else if (output.t === "el" && output.n === "Image" && output.p?.src?.k === "lit" && resolveImage) {
    output.p = { ...output.p, src: { k: "lit", v: resolveImage(String(output.p.src.v)) } };
  } else if (output.t === "el" && output.n === "Content" && output.p?.source?.k === "lit") {
    const isHtml = output.p?.format?.k === "lit" && output.p.format.v === "html";
    output.p = {
      ...output.p,
      html: { k: "lit", v: renderArticleContent(String(output.p.source.v ?? ""), { html: isHtml }) },
    };
  } else if (output.t === "el" && output.n === "Scene" && output.p?.source?.k === "lit") {
    const parsed = parseCompose(String(output.p.source.v ?? ""));
    if (parsed.ok) {
      output.p = {
        ...output.p,
        html: { k: "lit", v: renderCompose({ ...parsed.doc, frame: "none" }) },
      };
    }
  }
  return output;
}

/**
 * Checks lowered internal component source and, when it passes, returns the JSON payload the
 * reading page renders. `resolveAsset(sidecarPath, written)` maps Image paths
 * to public URLs.
 */
export function compileUiBlock(body, options = {}) {
  const { markdownPath = null, resolveAsset = null } = options;
  const check = checkUiBlock(body, options);
  if (!check.ok) return { payload: null, check };
  const resolveImage = resolveAsset && markdownPath
    ? (written) => {
        const resolved = resolveSidecarPath(markdownPath, written, options.assetsDir);
        return resolved.path ? resolveAsset(resolved.path, written) : written;
      }
    : null;
  return {
    payload: {
      v: PAYLOAD_VERSION,
      id: check.header.id,
      caption: typeof check.header.caption === "string" ? check.header.caption.trim() : "",
      frame: check.header.frame === "none" ? "none" : "card",
      root: stripTree(check.root, resolveImage),
      data: check.dataValues ?? {},
    },
    check,
  };
}
