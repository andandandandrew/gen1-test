# Shared Fragment: Component Resolution

Search for the component in Figma and record the session-fresh nodeId.

---

## Bulk-Fetch Mode

**If `figmaNodeId` and `componentKey` are provided in subagent context:** Skip the search. Use the provided values directly. Print: "Using provided nodeId (bulk-fetch mode)."

Proceed to the next step.

---

## Standard Resolution

Call:
```
figma_search_components(query: "<ComponentName>")
```

**Critical:** NodeIds are session-specific — they become stale across conversations. Never reuse nodeIds from memory, `progress.md`, or previous sessions. Always search fresh.

### Cold Cache Fallback

If `figma_search_components` returns **0 results** (empty `results` array), the design system cache may be cold. This happens when the plugin was just connected, the file was switched, or extraction timed out on a large file.

Fall back to a direct Plugin API query:

```
figma_execute(code: `
  const componentSets = figma.root.findAllWithCriteria({ types: ['COMPONENT_SET'] });
  const match = componentSets.find(cs => cs.name.toLowerCase() === '<ComponentName>'.toLowerCase());
  if (match) {
    return { name: match.name, id: match.id, key: match.key, childCount: match.children.length };
  }
  // Partial match
  const partial = componentSets.find(cs => cs.name.toLowerCase().includes('<ComponentName>'.toLowerCase()));
  if (partial) {
    return { name: partial.name, id: partial.id, key: partial.key, childCount: partial.children.length };
  }
  return null;
`)
```

If the fallback finds the component, use the returned `id` as `nodeId` and `key` as `componentKey`. Print: "Component found via Plugin API fallback (design system cache was cold)."

If the fallback also returns null, proceed to the Not-Found Fallback below.

### Not-Found Fallback

If no match is found via either path:
1. Try searching with `figmaComponentName` from registry (if a registry entry exists)
2. Try a partial name (first word only)

If still not found, **stop** and tell the user:
> Component `<ComponentName>` not found in Figma. Check that the name matches a published component and try again.

Record `nodeId` and `componentKey` from the result.

---

## Why `figma_search_components` first

`figma_search_components` is preferred because it uses the MCP's cached index — faster and returns richer metadata (categories, descriptions). The `figma_execute` fallback bypasses the cache and queries the Plugin API directly via `figma.root.findAllWithCriteria()`, which always works but returns less metadata. Both produce valid session-fresh nodeIds.
