---
id: 011
title: Module tree state carries over between selected imports
status: open
priority: P3
type: bug
area: client
created: 2026-12-07
---

# 011: Module tree state carries over between selected imports

## Summary

When the user selects a different import, `ImportDetailPanel` re-renders
instead of remounting. So the module filter text stays from the previous
import, and folder expand/collapse state sticks to whichever node lands at the
same array **index** in the new tree.

## Evidence

- `src/client/App.tsx:263`: `<ImportDetailPanel … />` has no `key`.
- `src/client/components/ModuleListView.tsx:131`: `const [filter, setFilter] = useState("")` persists across selections.
- `ModuleListView.tsx:107` and `:185`: `key={idx}` on `TreeNodeComponent`, whose `isExpanded` is local state.
- `buildFileTree` also finds children with `children.find`, which is quadratic for large flat folders. That's minor and worth fixing at the same time.

## Impact

A confusing UI: "0 modules" because an old filter still applies, or folders
collapsed that the user never collapsed.

## Proposed fix

1. In `App.tsx`, key the panel by selection: `` key={`${sourceType}:${packageName}:${importName}`} ``. Or key only `ModuleListView` if the active tab should persist.
2. In `ModuleListView.tsx`, use `node.path` as the key instead of the index.
3. Optionally build the tree with a `Map<string, TreeNode>` per level and sort children (folders first, then name) for a stable order.

## Acceptance criteria

- [ ] Typing a module filter, then selecting another import, clears the filter.
- [ ] Collapsing a folder doesn't affect a different import's tree.
- [ ] If `buildFileTree` is exported, a test covers its output, including ordering.
