# Shared Fragment: Alias Extraction from Figma Variables

Extracts `VARIABLE_ALIAS` chain metadata from all Figma variable collections and writes `figma-aliases.json`. This preserves the 3-layer token architecture where semantic tokens reference root tokens via `var(--root-*)` instead of raw hex.

## When to use

- During init Phase 3 (fresh extraction — alias file does not yet exist)
- During pull-variables (re-extraction to prevent alias drift when variables change)

## Extraction Strategy

**Split by collection** to avoid large MCP response handling issues. Run one `figma_execute` call per collection. After each call, save the result immediately using the Write tool. Finally, merge all per-collection results into the final `figma-aliases.json`.

**Important:** Always use the Write tool to save extraction results to disk. Never attempt heredoc piping or shell redirection for JSON larger than 100 lines. The `figma_execute` result is returned inline and must be captured and written explicitly.

## Extraction Script

Run via `figma_execute` — **one call per collection**. Pass the collection name as a parameter to filter:

```javascript
const collections = await figma.variables.getLocalVariableCollectionsAsync();
const aliasMap = {};

function collectionPrefix(name) {
  // MUST mirror build-tokens.mjs collectionPrefix()
  const map = {
    'Color': 'color',
    'Sizes': 'sizes',
    'Typography': 'typography',
    'Root Colors': 'root'
  };
  return map[name] || name.toLowerCase().replace(/\s+/g, '-');
}

for (const col of collections) {
  const colAliases = {};

  for (const varId of col.variableIds) {
    const v = await figma.variables.getVariableByIdAsync(varId);
    if (!v) continue;

    const varAliases = {};

    for (const [modeId, val] of Object.entries(v.valuesByMode)) {
      if (val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS') {
        const target = await figma.variables.getVariableByIdAsync(val.id);
        if (!target) continue;

        const targetCol = collections.find(c => c.variableIds.includes(target.id));
        const targetPrefix = collectionPrefix(targetCol?.name || 'unknown');

        const mode = col.modes.find(m => m.modeId === modeId);
        const modeName = mode?.name || modeId;
        const modeKey = /light/i.test(modeName) ? 'light'
                      : /dark/i.test(modeName) ? 'dark'
                      : modeName;

        varAliases[modeKey] = { alias: `${targetPrefix}:${target.name}` };
      }
    }

    if (Object.keys(varAliases).length > 0) {
      colAliases[v.name] = varAliases;
    }
  }

  if (Object.keys(colAliases).length > 0) {
    aliasMap[col.name] = colAliases;
  }
}

return JSON.stringify(aliasMap, null, 2);
```

## Per-Collection Workflow

1. First, call `figma_execute` with a lightweight script to get collection names:
   ```javascript
   const cols = await figma.variables.getLocalVariableCollectionsAsync();
   return JSON.stringify(cols.map(c => ({ name: c.name, varCount: c.variableIds.length })));
   ```

2. For each collection returned, run the extraction script above (filtered to that collection). After each call:
   - Capture the returned JSON string
   - Use the **Write tool** to save to a temp file: `<tokensSource>/../_alias-chunk-<CollectionName>.json`
   - Print: `"Extracted [N] aliases from [CollectionName]"`

3. After all collections are extracted, merge the chunks:
   - Read each `_alias-chunk-*.json` file
   - Combine into a single object keyed by collection name
   - Write the merged result to the final `figma-aliases.json` path
   - Delete the temporary chunk files

This approach avoids a single massive MCP response and ensures each chunk is safely persisted via the Write tool.

## Output Format

```json
{
  "<CollectionName>": {
    "<variable/path>": {
      "light": { "alias": "<prefix>:<target/path>" },
      "dark": { "alias": "<prefix>:<target/path>" }
    }
  }
}
```

- Prefix `root:` = alias targets a Root Colors variable -> emits `var(--root-*)`
- Prefix `color:` = alias targets another Color variable -> emits `var(--color-*)` (chain alias)
- Single-mode collections (e.g., Typography) use the raw mode name as key (e.g., `"Value"`)

## Write Target

Save to `<paths.tokensSource>/../figma-aliases.json` (resolves to the `tokens/source/` directory alongside `figma-var-collection.json`).

## Safety Checks

Before overwriting, read the existing `figma-aliases.json` if it exists and count entries:

1. **If new count is 0 and previous was non-zero** -> ABORT. Print: "Alias extraction returned 0 entries but the existing file has N entries. Extraction likely failed. Aborting to preserve existing aliases."
2. **If new count < previous count * 0.8** -> WARN but proceed. Print: "Alias count dropped from N to M (< 80% of previous). Verify Figma variable structure has not changed unexpectedly."
3. **Otherwise** -> proceed normally. Print entry count per collection.
