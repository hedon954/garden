/**
 * Host contract for the Intelligent UI module.
 *
 * The module (`ui/`) parses, checks, and draws blocks. It does not know about
 * Garden posts, Git, admin sessions, or which model is configured. A host
 * supplies those edges. The public blog host leaves `issuePrompt` unset, so a
 * sandbox cannot start a model turn. A chat host may implement it.
 */

export const SANDBOX_SOURCE = "garden-ui-sandbox";

/** @typedef {{
 *   openUrl?: (url: string) => void,
 *   issuePrompt?: (text: string) => void,
 *   copy?: (text: string) => void,
 * }} UiHost
 */

export function createHost(partial = {}) {
  return {
    openUrl: typeof partial.openUrl === "function" ? partial.openUrl : null,
    issuePrompt: typeof partial.issuePrompt === "function" ? partial.issuePrompt : null,
    copy: typeof partial.copy === "function" ? partial.copy : null,
  };
}

const LIMITS = { html: 24000, css: 12000, js: 16000, fallback: 4000 };

export function sandboxLimit(kind) {
  return LIMITS[kind] ?? 0;
}

/** Rejects anything that would pull a remote resource into the frame. */
export function sandboxRemote(source) {
  const text = String(source ?? "");
  if (/<script\b[^>]*\bsrc\s*=/iu.test(text)) return "不能加载远程脚本";
  if (/\b(?:import|require)\s*\(/u.test(text)) return "不能动态加载模块";
  if (/url\(\s*['"]?https?:/iu.test(text)) return "样式不能引用远程地址";
  if (/<(?:img|iframe|object|embed|link|video|audio)\b[^>]+(?:src|href)\s*=\s*['"]https?:/iu.test(text)) {
    return "不能嵌入远程地址";
  }
  return null;
}

export function isHttpsUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

const THEMES = {
  light: {
    ink: "#1B1A18",
    text: "#2D2C29",
    soft: "#4A4844",
    muted: "#6E6B64",
    grey: "#737069",
    rule: "#E6E3DC",
    ruleStrong: "#D6D2C9",
    card: "#FFFFFF",
    paper: "#FAF9F5",
    well: "#F0EEE6",
    blue: "#30302E",
    blueTint: "#F0EEE6",
    blueLine: "rgba(20,20,19,.22)",
  },
  dark: {
    ink: "#EEECE7",
    text: "#DCD9D2",
    soft: "#BDB9B0",
    muted: "#A09B91",
    grey: "#A09B91",
    rule: "#3D3D3A",
    ruleStrong: "#4D4C48",
    card: "#262624",
    paper: "#1F1E1D",
    well: "#262624",
    blue: "#EEECE7",
    blueTint: "#30302E",
    blueLine: "rgba(238,236,231,.25)",
  },
};

function tokenCss(theme) {
  const token = THEMES[theme] ?? THEMES.light;
  return `
:root {
  color: ${token.text};
  color-scheme: ${theme === "dark" ? "dark" : "light"};
  background: transparent;
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif;
  --ink: ${token.ink};
  --text: ${token.text};
  --soft: ${token.soft};
  --muted: ${token.muted};
  --grey: ${token.grey};
  --rule: ${token.rule};
  --rule-strong: ${token.ruleStrong};
  --card: ${token.card};
  --paper: ${token.paper};
  --well: ${token.well};
  --blue: ${token.blue};
  --blue-tint: ${token.blueTint};
  --blue-line: ${token.blueLine};
}
html, body { background: transparent !important; overflow: hidden !important; height: auto !important; }
body { margin: 0; }
svg { max-width: 100%; height: auto; }
`;
}

/** Keeps author CSS and script inside their own tags. */
function keepInside(source, closing) {
  return String(source ?? "").replaceAll(closing, `${closing.slice(0, 1)}\\${closing.slice(1)}`);
}

const EDITORIAL_PRESET_CSS = `
*{box-sizing:border-box}
:root{
  --teal:#1f7a5c;
  --teal-bg:color-mix(in srgb,#1f7a5c 11%,var(--paper,#faf9f5));
  --teal-bd:color-mix(in srgb,#1f7a5c 45%,var(--rule,#e6e3dc));
  --purp:#5b42a6;
  --purp-bg:color-mix(in srgb,#5b42a6 11%,var(--paper,#faf9f5));
  --purp-bd:color-mix(in srgb,#5b42a6 45%,var(--rule,#e6e3dc));
  --warn:#9e4b19;
  --warn-bg:color-mix(in srgb,#d97736 13%,var(--paper,#faf9f5));
  --warn-bd:color-mix(in srgb,#c46326 45%,var(--rule,#e6e3dc));
  --zone:color-mix(in srgb,var(--ink,#1b1a18) 3.2%,var(--paper,#faf9f5));
  --zone-soft:color-mix(in srgb,var(--ink,#1b1a18) 2%,var(--paper,#faf9f5));
  --zone-purp:color-mix(in srgb,#5b42a6 4.8%,var(--paper,#faf9f5));
  --zone-teal:color-mix(in srgb,#1f7a5c 5%,var(--paper,#faf9f5));
  --zone-warn:color-mix(in srgb,#d97736 6%,var(--paper,#faf9f5));
  --bd:color-mix(in srgb,var(--ink,#1b1a18) 14%,transparent);
  --bd-soft:color-mix(in srgb,var(--ink,#1b1a18) 8%,transparent);
  --bubble:color-mix(in srgb,var(--ink,#1b1a18) 4%,transparent);
}
body{font:13.5px/1.5 -apple-system,BlinkMacSystemFont,"PingFang SC","Hiragino Sans GB","Noto Sans SC",sans-serif;color:var(--ink,#1b1a18);padding:2px;background:transparent}
.panel{border:1px solid var(--bd);border-radius:14px;background:transparent;overflow:hidden}
.card{border:1px solid var(--bd);border-radius:12px;background:transparent;overflow:hidden}
.head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid var(--bd-soft)}
.head-l{display:flex;align-items:center;gap:8px;min-width:0}
.sec{padding:14px 16px}
.sec+.sec{border-top:1px solid var(--bd-soft)}
.foot{padding:13px 16px;border-top:1px solid var(--bd-soft);background:transparent}
.split{display:grid;grid-template-columns:1.15fr 1fr}
.side{border-left:1px solid var(--bd-soft);background:var(--zone)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.title{font-weight:600;font-size:14.5px;color:var(--ink,#1b1a18)}
.muted{color:var(--muted,#6e6b64);font-size:12.5px}
.tag{display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:500;white-space:nowrap}
.tag.teal{background:var(--teal-bg);color:var(--teal)}
.tag.purp{background:var(--purp-bg);color:var(--purp)}
.tag.warn{background:var(--warn-bg);color:var(--warn)}
.tag.gray{background:var(--bubble);color:var(--muted,#6e6b64)}
.bubble-wrap{display:flex;justify-content:flex-end;margin:6px 0}
.bubble{background:var(--bubble);padding:7px 13px;border-radius:14px;font-size:13.5px;max-width:85%}
.sw{display:inline-flex;align-items:center;gap:8px;cursor:pointer;user-select:none;font-size:13px;color:var(--ink,#1b1a18);background:none;border:0;padding:0;font-family:inherit}
.sw-track{width:36px;height:21px;border-radius:999px;background:color-mix(in srgb,var(--ink,#1b1a18) 34%,transparent);position:relative;transition:background .16s;flex:0 0 auto}
.sw-track::after{content:"";position:absolute;top:2.5px;left:2.5px;width:16px;height:16px;border-radius:999px;background:var(--paper,#fff);transition:transform .16s}
.sw[aria-checked="true"] .sw-track{background:var(--teal)}
.sw[aria-checked="true"].blue .sw-track{background:#2563eb}
.sw[aria-checked="true"] .sw-track::after{transform:translateX(15px)}
.list-box{border:1px solid var(--bd);border-radius:11px;overflow:hidden;background:transparent}
.list-row{display:flex;align-items:center;gap:10px;padding:10px 13px;transition:background .15s,border-color .15s}
.list-row+.list-row{border-top:1px solid var(--bd-soft)}
.btn{border:1px solid var(--bd);background:var(--paper,#faf9f5);color:var(--ink,#1b1a18);border-radius:8px;padding:5px 11px;font:500 12.5px/1.3 inherit;cursor:pointer;transition:background .12s,border-color .12s}
.btn:hover{background:var(--bubble)}
.btn.teal{background:var(--teal-bg);color:var(--teal);border-color:transparent}
.btn.pill{border-radius:999px;padding:5px 12px}
.btn.active-teal{background:var(--teal-bg);color:var(--teal);border-color:var(--teal-bd)}
.btn.active-purp{background:var(--purp-bg);color:var(--purp);border-color:var(--purp-bd)}
.seg{display:inline-flex;background:color-mix(in srgb,var(--ink,#1b1a18) 5%,transparent);padding:3px;border-radius:9px;gap:2px}
.seg button{border:0;background:transparent;color:var(--muted,#6e6b64);padding:4px 10px;border-radius:6px;font:500 12.5px/1.3 inherit;cursor:pointer}
.seg button.on{background:var(--paper,#faf9f5);color:var(--purp);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.sel{border:1px solid var(--bd);border-radius:8px;padding:5px 10px;background:var(--paper,#faf9f5);color:var(--ink,#1b1a18);font:500 13px/1.2 inherit;cursor:pointer}
.json{margin:6px 0 0;padding:10px 12px;border:1px solid var(--bd);border-radius:10px;background:var(--paper,#faf9f5);font:12.5px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--teal);white-space:pre-wrap}
@media (max-width:600px){.grid2,.grid3,.split{grid-template-columns:1fr !important}.side{border-left:0 !important;border-top:1px solid var(--bd-soft)}}
@media (prefers-reduced-motion:reduce){*{transition:none !important;animation:none !important}}
`;

/**
 * Document for a sandboxed AppBlock. Scripts are inline only. The frame has
 * no network. `canPrompt` is true only when the host implements `issuePrompt`.
 */
export function buildSrcdoc({ html = "", css = "", js = "", preset = "none", canPrompt = false, theme = "light" } = {}) {
  const bridge = `
    const GardenUI = {
      canPrompt: ${canPrompt ? "true" : "false"},
      openUrl(url) {
        parent.postMessage({ source: ${JSON.stringify(SANDBOX_SOURCE)}, type: "openUrl", url: String(url) }, "*");
      },
      issuePrompt(text) {
        if (!GardenUI.canPrompt) return false;
        parent.postMessage({ source: ${JSON.stringify(SANDBOX_SOURCE)}, type: "issuePrompt", text: String(text).slice(0, 500) }, "*");
        return true;
      },
      copy(text) {
        parent.postMessage({ source: ${JSON.stringify(SANDBOX_SOURCE)}, type: "copy", text: String(text).slice(0, 4000) }, "*");
        return true;
      }
    };
    let lastHeight = 0;
    const report = () => {
      let bottom = 0;
      for (const el of document.body.children) {
        if (el.tagName === "SCRIPT" || el.tagName === "STYLE") continue;
        bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
      }
      const next = Math.ceil(bottom + 8);
      if (next > 0 && next !== lastHeight) {
        lastHeight = next;
        parent.postMessage({ source: ${JSON.stringify(SANDBOX_SOURCE)}, type: "height", height: next }, "*");
      }
    };
    addEventListener("load", () => { report(); setTimeout(report, 60); });
    if (window.ResizeObserver) new ResizeObserver(report).observe(document.body);
    if (window.MutationObserver) new MutationObserver(() => requestAnimationFrame(report)).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class", "open", "hidden", "aria-expanded", "aria-checked"] });
  `;
  const presetCss = preset === "editorial" ? EDITORIAL_PRESET_CSS : "";
  const safeCss = keepInside(css, "</style");
  const safeHtml = keepInside(html, "</script");
  const safeJs = keepInside(js, "</script");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:;"><style>${tokenCss(theme)}${presetCss}${safeCss}</style></head><body>${safeHtml}<script>${bridge}<\/script><script>${safeJs}<\/script></body></html>`;
}

export function readSandboxMessage(data) {
  if (!data || typeof data !== "object" || data.source !== SANDBOX_SOURCE) return null;
  if (data.type === "height" && typeof data.height === "number" && data.height > 0 && data.height < 4000) {
    return { type: "height", height: Math.round(data.height) };
  }
  if (data.type === "openUrl" && isHttpsUrl(data.url)) return { type: "openUrl", url: String(data.url) };
  if (data.type === "issuePrompt" && typeof data.text === "string" && data.text.trim()) {
    return { type: "issuePrompt", text: data.text.trim().slice(0, 500) };
  }
  if (data.type === "copy" && typeof data.text === "string") {
    return { type: "copy", text: data.text.slice(0, 4000) };
  }
  return null;
}
