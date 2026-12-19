import { resolveSidecarPath } from "../../../ui/core/fence.mjs";
import { assetsDirFromText, DEFAULT_ASSETS_DIR } from "../../../ui/garden/asset-dir.mjs";
import { pickerItems } from "../../../ui/garden/snippets.mjs";
import {
  collapseGardenFence,
  focusGardenFence,
  isGardenDiagramLang,
  shouldOpenSourceOnClick,
  upgradeGardenFenceElement,
} from "../../../ui/garden/typora-diagram-contract.mjs";
import { render } from "../../../ui/preview/index";
import { GardenSlashSuggest } from "./slash-suggest";

// typora-community-plugin exposes its core on this symbol; its own build plugin rewrites imports to the same lookup.
type Dispose = () => void;
type Command = { id: string; title: string; scope: "global" | "editor"; hotkey?: string | null; callback: () => void };
type QuickPickItem = { label: string };
type Core = {
  Plugin: new (...args: never[]) => {
    app: {
      features: {
        markdownEditor: {
          codeblock: { registerMode(options: { lang: string; mode: unknown; render: (code: string) => HTMLElement }): Dispose };
          emit?(name: "edit"): void;
        };
      };
    };
    register(dispose: Dispose): void;
    registerCommand(command: Command): void;
    registerMarkdownSuggest?(suggest: object): void;
    registerMarkdownSugguest?(suggest: object): void;
    onload?(): void;
    onunload?(): void;
  };
  Notice: { info(message: string): void; success(message: string): void };
  openQuickPick<I extends QuickPickItem>(items: I[], options?: { placeholder?: string }): Promise<I | undefined>;
  fs: { readText(path: string): Promise<string> };
};
type CodeMirrorLike = { getValue(): string; refresh(): void; focus(): void; getInputField?(): HTMLElement | null };
type DiagramType = ((lang: string) => boolean) & { garden?: boolean };
type TyporaEditor = {
  focusCid?: string | null;
  refocus?(cid: string): void;
  fences?: { getCm?(cid: string): CodeMirrorLike | null | undefined; syncToNode?(cid: string): void };
  diagrams?: {
    constructor?: { isDiagramType?: DiagramType };
    updateDiagram?(cid: string, ...rest: unknown[]): unknown;
  };
  UserOp?: { pasteHandler(editor: unknown, content: string, isMarkdown?: boolean): void };
};
type TyporaGlobals = {
  File?: {
    bundle?: { filePath?: string };
    filePath?: string;
    editor?: TyporaEditor;
  };
  editor?: TyporaEditor;
  CodeMirror?: { getMode(config: unknown, spec: unknown): unknown };
};
type Mounted = { host: HTMLElement; handle: { update(source: string, options: object): void; destroy(): void }; created: number };
type PreviewEntry = { handle: Mounted["handle"]; source: string; theme: "light" | "dark" };

const core = (window as unknown as Record<symbol, Core>)[Symbol.for("typora-plugin-core@v2")];
let assetsDir = DEFAULT_ASSETS_DIR;
const typora = window as unknown as TyporaGlobals;
const isMac = /mac/iu.test(navigator.platform);
const STALE_MS = 2000;

function activeEditor(): TyporaEditor | undefined {
  return typora.File?.editor ?? typora.editor;
}

/** Typora themes are arbitrary CSS, so judge darkness from the first opaque background behind the text. */
function theme(): "light" | "dark" {
  for (const element of [document.getElementById("write"), document.body, document.documentElement]) {
    if (!element) continue;
    const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/u.exec(getComputedStyle(element).backgroundColor);
    if (!match || (match[4] !== undefined && Number(match[4]) === 0)) continue;
    const [r, g, b] = match.slice(1, 4).map(Number);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128 ? "dark" : "light";
  }
  return "light";
}

function currentFile() {
  return typora.File?.bundle?.filePath || typora.File?.filePath || "";
}

function parentDir(file: string) {
  const trimmed = file.replace(/[/\\]+$/u, "");
  const index = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  return index <= 0 ? "" : trimmed.slice(0, index);
}

async function rememberAssetsDir(file: string) {
  let dir = parentDir(file);
  for (let i = 0; i < 8 && dir; i += 1) {
    const sep = dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
    try {
      assetsDir = assetsDirFromText(await core.fs.readText(`${dir}${sep}site.config.yaml`));
      return;
    } catch {
      dir = parentDir(dir);
    }
  }
}

/** English sites (`locale: en_US`) use the English garden-ui skill trigger. */
async function compilePrompt(file: string) {
  let dir = parentDir(file);
  for (let i = 0; i < 8 && dir; i += 1) {
    const sep = dir.includes("\\") && !dir.includes("/") ? "\\" : "/";
    try {
      const raw = await core.fs.readText(`${dir}${sep}site.config.yaml`);
      const relative = file.startsWith(dir) ? file.slice(dir.length).replace(/^[/\\]/u, "") : file;
      return /^locale:\s*en/imu.test(raw) ? `Compile this post: ${relative}` : `编译这篇：${relative}`;
    } catch {
      dir = parentDir(dir);
    }
  }
  return `编译这篇：${file}`;
}

function codeMode(config: unknown) {
  try {
    return typora.CodeMirror?.getMode(config, "markdown") ?? { token: (stream: { skipToEnd(): void }) => (stream.skipToEnd(), null) };
  } catch {
    return { token: (stream: { skipToEnd(): void }) => (stream.skipToEnd(), null) };
  }
}

/** Clear inline marginBottom set by Typora/core.js for absolutely positioned Mermaid panels. */
function clearFenceMargin(fence: HTMLElement | null) {
  if (fence && fence.style.marginBottom) fence.style.marginBottom = "";
}

/** Clicking the rendered preview reveals the source above via Typora's own refocus() lifecycle; clicking controls stays interactive. */
function bindPreviewSourceToggle(host: HTMLElement, body: HTMLElement, toggleButton: HTMLButtonElement) {
  host.contentEditable = "false";
  const reveal = (fence: HTMLElement) => {
    focusGardenFence({ fence, editor: activeEditor() });
    requestAnimationFrame(() => clearFenceMargin(fence));
  };
  toggleButton.addEventListener("mousedown", (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  toggleButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const fence = host.closest<HTMLElement>(".md-fences");
    if (!fence) return;
    if (fence.classList.contains("md-focus")) {
      collapseGardenFence({ fence, editor: activeEditor() });
    } else {
      reveal(fence);
    }
  });
  body.addEventListener("mousedown", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!shouldOpenSourceOnClick(target, { root: body })) return;
    event.preventDefault();
  });
  body.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!shouldOpenSourceOnClick(target, { root: body })) {
      event.stopPropagation();
      return;
    }
    const fence = host.closest<HTMLElement>(".md-fences");
    if (!fence) return;
    event.preventDefault();
    event.stopPropagation();
    reveal(fence);
  });
}

function sourceKey(code: string) {
  let hash = 2166136261;
  for (let index = 0; index < code.length; index += 1) {
    hash ^= code.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

/** Typora matches a diagram language exactly, while the fence lang is the whole info string (`garden compose #id`). */
function enableComposeDiagrams(): Dispose {
  const ctor = activeEditor()?.diagrams?.constructor;
  const current = ctor?.isDiagramType;
  if (!ctor || typeof current !== "function" || current.garden) return () => {};
  const previous = current;
  const next: DiagramType = function gardenDiagram(this: unknown, lang: string) {
    if (isGardenDiagramLang(lang)) return true;
    return previous.call(this, lang);
  };
  next.garden = true;
  try {
    ctor.isDiagramType = next;
  } catch {
    return () => {};
  }
  return () => {
    try {
      if (ctor.isDiagramType === next) ctor.isDiagramType = previous;
    } catch {
      // Ignore read-only restore failure during teardown.
    }
  };
}

export default class GardenTyporaPlugin extends core.Plugin {
  private readonly mounted = new Set<Mounted>();
  private readonly previews = new WeakMap<HTMLElement, PreviewEntry>();
  private readonly watchedFences = new WeakSet<HTMLElement>();
  private readonly fenceObservers = new Set<MutationObserver>();
  private upgradeTimer: number | null = null;

  onload() {
    const { codeblock } = this.app.features.markdownEditor;
    const renderBlock = (code: string) => this.mount(code);
    for (const lang of ["garden compose", "garden"]) this.register(codeblock.registerMode({ lang, mode: codeMode, render: renderBlock }));
    this.register(enableComposeDiagrams());
    this.register(this.watchGardenFences());
    this.scheduleUpgrade();
    this.registerCommand({
      id: "insert-intent",
      title: "插入 Garden 块",
      scope: "editor",
      // macOS Option rewrites event.key (Option+I is "ˆ"), which the hotkey matcher compares; bind it in settings there.
      hotkey: isMac ? null : "Ctrl+Alt+I",
      callback: () => void this.insertIntent(),
    });
    this.registerCommand({ id: "copy-compile-prompt", title: "Garden：复制编译提示词", scope: "editor", callback: () => void this.copyPrompt() });
    const registerSuggest = this.registerMarkdownSuggest?.bind(this) ?? this.registerMarkdownSugguest?.bind(this);
    if (registerSuggest) registerSuggest(new GardenSlashSuggest(this.app.features.markdownEditor));
    this.register(() => {
      if (this.upgradeTimer !== null) {
        clearTimeout(this.upgradeTimer);
        this.upgradeTimer = null;
      }
      for (const observer of this.fenceObservers) observer.disconnect();
      this.fenceObservers.clear();
      for (const entry of this.mounted) entry.handle.destroy();
      this.mounted.clear();
    });
  }

  /** Upgrade pre-existing or newly opened Garden fences so they start collapsed to preview-only, matching Mermaid. */
  private scheduleUpgrade() {
    if (this.upgradeTimer !== null) return;
    this.upgradeTimer = window.setTimeout(() => {
      this.upgradeTimer = null;
      this.upgradeGardenFences();
    }, 30);
  }

  private watchGardenFences(): Dispose {
    const root = document.getElementById("write") ?? document.body;
    if (!root || typeof MutationObserver === "undefined") return () => {};
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(".md-fences[lang]") || node.querySelector(".md-fences[lang]")) {
            this.scheduleUpgrade();
            return;
          }
        }
      }
    });
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  }

  private observeFenceStyle(fence: HTMLElement) {
    if (this.watchedFences.has(fence) || typeof MutationObserver === "undefined") return;
    this.watchedFences.add(fence);
    const observer = new MutationObserver(() => {
      clearFenceMargin(fence);
      if (isGardenDiagramLang(fence.getAttribute("lang") ?? "")) {
        if (!fence.classList.contains("md-diagram") || !fence.classList.contains("md-fences-advanced")) {
          upgradeGardenFenceElement(fence);
        }
      }
    });
    observer.observe(fence, { attributes: true, attributeFilter: ["style", "class"] });
    this.fenceObservers.add(observer);
  }

  private upgradeGardenFences() {
    const editor = activeEditor();
    const fences = document.querySelectorAll<HTMLElement>("#write pre.md-fences[lang], pre.md-fences[lang]");
    for (const fence of fences) {
      if (!upgradeGardenFenceElement(fence)) continue;
      this.observeFenceStyle(fence);
      const hasPreview = Boolean(fence.querySelector(".md-diagram-panel-preview .garden-ui-typora"));
      const cid = fence.getAttribute("cid");
      if (!hasPreview && cid && editor?.diagrams?.updateDiagram) {
        editor.fences?.getCm?.(cid);
        void editor.diagrams.updateDiagram(cid, true, false, true);
      }
    }
  }

  /** Typora calls `render` again after each edit and swaps the element in; drop roots whose element left the page. */
  private sweep() {
    const now = Date.now();
    for (const entry of this.mounted) {
      if (entry.host.isConnected || now - entry.created < STALE_MS) continue;
      entry.handle.destroy();
      this.mounted.delete(entry);
    }
  }

  private fenceValue(fence: Element) {
    const host = fence.querySelector(".CodeMirror") as (HTMLElement & { CodeMirror?: CodeMirrorLike }) | null;
    const value = host?.CodeMirror?.getValue();
    return typeof value === "string" ? value : null;
  }

  /** Same source and theme keep the existing root. Typora asks again on focus, scroll, and blur. */
  private reuse(code: string, currentTheme: "light" | "dark") {
    const fences = [...document.querySelectorAll<HTMLElement>(".md-fences")].filter((fence) => this.fenceValue(fence) === code);
    const hosts = (fences.length === 1
      ? [...fences[0].querySelectorAll(".garden-ui-typora")]
      : [...document.querySelectorAll(".garden-ui-typora")].filter((node) => node instanceof HTMLElement && node.dataset.gardenSource === sourceKey(code))
    ).filter((node): node is HTMLElement => node instanceof HTMLElement);
    if (hosts.length !== 1) return null;
    const entry = this.previews.get(hosts[0]);
    if (!entry) return null;
    const fence = hosts[0].closest<HTMLElement>(".md-fences");
    if (fence) {
      upgradeGardenFenceElement(fence);
      this.observeFenceStyle(fence);
      requestAnimationFrame(() => clearFenceMargin(fence));
    }
    if (entry.source === code && entry.theme === currentTheme) return hosts[0];
    entry.source = code;
    entry.theme = currentTheme;
    hosts[0].dataset.gardenSource = sourceKey(code);
    entry.handle.update(code, this.previewOptions());
    return hosts[0];
  }

  private previewOptions() {
    return {
      theme: theme(),
      isolateEvents: true,
      readFile: (src: string) => this.readSidecar(src),
      resolveAsset: (src: string) => this.assetUrl(src),
      onCopyPrompt: () => void this.copyPrompt(),
    };
  }

  private mount(code: string) {
    this.sweep();
    const file = currentFile();
    if (file) void rememberAssetsDir(file);
    const currentTheme = theme();
    const existing = this.reuse(code, currentTheme);
    if (existing) return existing;
    const host = document.createElement("div");
    host.className = "garden-ui-typora";
    host.dataset.gardenSource = sourceKey(code);
    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.className = "garden-typora-source-btn";
    toggleButton.title = "点击查看或收起 Garden Compose 源码";
    toggleButton.innerHTML = `<span class="garden-typora-btn-open">源码</span><span class="garden-typora-btn-close">收起源码</span>`;
    const body = document.createElement("div");
    body.className = "garden-ui-typora-body";
    host.append(toggleButton, body);
    const handle = render(body, code, this.previewOptions());
    bindPreviewSourceToggle(host, body, toggleButton);
    this.mounted.add({ host, handle, created: Date.now() });
    this.previews.set(host, { handle, source: code, theme: currentTheme });
    requestAnimationFrame(() => {
      const fence = host.closest<HTMLElement>(".md-fences");
      if (fence) {
        upgradeGardenFenceElement(fence);
        this.observeFenceStyle(fence);
      }
    });
    return host;
  }

  private sidecarPath(src: string) {
    const file = currentFile();
    if (!file) return null;
    const resolved = resolveSidecarPath(file, src, assetsDir);
    return "path" in resolved && resolved.path ? resolved.path : null;
  }

  private async readSidecar(src: string) {
    const path = this.sidecarPath(src);
    if (!path) return undefined;
    try {
      return await core.fs.readText(path);
    } catch {
      return undefined;
    }
  }

  private assetUrl(src: string) {
    const path = this.sidecarPath(src);
    return path ? `file://${encodeURI(path.replaceAll("\\", "/"))}` : src;
  }

  private async insertIntent() {
    const items = pickerItems().map((item) => ({ label: item.label, text: item.body, prompt: item.prompt }));
    const picked = await core.openQuickPick(items, { placeholder: "插入 Garden 块" });
    if (!picked) return;
    const editor = activeEditor();
    editor?.UserOp?.pasteHandler(editor, `\n${picked.text}\n`, true);
  }

  private async copyPrompt() {
    const file = currentFile();
    if (!file) return;
    const prompt = await compilePrompt(file);
    await navigator.clipboard.writeText(prompt);
    core.Notice.success(`已复制：${prompt}`);
  }
}
