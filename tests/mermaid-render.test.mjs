import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { gardenMermaidTheme, polishMermaidSvg, prepareMermaidSource, renderGardenMermaid } from "../ui/garden/mermaid-render.mjs";

function clusterRects(svg) {
  const rects = new Map();
  for (const match of svg.matchAll(/<g class="cluster" data-id="([^"]+)"[^>]*><rect\b([^>]*)>/gu)) {
    const attrs = match[2];
    const num = (name) => Number(new RegExp(`\\b${name}="([^"]+)"`, "u").exec(attrs)?.[1]);
    rects.set(match[1], { x: num("x"), y: num("y"), width: num("width"), height: num("height") });
  }
  return rects;
}

describe("Garden Mermaid source and SVG polish", () => {
  test("prepareMermaidSource strips classDef and style unless garden-keep-style is set", () => {
    const source = "flowchart TD\n  classDef hot fill:#f00\n  style A fill:#0f0\n  A --> B\n";
    assert.equal(prepareMermaidSource(source).includes("classDef"), false);
    assert.equal(prepareMermaidSource(source).includes("style A"), false);
    assert.match(prepareMermaidSource(source), /A --> B/u);
    const kept = `%% garden-keep-style\n${source}`;
    assert.equal(prepareMermaidSource(kept).includes("classDef hot"), true);
  });

  test("polishMermaidSvg rounds node boxes and writes a natural size from viewBox", () => {
    const svg =
      '<svg viewBox="0 0 320 180" width="100%" style="max-width:320px;"><g class="node default"><rect x="0" y="0" width="80" height="40"/></g><g class="cluster"><rect x="0" y="0" width="120" height="90"/></g><rect class="actor" width="150" height="65"/></svg>';
    const polished = polishMermaidSvg(svg);
    assert.match(polished, /<g class="node default"><rect[^>]*rx="8"/u);
    assert.match(polished, /<g class="cluster"><rect[^>]*rx="10"/u);
    assert.match(polished, /<svg\b[^>]*\bwidth="320"/u);
    assert.match(polished, /<svg\b[^>]*\bheight="180"/u);
    assert.match(polished, /<rect class="actor" width="150" height="65"/u);
  });

  test("vertical subgraphs with wide titles keep compact height in both BT and TD layouts", async () => {
    const btSource = `flowchart BT
      subgraph E["Episodic Subgraph · 情景记忆"]
        E1["对话记录 1"]
        E2["对话记录 2"]
        E3["用户行为事件"]
      end
      subgraph C["Community Subgraph · 群组摘要"]
        C1["Hedon 的数码消费偏好"]
      end
      E1 --> C1
      E2 --> C1
      E3 --> C1
    `;
    const bt = await renderGardenMermaid(btSource, { id: "test-bt-compact" });
    const btClusters = clusterRects(bt.svg);
    assert.ok(btClusters.get("C").height < 140, `BT cluster C height bloated to ${btClusters.get("C").height}`);
    assert.ok(btClusters.get("E").height < 140, `BT cluster E height bloated to ${btClusters.get("E").height}`);
    assert.ok(btClusters.get("C").width >= 240, `BT cluster C too narrow for title: ${btClusters.get("C").width}`);

    const tdSource = `flowchart TD
      subgraph G["Very Long Vertical Subgraph Title For Regression Check"]
        A["短节点"]
      end
      B["外部节点"] --> A
    `;
    const td = await renderGardenMermaid(tdSource, { id: "test-td-compact" });
    const tdClusters = clusterRects(td.svg);
    assert.ok(tdClusters.get("G").height < 140, `TD cluster G height bloated to ${tdClusters.get("G").height}`);
    assert.ok(tdClusters.get("G").width > 300, `TD cluster G did not widen for title: ${tdClusters.get("G").width}`);
  });

  test("nested vertical subgraphs widen outer frames around widened inner frames without height bloat", async () => {
    const nested = `flowchart BT
      subgraph Outer["这是一个很长的外层子图标题 Outer Subgraph"]
        subgraph Inner["这是一个很长的内层子图标题 Inner Subgraph"]
          X["A"]
        end
      end
      Y["B"] --> X
    `;
    const result = await renderGardenMermaid(nested, { id: "test-nested-bt" });
    const clusters = clusterRects(result.svg);
    const outer = clusters.get("Outer");
    const inner = clusters.get("Inner");
    assert.ok(inner.height < 140, `Inner height bloated to ${inner.height}`);
    assert.ok(outer.height < 210, `Outer height bloated to ${outer.height}`);
    assert.ok(outer.x < inner.x && outer.x + outer.width > inner.x + inner.width, "Outer must enclose widened Inner");
  });

  test("A1 theme keeps paper node fill separated from cluster well in both light and dark modes", () => {
    const light = gardenMermaidTheme({ dark: false });
    assert.equal(light.mainBkg, light.background);
    assert.notEqual(light.mainBkg.toLowerCase(), "#ffffff");
    assert.notEqual(light.mainBkg, light.clusterBkg);

    const dark = gardenMermaidTheme({ dark: true });
    assert.equal(dark.mainBkg, dark.background);
    assert.notEqual(dark.mainBkg, dark.clusterBkg);
  });
});
