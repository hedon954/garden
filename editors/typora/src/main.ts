import { resolveSidecarPath } from "../../../ui/core/fence.mjs";
import { assetsDirFromText, DEFAULT_ASSETS_DIR } from "../../../ui/garden/asset-dir.mjs";
import { pickerItems } from "../../../ui/garden/snippets.mjs";
import { renderGardenMermaid } from "../../../ui/garden/mermaid-render.mjs";
import {
  claimMermaidDiagramPanel,
  collapseGardenFence,
  focusGardenFence,
  isGardenDiagramLang,
  isMermaidDiagramLang,
  patchDiagramRenderer,
  resolveDiagramFenceSource,
  shouldOpenSourceOnClick,
  upgradeGardenFenceElement,
} from "../../../ui/garden/typora-diagram-contract.mjs";
import { render } from "../../shared/preview";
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
type CodeMirrorLike = {
  getValue(): string;
  getOption?(name: string): unknown;
  refresh(): void;
  focus(): void;
  getInputField?(): HTMLElement | null;
};
type DiagramType = ((lang: string) => boolean) & { garden?: boolean };
type TyporaNode = { get?(key: string): unknown };
type TyporaEditor = {
  focusCid?: string | null;
  refocus?(cid: string): void;
  getNode?(cid: string): TyporaNode | null | undefined;
  findElemById?(cid: string): ArrayLike<HTMLElement> | null | undefined;
  fences?: { getCm?(cid: string): CodeMirrorLike | null | undefined; syncToNode?(cid: string): void };
  diagrams?: {
    constructor?: { isDiagramType?: DiagramType };
    updateDiagram?: ((cid: string, ...rest: unknown[]) => unknown) & { garden?: boolean };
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

function findFenceByCid(cid: string): HTMLElement | null {
  const fromEditor = activeEditor()?.findElemById?.(cid)?.[0];
  if (fromEditor instanceof HTMLElement) return fromEditor;
  const escaped = cid.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
  return document.querySelector<HTMLElement>(`pre.md-fences[cid="${escaped}"]`);
}

function createDiagramPanel(): HTMLElement {
  const template = document.querySelector<HTMLElement>("#componenet .md-diagram-panel");
  if (template) return template.cloneNode(true) as HTMLElement;
  const panel = document.createElement("div");
  panel.className = "md-diagram-panel md-fences-adv-panel";
  panel.innerHTML =
    '<div class="md-diagram-panel-header md-fences-adv-panel-header"></div>' +
    '<div class="md-diagram-panel-preview md-fences-adv-panel-preview"></div>' +
    '<div class="md-diagram-panel-error md-fences-adv-panel-error"></div>';
  return panel;
}

function ensureDiagramPanel(fence: HTMLElement): HTMLElement {
  const existing = fence.querySelector<HTMLElement>(".md-diagram-panel");
  if (existing) return existing;
  const panel = createDiagramPanel();
  fence.append(panel);
  return panel;
}

function syncMermaidFenceMargin(fence: HTMLElement, panel: HTMLElement) {
  fence.style.marginBottom = fence.classList.contains("md-focus") ? `${panel.offsetHeight + 40}px` : "";
}

function isZenUmlSource(source: string) {
  return /^\s*(?:%%[^\n]*\n\s*)*zenuml\b/iu.test(source);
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
  for (const type of ["pointerdown", "mousedown", "mouseup", "pointerup"]) {
    toggleButton.addEventListener(type, (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
  }
  toggleButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const fence = host.closest<HTMLElement>(".md-fences");
    if (!fence) return;
    if (fence.classList.contains("md-focus")) {
      collapseGardenFence({ fence, editor: activeEditor() });
      requestAnimationFrame(() => {
        fence.classList.remove("md-focus");
        clearFenceMargin(fence);
      });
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

export default class GardenTyporaPlugin extends core.Plugin {
  private readonly mounted = new Set<Mounted>();
  private readonly previews = new WeakMap<HTMLElement, PreviewEntry>();
  private readonly watchedFences = new WeakSet<HTMLElement>();
  private readonly fenceObservers = new Set<MutationObserver>();
  private readonly mermaidTimers = new Map<string, number>();
  private readonly mermaidSeq = new Map<string, number>();
  private readonly mermaidState = new Map<string, { code: string; theme: "light" | "dark"; svg: string; panel: HTMLElement }>();
  private readonly mermaidPending = new Map<string, { code: string; theme: "light" | "dark"; panel: HTMLElement }>();
  private nativeUpdateDiagram: ((cid: string, ...rest: unknown[]) => unknown) | null = null;
  private mermaidTheme: "light" | "dark" = "light";
  private upgradeTimer: number | null = null;

  onload() {
    const { codeblock } = this.app.features.markdownEditor;
    const renderBlock = (code: string) => this.mount(code);
    for (const lang of ["garden compose", "garden"]) this.register(codeblock.registerMode({ lang, mode: codeMode, render: renderBlock }));
    this.mermaidTheme = theme();
    const editor = activeEditor();
    const diagrams = editor?.diagrams;
    if (diagrams && typeof diagrams.updateDiagram === "function" && !diagrams.updateDiagram.garden) {
      this.nativeUpdateDiagram = diagrams.updateDiagram.bind(diagrams);
    }
    this.register(
      patchDiagramRenderer({
        editor,
        findFence: findFenceByCid,
        renderFence: (cid: string) => this.renderDiagramFence(cid),
        renderMermaidFence: (cid: string, fallback: () => unknown) => this.renderMermaidFence(cid, fallback),
      }),
    );
    this.register(this.watchGardenFences());
    this.register(this.watchMermaidTheme());
    this.upgradeGardenFences();
    this.refreshMermaidFences(true);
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
      for (const timer of this.mermaidTimers.values()) clearTimeout(timer);
      this.mermaidTimers.clear();
      this.mermaidSeq.clear();
      this.mermaidState.clear();
      this.mermaidPending.clear();
      this.nativeUpdateDiagram = null;
      for (const observer of this.fenceObservers) observer.disconnect();
      this.fenceObservers.clear();
      for (const entry of this.mounted) entry.handle.destroy();
      this.mounted.clear();
      this.restoreNativeMermaid();
    });
  }

  /** Upgrade pre-existing or newly opened Garden and Mermaid fences. */
  private scheduleUpgrade() {
    if (this.upgradeTimer !== null) return;
    this.upgradeTimer = window.setTimeout(() => {
      this.upgradeTimer = null;
      this.upgradeGardenFences();
      this.refreshMermaidFences(false);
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
          if (
            node.matches(".md-diagram-panel:not([data-garden-mermaid])") &&
            isMermaidDiagramLang(node.closest("pre.md-fences[lang]")?.getAttribute("lang") ?? "")
          ) {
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

  /** Render one Garden fence directly (supports `garden`, `garden compose`, and `garden compose #id` variants). */
  private renderDiagramFence(cid: string) {
    const editor = activeEditor();
    const fence = findFenceByCid(cid);
    if (!fence) return;
    upgradeGardenFenceElement(fence);
    this.observeFenceStyle(fence);
    const panel = ensureDiagramPanel(fence);
    const preview = panel.querySelector<HTMLElement>(".md-diagram-panel-preview");
    const errEl = panel.querySelector<HTMLElement>(".md-diagram-panel-error");
    if (errEl) errEl.textContent = "";
    if (!preview) return;
    const code = resolveDiagramFenceSource({ cid, editor, fence });
    if (!code.trim()) {
      preview.innerHTML = "";
      clearFenceMargin(fence);
      return;
    }
    try {
      const host = this.mount(code, fence);
      if (preview.firstElementChild !== host) preview.replaceChildren(host);
    } catch (error) {
      if (errEl) errEl.textContent = `garden compose error: ${error instanceof Error ? error.message : String(error)}`;
    }
    clearFenceMargin(fence);
  }

  private watchMermaidTheme(): Dispose {
    const root = document.documentElement;
    if (!root || typeof MutationObserver === "undefined") return () => {};
    const observer = new MutationObserver(() => {
      const next = theme();
      if (next === this.mermaidTheme) return;
      this.mermaidTheme = next;
      this.refreshMermaidFences(true);
    });
    observer.observe(root, { attributes: true, subtree: true, attributeFilter: ["class", "style", "data-theme"] });
    if (document.head) observer.observe(document.head, { childList: true, subtree: true });
    this.fenceObservers.add(observer);
    return () => observer.disconnect();
  }

  private refreshMermaidFences(force = false) {
    const fences = document.querySelectorAll<HTMLElement>("#write pre.md-fences[lang], pre.md-fences[lang]");
    for (const fence of fences) {
      if (!isMermaidDiagramLang(fence.getAttribute("lang") ?? "")) continue;
      const cid = fence.getAttribute("cid");
      if (!cid) continue;
      const existing = fence.querySelector<HTMLElement>(".md-diagram-panel");
      if (existing?.dataset.gardenMermaid === "native") continue;
      const needsClaim = existing?.dataset.gardenMermaid !== "1";
      const hasNativeSvg = Boolean(existing?.querySelector("svg.mermaid-svg"));
      const hasSvg = Boolean(existing?.querySelector(".md-diagram-panel-preview svg"));
      if (!force && !needsClaim && !hasNativeSvg && (hasSvg || this.mermaidPending.has(cid) || this.mermaidTimers.has(cid))) {
        continue;
      }
      this.renderMermaidFence(cid, () => this.nativeUpdateDiagram?.(cid), { immediate: true });
    }
  }

  private restoreNativeMermaid() {
    const editor = activeEditor();
    const fences = document.querySelectorAll<HTMLElement>("#write pre.md-fences[lang], pre.md-fences[lang]");
    for (const fence of fences) {
      if (!isMermaidDiagramLang(fence.getAttribute("lang") ?? "")) continue;
      const panel = fence.querySelector<HTMLElement>(".md-diagram-panel");
      if (panel) delete panel.dataset.gardenMermaid;
      const cid = fence.getAttribute("cid");
      if (cid) editor?.diagrams?.updateDiagram?.(cid);
    }
  }

  /** Draw a Typora mermaid fence with the same Garden renderer as the blog. */
  private renderMermaidFence(cid: string, fallback: () => unknown, { immediate = false } = {}) {
    const fence = findFenceByCid(cid);
    if (fence) {
      // Claim ownership synchronously so any already-queued or in-flight Typora
      // native mermaidAPI.render() fails document.body.contains(oldPreview) and aborts.
      claimMermaidDiagramPanel(fence, createDiagramPanel);
    }
    const previous = this.mermaidTimers.get(cid);
    if (previous) {
      clearTimeout(previous);
      this.mermaidTimers.delete(cid);
    }
    const shouldDebounce = !immediate && Boolean(fence?.classList.contains("md-focus")) && this.mermaidState.has(cid);
    if (!shouldDebounce) {
      void this.paintMermaidFence(cid, fallback);
      return;
    }
    const timer = window.setTimeout(() => {
      this.mermaidTimers.delete(cid);
      void this.paintMermaidFence(cid, fallback);
    }, 150);
    this.mermaidTimers.set(cid, timer);
  }

  private async paintMermaidFence(cid: string, fallback: () => unknown) {
    const editor = activeEditor();
    const fence = findFenceByCid(cid);
    if (!fence) return;
    const panel = claimMermaidDiagramPanel(fence, createDiagramPanel) as HTMLElement | null;
    const preview = panel?.querySelector<HTMLElement>(".md-diagram-panel-preview") ?? null;
    const errEl = panel?.querySelector<HTMLElement>(".md-diagram-panel-error") ?? null;
    if (!panel || !preview) {
      fallback();
      return;
    }
    const code = resolveDiagramFenceSource({ cid, editor, fence });
    if (!code.trim()) {
      const seq = (this.mermaidSeq.get(cid) ?? 0) + 1;
      this.mermaidSeq.set(cid, seq);
      preview.innerHTML = "";
      if (errEl) errEl.textContent = "";
      fence.removeAttribute("mermaid-type");
      this.mermaidState.delete(cid);
      this.mermaidPending.delete(cid);
      syncMermaidFenceMargin(fence, panel);
      return;
    }
    const currentTheme = theme();
    const pending = this.mermaidPending.get(cid);
    if (pending && pending.panel === panel && pending.code === code && pending.theme === currentTheme) {
      return;
    }
    const rendered = this.mermaidState.get(cid);
    if (
      rendered &&
      rendered.panel === panel &&
      rendered.code === code &&
      rendered.theme === currentTheme &&
      preview.querySelector("svg") &&
      !preview.querySelector("svg.mermaid-svg")
    ) {
      syncMermaidFenceMargin(fence, panel);
      return;
    }
    const seq = (this.mermaidSeq.get(cid) ?? 0) + 1;
    this.mermaidSeq.set(cid, seq);
    this.mermaidPending.set(cid, { code, theme: currentTheme, panel });
    preview.dataset.theme = currentTheme;
    const kind = /^\s*(\w+)/mu.exec(code)?.[1]?.toLowerCase() ?? "";
    if (kind) fence.setAttribute("mermaid-type", kind);
    try {
      const result = await renderGardenMermaid(code, {
        id: `garden-typora-mermaid-${cid.replaceAll(/[^\w-]/gu, "")}-${seq}`,
        dark: currentTheme === "dark",
      });
      if (this.mermaidSeq.get(cid) !== seq) return;
      this.mermaidPending.delete(cid);
      if (!panel.isConnected) return;
      preview.innerHTML = result.svg;
      const svgEl = preview.querySelector("svg");
      const role = svgEl?.getAttribute("aria-roledescription");
      if (role) fence.setAttribute("mermaid-type", role);
      this.mermaidState.set(cid, { code, theme: currentTheme, svg: result.svg, panel });
      if (errEl) errEl.textContent = "";
    } catch (error) {
      if (this.mermaidSeq.get(cid) !== seq) return;
      this.mermaidPending.delete(cid);
      if (!panel.isConnected) return;
      if (isZenUmlSource(code)) {
        panel.dataset.gardenMermaid = "native";
        this.mermaidState.delete(cid);
        fallback();
        return;
      }
      const previous = this.mermaidState.get(cid);
      if (previous && !preview.querySelector("svg")) {
        preview.innerHTML = previous.svg;
      }
      if (errEl) errEl.textContent = error instanceof Error ? error.message : String(error);
    }
    syncMermaidFenceMargin(fence, panel);
  }

  private upgradeGardenFences() {
    const editor = activeEditor();
    const fences = document.querySelectorAll<HTMLElement>("#write pre.md-fences[lang], pre.md-fences[lang]");
    for (const fence of fences) {
      if (!upgradeGardenFenceElement(fence)) continue;
      this.observeFenceStyle(fence);
      const hasPreview = Boolean(fence.querySelector(".md-diagram-panel-preview .garden-ui-typora"));
      const cid = fence.getAttribute("cid");
      if (!hasPreview && cid) {
        editor?.fences?.getCm?.(cid);
        this.renderDiagramFence(cid);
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
  private reuse(code: string, currentTheme: "light" | "dark", targetFence?: HTMLElement | null) {
    let hosts: HTMLElement[];
    if (targetFence) {
      hosts = [...targetFence.querySelectorAll<HTMLElement>(".garden-ui-typora")];
    } else {
      const fences = [...document.querySelectorAll<HTMLElement>(".md-fences")].filter((fence) => this.fenceValue(fence) === code);
      hosts = (fences.length === 1
        ? [...fences[0].querySelectorAll(".garden-ui-typora")]
        : [...document.querySelectorAll(".garden-ui-typora")].filter((node) => node instanceof HTMLElement && node.dataset.gardenSource === sourceKey(code))
      ).filter((node): node is HTMLElement => node instanceof HTMLElement);
    }
    if (hosts.length !== 1) return null;
    const entry = this.previews.get(hosts[0]);
    if (!entry) return null;
    const fence = targetFence ?? hosts[0].closest<HTMLElement>(".md-fences");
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

  private mount(code: string, targetFence?: HTMLElement | null) {
    this.sweep();
    const file = currentFile();
    if (file) void rememberAssetsDir(file);
    const currentTheme = theme();
    const existing = this.reuse(code, currentTheme, targetFence);
    if (existing) return existing;
    const host = document.createElement("div");
    host.className = "garden-ui-typora";
    host.dataset.gardenSource = sourceKey(code);
    const bar = document.createElement("div");
    bar.className = "garden-typora-bar";
    const toggleButton = document.createElement("button");
    toggleButton.type = "button";
    toggleButton.className = "garden-typora-source-btn";
    toggleButton.title = "点击查看或收起 Garden Compose 源码";
    toggleButton.innerHTML = `<span class="garden-typora-btn-open">源码</span><span class="garden-typora-btn-close">收起源码</span>`;
    bar.append(toggleButton);
    const body = document.createElement("div");
    body.className = "garden-ui-typora-body";
    host.append(bar, body);
    const handle = render(body, code, this.previewOptions());
    bindPreviewSourceToggle(host, body, toggleButton);
    this.mounted.add({ host, handle, created: Date.now() });
    this.previews.set(host, { handle, source: code, theme: currentTheme });
    requestAnimationFrame(() => {
      const fence = targetFence ?? host.closest<HTMLElement>(".md-fences");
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
