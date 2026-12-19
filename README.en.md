<div align="center">

<img src="public/favicon.svg" alt="Garden" width="52" height="52" />

# Garden

**An open-source personal blog engine built for long-form writing and AI-native collaboration.**

Write in pure Markdown, describe interactive Intelligent UI in plain language, and publish as a zero-ops static site on GitHub Pages.

[![npm version](https://img.shields.io/npm/v/hd-garden?style=flat-square&color=1f7a5c)](https://www.npmjs.com/package/hd-garden)
[![node](https://img.shields.io/badge/node-%3E%3D22.13.0-1b1a18?style=flat-square)](https://nodejs.org/)
[![license](https://img.shields.io/github/license/hedon954/garden?style=flat-square&color=5b42a6)](LICENSE)
[![handbook](https://img.shields.io/badge/handbook-hedon.top%2Fgarden-c85a32?style=flat-square)](https://hedon.top/garden/)

[**Handbook**](https://hedon.top/garden/) · [**Live Demo**](https://hedon.top/) · [**Intelligent UI Showcase**](https://hedon.top/garden/components/showcase-openai-iui/) · [**Changelog**](CHANGELOG.md) · [**中文**](README.md)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/readme-hero-light.png" />
  <img src="docs/assets/readme-hero-light.png" alt="Garden editorial reading interface and interactive Intelligent UI (adapts to light and dark mode)" width="100%" />
</picture>

</div>

---

## Why Garden

Most static blog frameworks force a tradeoff: stick to flat prose and static screenshots, or bury your writing repo under frontend boilerplate, component libraries, and build glue.

Garden cleanly separates **your writing** from **the engine**—your repository holds only `content/` and `site.config.yaml`, while `hd-garden` delivers everything else:

| Pillar | What you get |
| --- | --- |
| **Claude-inspired paper typography** | 740px reading column, automatic breakout for wide figures (1040px) and tables (1340px), CJK/math punctuation clustering, sticky reading progress, TOC sync, light & dark themes, and graceful no-JS degradation. |
| **One component entry: `garden compose`** | Seamlessly scales inside a single fence from **static diagrams & clean tables → reactive Play charts & trigonometric SVG → multi-line `<sandbox preset="editorial">` offline canvases**. |
| **AI-native authoring loop** | Ships with a concise root `AGENTS.md`, three managed skills (`garden-compose`, `gpt-picture-to-garden`, `garden-post-review`), and a silent `pre-commit` verification hook for Cursor, Claude Code, and Codex. |
| **In-editor live preview plugins** | Prebuilt **VS Code / Cursor** and **Typora** plugins bundled with `hd-garden`, sharing the exact same `<GardenBlock>` renderer as the live blog—with `/garden` visual diagram picker and Mermaid-parity preview in Typora. |
| **Zero-backend static engineering** | Build-time local/remote image dimension probing, offline `{card}` link previews & `{source}` chips, transparent selectable-text `.excalidraw` SVG inlining, and two-tier IndexedDB + Fuse.js full-text search. |
| **Privacy-first dual-repo publishing** | Keep drafts and Markdown sources in a private repository while GitHub Actions exports clean static HTML to public GitHub Pages—zero servers, zero databases. |

---

## Quick Start

Requires **Node.js `>= 22.13.0`**, **Git**, and **GNU Make**:

```bash
npx hd-garden init my-blog --locale en
cd my-blog
npm install
make dev
```

The first `make dev` initializes `.env.local`, installs the three managed AI skills under `.agents/skills/`, configures `.git/hooks/pre-commit`, and opens the local preview server at `http://localhost:3000` (including drafts by default).

> The npm package is named `hd-garden`. Inside an initialized site, use `npx garden` or `make` targets.

---

## Intelligent UI: Plain Language to Interactive Canvas

Whenever prose alone falls short, open a `garden compose` fence and state what readers should see or adjust:

````markdown
```garden compose
Plot my last 8 5K runs (improving from 28:10 down to 25:40).
Let readers pick any run (1–8) with segmented pills, highlight the selected point
on the duration chart, and show how much faster it is than the first run.
```
````

Ask your Agent to compile the post (`Compile this post: content/posts/...`). The bundled `garden-compose` skill scans the intent hash, checks the authoritative catalog, and atomically replaces **only that fence** without touching a single byte of your prose. Already have ChatGPT screenshots or interactive AppBlock cards? Hand them to the bundled `gpt-picture-to-garden` skill.

### Play Interactive Charts & Reactive `<svg>`

Declarative `{@body}` state, whitelisted pure array/string methods, `<slider ticks>`, `<chart yFormat="duration" selected>`, and reactive `<svg>` geometry—all compiling to readable static snapshots and full-text search entries at build time:

<p align="center">
  <img src="docs/assets/readme-compose-play.png" alt="Garden Compose Play native duration chart with selected highlight" width="100%" />
</p>

### First-Class Offline Canvas (`<sandbox preset="editorial">`)

For rich multi-pane interactive cards, editable state panels, DOM-measured connectors, or event-log simulators, author readable multi-line `<sandbox preset="editorial">` (`<template>` / `<style>` / `<script>` / `<fallback>`) in the same fence—transparent paper surfaces, subtle relative zone contrast, automatic light/dark sync, 375px mobile stacking, and viewport lazy mounting:

<p align="center">
  <img src="docs/assets/readme-sandbox-editorial.png" alt="Garden Compose multi-line sandbox editorial interactive panel" width="100%" />
</p>

> Explore live interactive galleries: [**All 14 OpenAI Intelligent UI Examples**](https://hedon.top/garden/components/showcase-openai-iui/) · [**11 Context Engineering Interactive Widgets**](https://hedon.top/garden/components/showcase-context-engineering/) · [**21 Built-in Diagram Recipes**](https://hedon.top/garden/components/diagrams/)

---

## Editor Plugins & Managed AI Skills

### Bundled Editor Extensions

```bash
npx garden editors install --yes       # Install both VS Code / Cursor and Typora plugins
npx garden editors install --vscode    # VS Code / Cursor only
npx garden editors install --typora    # Typora only (requires typora-community-plugin)
```

- **VS Code / Cursor**: `Cmd/Ctrl+Alt+I` to insert any of the 21 diagram briefs, per-block CodeLens actions, live Problems diagnostics, interactive Markdown preview, and native fence folding.
- **Typora**: Type `/garden` for a visual diagram picker with thumbnails; fences render preview-only by default (matching Mermaid)—click any non-interactive area or the top-right **Source** toggle button to reveal and edit source above the preview.

### Three Managed Skills (`.agents/skills/`)

| Skill | Responsibility |
| --- | --- |
| **`garden-compose`** | Compiles plain-language briefs into verified Static / Play / `<sandbox>` blocks and repairs diagnostics by error code. |
| **`gpt-picture-to-garden`** | Converts ChatGPT screenshots, interactive AppBlock cards, and infographics into paper-native Garden Compose. |
| **`garden-post-review`** | Pre-publish review for a single post: fixes deterministic structure errors, checks all Compose blocks, and suggests prose improvements without rewriting your voice. |

---

## Common Workflow Commands

```bash
make new TITLE="Writing Pace" SLUG=writing-pace   # Scaffold a new draft post
make dev                                          # Sync indexes, fetch incremental link metadata, preview with drafts
CONTENT_INCLUDE_DRAFTS=0 make dev                 # Preview published posts only
make cover IMAGE=raw.png POST=post.md             # Compress cover (<300KB) and write front matter
make check diff                                   # Fast preflight check on git-changed posts only
make check                                        # Full site verification + production build
make update MESSAGE="Add writing-pace post"       # Verify, commit, and push to publish
make engine                                       # Upgrade hd-garden from npm and sync managed skills
```

---

## Documentation

Browse the standalone handbook at **[https://hedon.top/garden/](https://hedon.top/garden/)** or read the source files directly:

| Topic | Online | Source |
| --- | --- | --- |
| **Quick Start & Dual-Repo Deploy** | [Quick Start](https://hedon.top/garden/guide/quick-start/) | [`docs/handbook/guide/quick-start.md`](docs/handbook/guide/quick-start.md) |
| **AI Collaboration (9 Walkthroughs)** | [AI Collaboration](https://hedon.top/garden/guide/ai-collaboration/) | [`docs/handbook/guide/ai-collaboration.md`](docs/handbook/guide/ai-collaboration.md) |
| **Built-in Components & Intelligent UI** | [Intelligent UI](https://hedon.top/garden/components/intelligent-ui/) | [`docs/handbook/components/intelligent-ui.md`](docs/handbook/components/intelligent-ui.md) |
| **Architecture & Internals** | [Internals](https://hedon.top/garden/design/internals/) | [`docs/handbook/design/internals.md`](docs/handbook/design/internals.md) |
| **CLI, Makefile & AI Kit** | [skills / AGENTS.md](https://hedon.top/garden/scripts/ai-kit/) | [`docs/handbook/scripts/ai-kit.md`](docs/handbook/scripts/ai-kit.md) |
| **Typora & VS Code Extensions** | [Extensions](https://hedon.top/garden/extensions/) | [`docs/handbook/extensions/index.md`](docs/handbook/extensions/index.md) |
| **Optional Admin Service** | [Admin Guide](https://hedon.top/garden/guide/admin/) | [`docs/admin-service.md`](docs/admin-service.md) |

---

## License

[MIT](LICENSE) © [Hedon](https://github.com/hedon954). Public sites built with Garden should keep the Garden attribution link in the footer.
