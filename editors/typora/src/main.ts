import { resolveSidecarPath } from "../../../ui/core/fence.mjs";
import { assetsDirFromText, DEFAULT_ASSETS_DIR } from "../../../ui/garden/asset-dir.mjs";
import { pickerItems } from "../../../ui/garden/snippets.mjs";
import { render } from "../../../ui/preview/index";
import { GardenSlashSuggest } from "./slash-suggest";

// typora-community-plugin exposes its core on this symbol; its own build plugin rewrites imports to the same lookup.
type Dispose = () => void;
type Command = { id: string; title: string; scope: "global" | "editor"; hotkey?: string | null; callback: () => void };
type QuickPickItem = { label: string };
type PickerItem = ReturnType<typeof pickerItems>[number];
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
type DiagramType = ((lang: string) => boolean) & { garden?: boolean };
type TyporaGlobals = {
  File?: {
    bundle?: { filePath?: string };
    filePath?: string;
    editor?: { diagrams?: { constructor?: { isDiagramType?: DiagramType } } };
  };
  editor?: { UserOp?: { pasteHandler(editor: unknown, content: string, isMarkdown?: boolean): void } };
  CodeMirror?: { getMode(config: unknown, spec: unknown): unknown };
};
type Mounted = { host: HTMLElement; handle: { update(source: string, options: object): void; destroy(): void }; created: number };
type PreviewEntry = { handle: Mounted["handle"]; source: string; theme: "light" | "dark" };

const core = (window as unknown as Record<symbol, Core>)[Symbol.for("typora-plugin-core@v2")];
let assetsDir = DEFAULT_ASSETS_DIR;
const typora = window as unknown as TyporaGlobals;
const isMac = /mac/iu.test(navigator.platform);
const STALE_MS = 2000;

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

const PREVIEW_CONTROLS = "input, button, select, textarea, a, [role='button'], [role='slider'], [role='tab'], [role='checkbox'], [tabindex]";

/** Typora only reveals a diagram's source after the fence is focused. Clicks on a rendered image never do that by themselves. */
function openSourceOnPreviewClick(host: HTMLElement) {
  host.addEventListener("mousedown", (event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest(PREVIEW_CONTROLS)) return;
    event.preventDefault();
  });
  host.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest(PREVIEW_CONTROLS)) return;
    const fence = host.closest(".md-fences");
    if (!(fence instanceof HTMLElement)) return;
    event.preventDefault();
    event.stopPropagation();
    fence.classList.add("md-focus");
    const cmHost = fence.querySelector(".CodeMirror") as (HTMLElement & { CodeMirror?: { refresh(): void; focus(): void } }) | null;
    const cm = cmHost?.CodeMirror;
    cm?.refresh();
    cm?.focus();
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

/** Typora matches a diagram language exactly, while the fence lang is the whole info string. */
function enableComposeDiagrams() {
  const ctor = typora.File?.editor?.diagrams?.constructor;
  const current = ctor?.isDiagramType;
  if (!ctor || typeof current !== "function" || current.garden) return;
  const previous = current;
  const next: DiagramType = function gardenDiagram(this: unknown, lang: string) {
    const name = String(lang ?? "").toLowerCase().trim();
    if (name === "garden" || name.startsWith("garden compose")) return true;
    return previous.call(this, lang);
  };
  next.garden = true;
  try {
    ctor.isDiagramType = next;
  } catch {
    // An exact registered language still previews when the host method cannot be wrapped.
  }
}

export default class GardenTyporaPlugin extends core.Plugin {
  private readonly mounted = new Set<Mounted>();
  private readonly previews = new WeakMap<HTMLElement, PreviewEntry>();

  onload() {
    const { codeblock } = this.app.features.markdownEditor;
    const render = (code: string) => this.mount(code);
    for (const lang of ["garden compose", "garden"]) this.register(codeblock.registerMode({ lang, mode: codeMode, render }));
    enableComposeDiagrams();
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
      for (const entry of this.mounted) entry.handle.destroy();
      this.mounted.clear();
    });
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
    const host = fence.querySelector(".CodeMirror") as (HTMLElement & { CodeMirror?: { getValue(): string } }) | null;
    const value = host?.CodeMirror?.getValue();
    return typeof value === "string" ? value : null;
  }

  /** Same source and theme keep the existing root. Typora asks again on focus, scroll, and blur. */
  private reuse(code: string, currentTheme: "light" | "dark") {
    const fences = [...document.querySelectorAll(".md-fences")].filter((fence) => this.fenceValue(fence) === code);
    const hosts = (fences.length === 1
      ? [...fences[0].querySelectorAll(".garden-ui-typora")]
      : [...document.querySelectorAll(".garden-ui-typora")].filter((node) => node instanceof HTMLElement && node.dataset.gardenSource === sourceKey(code))
    ).filter((node): node is HTMLElement => node instanceof HTMLElement);
    if (hosts.length !== 1) return null;
    const entry = this.previews.get(hosts[0]);
    if (!entry) return null;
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
    const handle = render(host, code, this.previewOptions());
    openSourceOnPreviewClick(host);
    this.mounted.add({ host, handle, created: Date.now() });
    this.previews.set(host, { handle, source: code, theme: currentTheme });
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
    const editor = typora.editor;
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
