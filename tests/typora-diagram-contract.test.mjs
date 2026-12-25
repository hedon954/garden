import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  claimMermaidDiagramPanel,
  collapseGardenFence,
  focusGardenFence,
  isGardenDiagramLang,
  isMermaidDiagramLang,
  patchDiagramRenderer,
  resolveDiagramFenceLang,
  resolveDiagramFenceSource,
  shouldOpenSourceOnClick,
  upgradeGardenFenceElement,
} from "../ui/garden/typora-diagram-contract.mjs";

function makeClassList(initial = []) {
  const set = new Set(initial);
  return {
    add(...names) { for (const n of names) set.add(n); },
    remove(...names) { for (const n of names) set.delete(n); },
    contains(name) { return set.has(name); },
    values() { return [...set]; },
  };
}

function makeFence({ lang = "garden compose", cid = "n12", classes = ["md-fences"], marginBottom = "", cm = null } = {}) {
  return {
    classList: makeClassList(classes),
    style: { marginBottom },
    getAttribute(name) {
      if (name === "lang") return lang;
      if (name === "cid") return cid;
      return null;
    },
    querySelector(sel) {
      if (sel === ".CodeMirror" && cm) return { CodeMirror: cm };
      return null;
    },
  };
}

describe("Typora Garden diagram Mermaid-parity contract", () => {
  test("isGardenDiagramLang matches garden, garden compose, and #id variants while ignoring other languages", () => {
    assert.equal(isGardenDiagramLang("garden"), true);
    assert.equal(isGardenDiagramLang("garden compose"), true);
    assert.equal(isGardenDiagramLang("garden compose #fig-four-parts"), true);
    assert.equal(isGardenDiagramLang("  Garden Compose #demo  "), true);
    assert.equal(isGardenDiagramLang("mermaid"), false);
    assert.equal(isGardenDiagramLang("gardening"), false);
    assert.equal(isGardenDiagramLang(""), false);
    assert.equal(isMermaidDiagramLang("mermaid"), true);
    assert.equal(isMermaidDiagramLang(" Mermaid "), true);
    assert.equal(isMermaidDiagramLang("garden"), false);
  });

  test("upgradeGardenFenceElement adds Mermaid diagram classes and clears stale inline marginBottom without focusing", () => {
    const fence = makeFence({ lang: "garden compose #fig-1", marginBottom: "440px" });
    assert.equal(upgradeGardenFenceElement(fence), true);
    assert.equal(fence.classList.contains("md-diagram"), true);
    assert.equal(fence.classList.contains("md-fences-advanced"), true);
    assert.equal(fence.classList.contains("garden-typora-fence"), true);
    assert.equal(fence.classList.contains("md-focus"), false);
    assert.equal(fence.style.marginBottom, "");

    const nonGarden = makeFence({ lang: "typescript", marginBottom: "20px" });
    assert.equal(upgradeGardenFenceElement(nonGarden), false);
    assert.equal(nonGarden.classList.contains("md-fences-advanced"), false);
    assert.equal(nonGarden.style.marginBottom, "20px");
  });

  test("focusGardenFence routes focus through Typora editor.refocus(cid) and focuses CodeMirror without leaving marginBottom", () => {
    const calls = [];
    const cm = {
      refresh() { calls.push("cm.refresh"); },
      focus() { calls.push("cm.focus"); },
    };
    const fence = makeFence({ cid: "n42", marginBottom: "380px" });
    const editor = {
      fences: { getCm(cid) { calls.push(`getCm:${cid}`); return cm; } },
      refocus(cid) {
        calls.push(`refocus:${cid}`);
        fence.classList.add("md-focus");
      },
    };
    assert.equal(focusGardenFence({ fence, editor }), true);
    assert.deepEqual(calls, ["getCm:n42", "refocus:n42", "cm.refresh", "cm.focus"]);
    assert.equal(fence.classList.contains("md-fences-advanced"), true);
    assert.equal(fence.classList.contains("md-focus"), true);
    assert.equal(fence.style.marginBottom, "");
  });

  test("shouldOpenSourceOnClick ignores interactive controls inside root, while ancestor #write[tabindex=-1] never suppresses preview clicks", () => {
    const insideBtn = { tag: "button" };
    const outsideWrite = { tag: "div", id: "write", tabindex: "-1" };
    const root = { contains(el) { return el === insideBtn; } };

    const controlTarget = { closest(sel) { return sel.includes("button") ? insideBtn : null; } };
    const textInsideWriteTarget = { closest() { return outsideWrite; } };
    const plainTextTarget = { closest() { return null; } };

    assert.equal(shouldOpenSourceOnClick(controlTarget, { root }), false);
    assert.equal(shouldOpenSourceOnClick(textInsideWriteTarget, { root }), true);
    assert.equal(shouldOpenSourceOnClick(plainTextTarget, { root }), true);
  });

  test("collapseGardenFence blurs CodeMirror, refocuses a non-fence neighbor, and clears md-focus and marginBottom", () => {
    const calls = [];
    const cm = {
      getInputField() {
        return { blur() { calls.push("blur"); } };
      },
    };
    const neighborFence = makeFence({ cid: "n43", classes: ["md-fences"] });
    const neighborProse = {
      classList: makeClassList(["md-end-block"]),
      getAttribute(name) { return name === "cid" ? "n44" : null; },
      nextElementSibling: null,
    };
    neighborFence.nextElementSibling = neighborProse;
    const fence = makeFence({ cid: "n42", classes: ["md-fences", "md-fences-advanced", "md-focus"], marginBottom: "200px", cm });
    fence.nextElementSibling = neighborFence;
    const editor = {
      focusCid: "n42",
      fences: { syncToNode(cid) { calls.push(`sync:${cid}`); } },
      refocus(cid) {
        calls.push(`refocus:${cid}`);
        this.focusCid = cid;
      },
    };
    assert.equal(collapseGardenFence({ fence, editor }), true);
    assert.deepEqual(calls, ["sync:n42", "blur", "refocus:n44"]);
    assert.equal(fence.classList.contains("md-focus"), false);
    assert.equal(fence.style.marginBottom, "");
    assert.equal(editor.focusCid, "n44");
  });

  test("patchDiagramRenderer routes `garden compose #id` and mermaid updateDiagram calls to Garden renderers", () => {
    const calls = [];
    class FakeDiagrams {
      updateDiagram(cid) {
        calls.push(`native:${cid}`);
      }
    }
    FakeDiagrams.isDiagramType = (lang) => lang === "mermaid";
    const nodes = new Map([
      ["n1", { get(k) { return k === "lang" ? "garden compose #fig-four-parts" : "<card><text>ok</text></card>"; } }],
      ["n2", { get(k) { return k === "lang" ? "mermaid" : "graph LR; A-->B"; } }],
    ]);
    const editor = {
      diagrams: new FakeDiagrams(),
      getNode(cid) { return nodes.get(cid); },
    };

    const dispose = patchDiagramRenderer({
      editor,
      renderFence(cid) { calls.push(`garden:${cid}`); },
      renderMermaidFence(cid, fallback) {
        calls.push(`mermaid:${cid}`);
        if (cid === "missing") fallback();
      },
    });

    assert.equal(FakeDiagrams.isDiagramType("garden compose #fig-four-parts"), true);
    assert.equal(FakeDiagrams.isDiagramType("mermaid"), true);
    assert.equal(resolveDiagramFenceLang({ cid: "n1", editor }), "garden compose #fig-four-parts");
    assert.equal(resolveDiagramFenceSource({ cid: "n1", editor }), "<card><text>ok</text></card>");

    editor.diagrams.updateDiagram("n1");
    editor.diagrams.updateDiagram("n2");
    assert.deepEqual(calls, ["garden:n1", "mermaid:n2"]);

    dispose();
    assert.equal(FakeDiagrams.isDiagramType("garden compose #fig-four-parts"), false);
    editor.diagrams.updateDiagram("n1");
    editor.diagrams.updateDiagram("n2");
    assert.deepEqual(calls, ["garden:n1", "mermaid:n2", "native:n1", "native:n2"]);
  });

  test("claimMermaidDiagramPanel detaches a Typora-owned panel to abort queued native renders, then reuses the Garden panel", () => {
    let attached = null;
    const makePanel = (id) => {
      const panel = {
        id,
        dataset: {},
        connected: false,
        replaceWith(next) {
          panel.connected = false;
          next.connected = true;
          attached = next;
        },
      };
      return panel;
    };
    const fence = {
      querySelector(sel) {
        return sel === ".md-diagram-panel" ? attached : null;
      },
      append(panel) {
        panel.connected = true;
        attached = panel;
      },
    };

    const nativePanel = makePanel("native");
    fence.append(nativePanel);
    assert.equal(nativePanel.connected, true);

    let created = 0;
    const gardenPanel = claimMermaidDiagramPanel(fence, () => makePanel(`garden-${++created}`));
    assert.equal(created, 1);
    assert.equal(nativePanel.connected, false);
    assert.equal(attached, gardenPanel);
    assert.equal(gardenPanel.connected, true);
    assert.equal(gardenPanel.dataset.gardenMermaid, "1");

    const reused = claimMermaidDiagramPanel(fence, () => makePanel(`garden-${++created}`));
    assert.equal(reused, gardenPanel);
    assert.equal(created, 1);
  });
});
