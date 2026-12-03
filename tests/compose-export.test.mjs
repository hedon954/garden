import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_EXPORT_NAME, EXPORT_BUTTON_CLASS, exportName, exportPlan } from "../ui/garden/compose-export.mjs";

function node(matchers, children = []) {
  const el = {
    children,
    matches(selector) { return matchers.includes(selector); },
    querySelector(selector) {
      for (const child of el.children) {
        if (child.matches(selector)) return child;
        const found = child.querySelector(selector);
        if (found) return found;
      }
      return null;
    },
    querySelectorAll(selector) {
      const found = [];
      for (const child of el.children) {
        if (child.matches(selector)) found.push(child);
        found.push(...child.querySelectorAll(selector));
      }
      return found;
    },
    cloneNode() {
      return node(matchers, el.children.map((child) => child.cloneNode(true)));
    },
    remove() {
      for (const parent of el.parents) parent.children = parent.children.filter((child) => child !== el);
    },
    parents: [],
  };
  for (const child of children) child.parents.push(el);
  return el;
}

test("exportPlan skips file cards and draws the diagram without its title row", () => {
  assert.deepEqual(exportPlan(null), { export: false });
  assert.deepEqual(exportPlan(node([])), { export: false });

  const file = node(["figure.g-compose"], [
    node([".g-compose-body"], [node(["[data-garden-file]"])]),
  ]);
  assert.deepEqual(exportPlan(file), { export: false });

  const frameless = node(["figure.g-compose", '[data-frame="none"]'], [
    node([".g-compose-body"], [node([".g-compose-card"])]),
  ]);
  assert.deepEqual(exportPlan(frameless), { export: false });

  const card = node([".g-compose-card"]);
  const figure = node(["figure.g-compose"], [
    node([".g-compose-body"], [
      node([".g-compose-head"], [node([`button.${EXPORT_BUTTON_CLASS}`])]),
      card,
    ]),
  ]);
  const plan = exportPlan(figure);
  assert.equal(plan.export, true);
  assert.notEqual(plan.root, figure);
  assert.equal(plan.root.matches("figure.g-compose"), false);
  assert.equal(plan.root.querySelector(".g-compose-head"), null);
  assert.equal(plan.root.querySelector(`button.${EXPORT_BUTTON_CLASS}`), null);
  assert.equal(plan.root.querySelector(".g-compose-card"), plan.root.children.find((child) => child.matches(".g-compose-card")));
});

test("exportName uses the title and falls back when it is empty", () => {
  assert.equal(exportName("滑动窗口"), "滑动窗口.png");
  assert.equal(exportName("  a / b:*c  "), "a bc.png");
  assert.equal(exportName(""), DEFAULT_EXPORT_NAME);
  assert.equal(exportName("   "), DEFAULT_EXPORT_NAME);
  assert.equal(exportName(null), DEFAULT_EXPORT_NAME);
});
