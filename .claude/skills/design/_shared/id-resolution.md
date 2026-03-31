# Shared Fragment: Figma ID Resolution

Figma IDs (collectionId, modeId, variableId, nodeId) are **session-specific** — they change across sessions and cannot be cached. This fragment defines the read-first pattern for resolving current IDs before any write operation.

---

## Variable ID Resolution

Before any push-variables operation, build a name→ID resolution map:

### Step 1 — Fetch all Figma variables

Use `figma_execute` for reliable fresh data (not `figma_get_variables` which may be cached):

```javascript
const collections = await figma.variables.getLocalVariableCollectionsAsync();
const result = [];
for (const col of collections) {
  const vars = [];
  for (const varId of col.variableIds) {
    const v = await figma.variables.getVariableByIdAsync(varId);
    vars.push({
      id: v.id,
      name: v.name,
      resolvedType: v.resolvedType,
      valuesByMode: v.valuesByMode
    });
  }
  result.push({
    id: col.id,
    name: col.name,
    modes: col.modes,
    defaultModeId: col.defaultModeId,
    variables: vars
  });
}
return result;
```

### Step 2 — Build resolution map

From the fetched data, build a lookup structure:

```
{
  collections: {
    "<collection-name>": {
      id: "<collectionId>",
      modes: { "<mode-name>": "<modeId>", ... },
      variables: {
        "<variable-name>": {
          id: "<variableId>",
          type: "<resolvedType>",
          currentValues: { "<modeId>": <value>, ... }
        }
      }
    }
  }
}
```

### Step 3 — Match CSS var names to Figma variable names

CSS custom property naming convention (from token build pipeline):
- Root Colors: `--root-{scale}-{stop}` → Figma name: `{scale}/{stop}` in "Root Colors" collection
- Semantic: `--color-{path-with-dashes}` → Figma name: `{path/with/slashes}` in "Color" collection
- Other collections follow: `--{collection-prefix}-{path-with-dashes}` → `{path/with/slashes}`

**Conversion rule:** Replace `-` separators with `/` to reconstruct the Figma variable path. The collection prefix maps to the collection name.

---

## Component NodeId Resolution

For push-components, resolve the current nodeId:

1. `figma_search_components(query: "<ComponentName>")` — always search fresh
2. If multiple results, match by exact `figmaComponentName` from `design-gen.registry.json`
3. Record `nodeId` and `componentKey`

---

## Error Handling

| Condition | Action |
|-----------|--------|
| Variable name not found in Figma | Mark as "addition" — will be created, not updated |
| Collection not found | Create it first (for push-variables bootstrap) |
| Multiple Figma variables match one CSS var name | Warn and skip — require manual disambiguation |
| nodeId search returns no results | Stop and tell user the component may have been renamed or deleted in Figma |
