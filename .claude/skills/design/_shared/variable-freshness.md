# Shared Fragment: Variable Freshness Check

`figma_get_variables({ refreshCache: true })` does **not** reliably invalidate the MCP cache — the response may still return stale data. Use the async Plugin API via `figma_execute` for guaranteed fresh reads.

---

## Recommended: Fresh Read via figma_execute

For skills that need guaranteed-fresh variable data, use `figma_execute` with the async Plugin API:

```javascript
const collections = await figma.variables.getLocalVariableCollectionsAsync();
const result = [];
for (const collection of collections) {
  const variables = [];
  for (const id of collection.variableIds) {
    const v = await figma.variables.getVariableByIdAsync(id);
    if (v) {
      variables.push({
        id: v.id,
        name: v.name,
        resolvedType: v.resolvedType,
        valuesByMode: v.valuesByMode
      });
    }
  }
  result.push({
    id: collection.id,
    name: collection.name,
    modes: collection.modes,
    variables
  });
}
return result;
```

This always returns live data from the Figma document, bypassing the MCP cache entirely.

---

## When to use each approach

| Approach | Use when |
|----------|----------|
| `figma_execute` (above) | Need guaranteed-fresh data (pull-variables, diff-variables, audit-variables) |
| `figma_get_variables()` | Acceptable to use cached data (status-variables, init Phase 3 first extraction) |

---

## Staleness detection (legacy fallback)

If using `figma_get_variables` and the response contains `cached: true`, print:
> Variable data may be stale (cached: true). For fresh data, the skill will use `figma_execute` with the async Plugin API instead.

Then fall back to the `figma_execute` approach above.
