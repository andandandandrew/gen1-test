# Init Phase 3 — Token Extraction

### 3.1 Extract variables from Figma

Call:
```
figma_get_variables({
  enrich: true,
  export_formats: ["css", "tailwind"],
  include_usage: true,
  include_dependencies: true
})
```

<!-- shared: _shared/variable-freshness.md -->

After receiving the response, check for staleness. If the response contains `cached: true`, print the staleness warning from the shared fragment but **proceed anyway** — init is typically the first extraction so staleness is unlikely, but it should be flagged for awareness.

Save the complete raw JSON response verbatim to `<paths.tokensSource>`.

### 3.1b Extract alias chains

<!-- shared: _shared/alias-extraction.md -->

Run the alias extraction script via `figma_execute`. This walks all variable collections for `VARIABLE_ALIAS` entries and writes `figma-aliases.json` with the alias chain metadata.

Save the output to `<paths.tokensSource>/../figma-aliases.json`.

If the extraction returns 0 aliases, print a warning but proceed — some Figma files have no alias chains (e.g., flat token structures without inter-collection references).

**This step MUST complete before 3.2** — `build-tokens.mjs` reads `figma-aliases.json` at build time to emit `var()` references instead of raw hex values.

### 3.2 Build tokens

Run `<commands.tokensBuild>`.

This generates `<paths.tokensCSS>` containing `:root` + `[data-theme="dark"]` + `@theme`.

### 3.3 Completeness check

Verify:
1. Count CSS vars in `:root` vs variable count from Figma collections
2. Every `:root` var has a corresponding `@theme` entry
3. `[data-theme="dark"]` has overrides for all vars that differ between modes

Report any gaps.

### 3.4 Update registry

Update `<registry.path>` → `tokens` section with each collection:
```json
{
  "<CollectionName>": {
    "figmaCollection": "<name from Figma>",
    "sourceFile": "<paths.tokensSource>",
    "aliasFile": "<paths.tokensSource>/../figma-aliases.json (any collection with VARIABLE_ALIAS entries)",
    "cssOutput": "<paths.tokensCSS>",
    "lastSyncedAt": "<current ISO timestamp>",
    "status": "synced"
  }
}
```

### GATE 2

Print:
- Total var count per collection
- Sample values (first 3 vars from each collection)
- Any completeness warnings

Ask: "Review the token output. Confirm to continue."

**Do not proceed until the user confirms.**

Write `design-gen.init-state.json` with `phaseComplete: 3, tokenCount: <count>`.
