---
id: 018
title: Component Graph tab is a placeholder
status: open
priority: P3
type: feature
area: client
created: 2026-12-07
---

# 018: Component Graph tab is a placeholder

## Summary

The detail panel has a "Component Graph" tab that always shows "In
development". The file keeps ~400 lines of hard-coded mock graph data and the
commented-out `ReactFlow` rendering (commit `ac6e599` "Temporarily disable
graph view").

## Evidence

- `src/client/components/ComponentGraphView.tsx`: `mockGraphData`, `void selectedPackage; void mockGraphData;`, and a commented-out JSX block.
- `src/client/components/ImportDetailPanel.tsx`: the "graph" tab renders it.

## Impact

A visible unfinished feature. The `reactflow` dependency stays only for this
placeholder.

## Proposed fix

Decide between:

**A. Build it.** Graph of the importing modules for the selected import:
- nodes are files from `imports[sourceType][package][member]`, plus their internal importers from `imports.internal`;
- edges are internal import relationships.

  Build the graph in a pure, tested `lib/graph.ts` function from `AnalyzeResult`, with no mock data. Lay it out with a simple layered algorithm or a small layout library, and render with `reactflow`. Use theme tokens (`var(--primary)`, etc.) as the existing styles do.

**B. Hide it.** Remove the tab and `ComponentGraphView.tsx` until it's planned, and drop `reactflow` (013).

## Acceptance criteria

- [ ] A: the graph renders real data for any selected import, the builder is unit-tested, and the mock data is deleted.
- [ ] B: the tab, the component and `reactflow` are removed. Docs no longer mention the placeholder.

## Related

- [013](013-remove-unused-dependencies.md)
