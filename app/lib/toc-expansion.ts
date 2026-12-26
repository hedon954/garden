export type TocHeading = { depth: number; text: string; id: string; no?: string };
export type TocNode = TocHeading & { children: TocNode[] };
export type TocExpansion =
  | { mode: "follow" }
  | { mode: "all" }
  | { mode: "manual"; overrides: ReadonlyMap<string, boolean> };

export function nestHeadings(headings: readonly TocHeading[]): TocNode[] {
  const roots: TocNode[] = [], stack: TocNode[] = [];
  for (const heading of headings) {
    const node: TocNode = { ...heading, children: [] };
    let parent = stack.at(-1);
    while (parent && parent.depth >= node.depth) {
      stack.pop();
      parent = stack.at(-1);
    }
    if (parent) parent.children.push(node);
    else roots.push(node);
    stack.push(node);
  }
  return roots;
}

function expandableIds(tree: readonly TocNode[]): string[] {
  const ids: string[] = [];
  const visit = (nodes: readonly TocNode[]) => {
    for (const node of nodes) {
      if (node.children.length) ids.push(node.id);
      visit(node.children);
    }
  };
  visit(tree);
  return ids;
}

// The nearest shallower heading is the parent even when heading ranks skip.
// Follow opens only the active path. A manual toggle pins that one section;
// untouched descendants and siblings keep following the reader.
export function expandedTocSections(tree: readonly TocNode[], state: TocExpansion, activeId?: string): ReadonlySet<string> {
  const expanded = new Set<string>();
  function visit(nodes: readonly TocNode[]): boolean {
    let containsActive = false;
    for (const node of nodes) {
      const onPath = visit(node.children) || node.id === activeId;
      if (node.children.length) {
        const pinned = state.mode === "manual" ? state.overrides.get(node.id) : undefined;
        if (state.mode === "all" || (pinned ?? onPath)) expanded.add(node.id);
      }
      containsActive ||= onPath;
    }
    return containsActive;
  }
  visit(tree);
  return expanded;
}

// Pin only the clicked section. Expand-all first records every open branch,
// then the click can close one of them without dropping the rest.
export function toggleTocSection(
  tree: readonly TocNode[],
  state: TocExpansion,
  expanded: ReadonlySet<string>,
  id: string,
): TocExpansion {
  const overrides = new Map<string, boolean>();
  if (state.mode === "all") {
    for (const nodeId of expandableIds(tree)) overrides.set(nodeId, true);
  } else if (state.mode === "manual") {
    for (const [nodeId, open] of state.overrides) overrides.set(nodeId, open);
  }
  overrides.set(id, !expanded.has(id));
  return { mode: "manual", overrides };
}
