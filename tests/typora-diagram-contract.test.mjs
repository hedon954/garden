import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  collapseGardenFence,
  focusGardenFence,
  isGardenDiagramLang,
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

  test("collapseGardenFence blurs CodeMirror, syncs node, clears md-focus and marginBottom", () => {
    const calls = [];
    const cm = {
      getInputField() {
        return { blur() { calls.push("blur"); } };
      },
    };
    const fence = makeFence({ cid: "n42", classes: ["md-fences", "md-fences-advanced", "md-focus"], marginBottom: "200px", cm });
    const editor = {
      focusCid: "n42",
      fences: { syncToNode(cid) { calls.push(`sync:${cid}`); } },
    };
    assert.equal(collapseGardenFence({ fence, editor }), true);
    assert.deepEqual(calls, ["sync:n42", "blur"]);
    assert.equal(fence.classList.contains("md-focus"), false);
    assert.equal(fence.style.marginBottom, "");
    assert.equal(editor.focusCid, null);
  });
});
