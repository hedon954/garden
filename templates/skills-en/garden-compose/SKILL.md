---
name: garden-compose
description: "Compile source prose plus a short effect request or reference image into faithful, verifiable Garden Compose layouts; use for creation, local tuning and repair."
---
# Garden Compose

Edit only authorized posts/blocks. Advice-only means no writes. Never automatically commit, push, publish, install dependencies, or modify this skill during article work.

## 1. Five Core Rules

1. **Source fidelity**: Preserve wording, order, complete paragraphs, and resources; invent no summaries, numbers or causal arrows. Keep ordinary Markdown when sufficient.
2. **One entry**: Use one garden compose fence. Never ask the author to fill technical forms or write long prompt rules.
3. **Mobile-first ownership**: Every new layout owns narrow-screen usability (`references/mobile-contract.md`). Never shrink body text, cut facts, or force `wrap="nowrap"` across long flows.
4. **Recommended route, not a closed component whitelist**: Pick the closest route first; a missing recipe is not proof of a missing engine capability — compose new structures via `references/composition-patterns.md`.
5. **Real schema & real evidence**: Query `npx --no-install garden ui schema` for exact props, children and icons (save to `.garden` on demand). Missing browser evidence means unverified.

## 2. 30-Second Route Selector (Demand-Load Only What You Need)

Read `references/visual-selection.md` and `references/mobile-contract.md` before choosing a route:

| Reader question / content relation | Recommended route | Reference to load |
|---|---|---|
| Ordinary prose / list / table | Keep ordinary Markdown (`<markdown>` island inside a scene) | — |
| Independent peer categories | `equal-cards`: `<grid cols={N}>` + `<card border="subtle" background="transparent">` | `references/layout-recipes.md` |
| Icon rail + multi-paragraph entries | `icon-rail`: `<stack>` of `<row wrap="nowrap"><icon/><group>…</group></row>` + `<divider/>` | `references/layout-recipes.md` |
| Source-backed numbers + units | `metric` (invent no values; prose-only peers stay `equal-cards`) | `references/layout-recipes.md` |
| Title + trailing badge | `<row align="center" justify="between" wrap="nowrap"><title align="start">…</title><badge>…</badge></row>` | `references/layout-recipes.md` |
| Sequence / branch / compare / sequence diagram / tabs | `flow-row`/`flow-stack`/`steps`/`fan`/`join`/`compare`/`lanes`/`tabs` | `references/composition-patterns.md` |
| 2D spatial geometry (sliding window, pointers, ring buffer, state arcs, branch rail) | Compose title/prose + safe `<svg viewBox="0 0 660 H">` vector island | `references/svg-patterns.md` |
| Parameterized model / chart / reactive `<svg>` | Play mode (`---` + `{@body}` + controls / charts / dynamic `<svg>`; `caption:` optional) | `references/static-play.md` |
| Rich multi-zone interactive cards / animations / custom DOM | Multi-line `<sandbox title="..." preset="editorial">` (`<template>`/`<style>`/`<script>`/`<fallback>`) | `references/sandbox-editorial.md` |

For unfamiliar layouts or reference images also load `references/rendering-model.md` (for screenshot / ChatGPT card replication, use the `gpt-picture-to-garden` skill). Frames (`references/frames.md`) and colors (`references/colors.md`) are orthogonal — keep the same component family on local micro-edits.

## 3. Top 8 Traps (❌ → ✅)

1. **❌ Unknown static attributes** (`<stack direction="row">`, `bg="..."`, `space={2}`, `p={3}`) → **✅ Rejected at validation**: use `<row>`, `background`/`backgroundColor`, `gap`, `padding`.
2. **❌ Using `<grid>` in Play or naming state variables after builtins** → **✅** Use `<columns>` in Play; avoid `sum`/`min`/`max`/`avg`/`len`/`round`/`range` as variable names (use `winSum`/`total`/`cnt`).
3. **❌ Assuming `<title>` always jumps above `<svg>` in `<card>`** → **✅** `<card>` preserves authored order when `<svg>` precedes `<title>`; `<title>` accepts `size="sm|md|lg|xl"` and `align`.
4. **❌ Oversized `<svg>` viewBox with tiny text, or fixed light fill under `var(--ink)`** → **✅** Use `viewBox="0 0 660 H"` with `12–15` font sizes; use `color-mix(in srgb, <accent> 14%, var(--paper, #faf9f5))` so both light and dark modes stay legible.
5. **❌ Arc paths crossing text, or mismatched arrow marker colors** → **✅** Place arc labels on the convex outer side with `>= 14` clearance; define a matching `<marker>` per edge color (local `#id`s are auto-scoped).
6. **❌ Missing `viewBox` or disallowed SVG tags** → **✅** Positive numeric `viewBox` is required; no `<script>`, `<foreignObject>`, `<image>`, `<style>`, animation, or external URLs.
7. **❌ Putting `wrap="nowrap"` on a flow row** → **✅** Leave default `wrap` so narrow screens reflow vertically and rotate right arrows downward; use `nowrap` only on local `icon-rail` or title+badge rows.
8. **❌ Hand-overwriting the whole post or omitting `--base`** → **✅** Always follow the 4-step workflow below.

## 4. Write, Check & Repair (`references/workflow.md`)

```sh
node .agents/skills/garden-compose/scripts/scan.mjs content/posts/post.md
node .agents/skills/garden-compose/scripts/apply.mjs content/posts/post.md --at LINE --base HASH --file /tmp/replacement.md
node .agents/skills/garden-compose/scripts/check.mjs content/posts/post.md
```

**Error-code quick fix**:
- `compose-uncompiled`: Plain natural-language draft → keep `<intent>…</intent>` and add compiled Compose markup after it.
- `compose-invalid`: Unknown tag or static attribute → follow the hint in the diagnostic message.
- `compose-svg`: Missing positive `viewBox`, disallowed SVG tag/attr, or external URL → follow `references/svg-patterns.md`.
- `compose-content`: Disallowed tag/style/event in `<markdown>` or `<html>` island → keep safe article content only.
- `compose-dil` / `ui-expr`: Restricted expression syntax or reserved variable name (`sum`/`min`/`max`) → simplify expression and rename variable.
- `ui-prop` / `ui-children` / `ui-bind`: Invalid Play prop/child/binding → inspect `references/static-play.md` or `npx --no-install garden ui schema`.

## 5. Verification Boundaries

Measure host widths and padding before blaming source length; body text inherits the actual article typography. Validate narrow widths, enlarged body text, and complete-theme light + dark modes (for interactive blocks / `<sandbox>`, also verify homepage Link entry, re-entry, history, and direct links). Report structure/parse, render, and browser geometry/interaction separately; missing evidence means unverified. Scripts use only the installed local engine — no downloads, default model calls, or full catalog dumps.
