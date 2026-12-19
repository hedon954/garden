---
name: gpt-picture-to-garden
description: "Convert ChatGPT screenshots, interactive AppBlock cards, or reference infographics into verifiable Garden Compose (Static primitives / Play+SVG / multi-line <sandbox preset=\"editorial\">) with paper-native surfaces, relative zone contrast, and side-by-side browser verification."
---
# GPT Picture → Garden Compose

Compile reference screenshots, generated infographics, or ChatGPT interactive widgets into verifiable `garden compose` blocks. Follow [garden-compose](../garden-compose/SKILL.md) for scanning, applying (`--base`), and validation. Edit only authorized files; never auto-commit, push, or publish.

## 1. Five Rules

1. **Read the image and surrounding prose first**: Extract every visible label, metric, color role, zone boundary, connector, and interactive state. Preserve source facts without inventing data or hiding required prose inside collapsed `<note>` blocks.
2. **Pick the right tier instead of forcing one DSL**:
   - **Tier 1 · Static Compose + `<svg>`**: architecture diagrams, comparison cards, file trees, clean borderless tables (`<table variant="clean">`), colored `<icon color="...">`, compact `<grid>` photo rows, and 2D schematics.
   - **Tier 2 · Play + reactive `<svg>`**: sliders/choices driving formulas, charts (`yFormat="duration"`, `selected`), sliders with `ticks`, and reactive vector geometry.
   - **Tier 3 · First-class `<sandbox preset="editorial">`**: multi-zone ChatGPT interactive cards (per-row remove/restore actions, DOM-measured curved dashed arrows, task dropdown filters, split card-to-JSON payload inspectors, multi-pane event simulators, or looping animations). Use multi-line `<sandbox>` (`<template>`, `<style>`, `<script>`, `<fallback>`) rather than forcing Play form controls into a rigid wall.
3. **Transparent paper canvas + calibrated relative zone tints + single outer border**:
   - Never paint stark `#ffffff` or colored full-card sticker backgrounds over Garden's `--paper`. Keep primary areas transparent.
   - Preserve structural zone separation (e.g., right inspector panes, middle memory bands, adopted KB rows) with subtle `color-mix(..., var(--paper))` tints (~3%–5% delta) bleeding cleanly to the outer rounded border, lifting nested cards back to `var(--paper)`.
   - Use a single clean outer border (`frame: none` + inner `.panel` for `<sandbox>`) so dividers meet outer edges cleanly without double borders.
4. **Measure instead of guessing**: Sample bar ratios, relative contrast against page background, and icon shapes (crop and map to existing Lucide icons like `circle-user`, `bot`, `smartphone`). Keep edge inset, element gap, and vertical alignment independent; fix obvious source misalignments unless told to copy them verbatim.
5. **Keep source files and provide `<fallback>`**: Never delete original asset files; always write a concise `<fallback>` inside `<sandbox>` so full-text search, RSS, and third-party exports keep the meaning.

## 2. Verification Loop

1. Place the original screenshot above the candidate `garden compose` block in a local preview (`make dev`) at the same reading column width.
2. Run `scan.mjs`, `apply.mjs --base`, `check.mjs`, and `npx --no-install garden verify <post.md>`.
3. Verify in a real browser at desktop (~740px) and mobile (375px), in both light and dark themes, exercising interactive toggles/buttons/dropdowns and confirming zero horizontal overflow (`scrollWidth <= clientWidth`).
4. Write the verified fence into the target post, remove any temporary comparison scaffolding, and report structure check and browser verification separately (state **unverified** if skipped).
