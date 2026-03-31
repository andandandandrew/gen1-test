# Workflow: update-docs

Refreshes the parity report, props comparison, and token audit in an existing `.stories.tsx`. Touches only the stories file — not the component implementation.

## Subagent Mode

This workflow can be invoked as a subagent for bulk parity refresh operations.

When invoked as a subagent, the prompt context will include:
```json
{
  "componentName": "Button",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- `autoAccept: true` → skip Step 10 (the approval gate) and go directly to Step 11.
- `autoAccept: false` or absent → normal interactive mode; stop at Step 10 as usual.

**Return payload** when running as a subagent:
```json
{
  "componentName": "<ComponentName>",
  "newScore": 92,
  "previousScore": 85,
  "commitHash": "<sha>"
}
```

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0  — Verify Figma Console MCP + connection
[ ] Step 0b — Read component registry
[ ] Step 1  — Read existing ComponentName.stories.tsx (preserve manual notes)
[ ] Step 2  — Locate component in Figma (fresh nodeId)
[ ] Step 3  — Gather full context (4 parallel calls)
[ ] Step 4  — Read ComponentName.tsx → extract current props interface
[ ] Step 5  — Re-run parity check
[ ] Step 6  — Rebuild propsComparison (Figma ↔ code)
[ ] Step 7  — Rebuild tokenAudit (Tailwind class scan)
[ ] Step 7c — Font loading audit
[ ] Step 8  — Update parityReport in .stories.tsx
[ ] Step 9  — Lint check
[ ] Step 10 — STOP: present diff to user
[ ] Step 11 — (After approval) Commit updated stories file + update registry
```

---

## Step 0 — Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design update-docs <ComponentName>` -->

---

## Step 0b — Read Component Registry

Read `<registry.path>` (`src/design-system/design-gen.registry.json`).

If an entry exists for `<ComponentName>`:
- Note `parityScore` and `lastSyncedAt` — surface these in Step 10 as the "prior state"
- Use `figmaComponentName` as the search term in Step 2 for greater precision

If no entry exists, proceed normally.

---

## Step 1 — Read Existing Stories File

Read `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx`.

If it does not exist, stop and print:
> `<ComponentName>.stories.tsx` not found. Run `/design generate-docs <ComponentName>` to create it first.

Extract and preserve:
- The existing `notes` value (will be appended to, never overwritten)
- All story exports (Default, AllVariants, etc.) — these are unchanged
- The previous parity score (for comparison in Step 10)

---

## Step 2 — Locate Component in Figma (Session-Fresh NodeId)

<!-- shared: _shared/component-resolution.md -->

```
figma_search_components(query: "<ComponentName>")
```

NodeIds are session-specific — never reuse from previous sessions. Record `nodeId` and `componentKey`.

---

## Step 3 — Gather Full Context

<!-- shared: _shared/tool-routing.md -->

Run ALL FIVE in parallel:

```
mcp__claude_ai_Figma__get_design_context(nodeId, fileKey)
  → structural scaffold (do NOT trust token values)
figma_get_component_for_development(nodeId)
  → AUTHORITATIVE
figma_get_component_details(componentKey)
  → AUTHORITATIVE
<!-- shared: _shared/token-value-fetch.md -->
figma_get_token_values()
figma_take_screenshot(nodeId)
```

Use `get_design_context` for structural understanding; figma-console is authoritative for all values. If `get_design_context` is unavailable, proceed without it.

---

## Step 4 — Read Component TSX

Read `<paths.components>/<ComponentName>/<ComponentName>.tsx` and extract:
- The current props interface (all custom props and their types)
- All Tailwind classes used in the JSX
- The root HTML element type

---

## Step 5 — Re-run Parity Check

```
figma_check_design_parity(nodeId, codeSpec: <full ComponentName.tsx source>)
```

Record the new parity score and discrepancies. Always include the CSS var limitation note:
```json
{
  "property": "color resolution",
  "severity": "info",
  "note": "CSS custom properties cannot be resolved to hex by the parity tool. Actual visual match is higher than reported score. Estimated adjusted score: <N>/100."
}
```

---

## Step 6 — Rebuild propsComparison

Rebuild from scratch using current `figma_get_component_details` output and current `.tsx` props interface. Follow the same mapping rules as `generate-docs` Step 5.

---

## Step 7b — Rebuild dependencies

Re-scan all `import` statements in the current `<ComponentName>.tsx` using the same rules as generate-docs Step 5b. Rebuild the `dependencies` array from scratch — do not preserve the previous one as imports may have changed.

---

## Step 7 — Rebuild tokenAudit

Rescan all Tailwind classes in the current `<ComponentName>.tsx`. Follow the same audit rules as `generate-docs` Step 6: read `<paths.tokensCSS>` for the base `@theme` token set, and if `<paths.effectsTokensCSS>` exists, also read it and merge its `@theme` entries so that shadow/blur utilities are correctly identified as `token` rather than `hardcoded`.

---

## Step 7c — Font Loading Audit

Read `<paths.fontsCSS>` (`src/design-system/styles/fonts/fonts.css`).

**If the file does not exist:**
```ts
fontAudit = {
  status: 'missing',
  loadedFamilies: [],
  requiredFamilies: [],
  missingFamilies: [], // populated below
  message: 'fonts.css does not exist. Run /design sync-fonts.'
}
```
Set `missingFamilies` to all font families referenced by `.text-*` classes used by the component (see below).

**If the file exists:**
- Parse the `@import` URL (Google Fonts path) or `@font-face` `font-family` values (self-hosted path) to extract `loadedFamilies[]`.
- Scan `<ComponentName>.tsx` for `.text-*` class usage. Map each class to a font family via `src/design-system/styles/typography/web.css` (look up `font-family` property on each `.text-*` class — resolve the CSS var to a family name using `design-tokens.css`). Build `requiredFamilies[]` (deduplicated).
- `missingFamilies` = `requiredFamilies` minus `loadedFamilies`.
- If `missingFamilies.length === 0`: `status = 'ok'`.
- Else: `status = 'incomplete'`.

```ts
fontAudit = {
  status: 'ok' | 'incomplete' | 'missing',
  loadedFamilies: string[],
  requiredFamilies: string[],
  missingFamilies: string[],
  message: string,
}
```

**If `status !== 'ok'`**, add to discrepancies:
```ts
{
  property: 'font loading',
  severity: 'warning',
  note: `Font families [${missingFamilies.join(', ')}] used by component but not loaded in fonts.css. Run /design sync-fonts.`
}
```

---

## Step 8 — Update parityReport in stories file

Edit `<ComponentName>.stories.tsx` — update **only** the `parityReport` const:

**Fields to replace:**
- `score` — new score from Step 5
- `checkedAt` — current ISO timestamp
- `discrepancies` — new array from Step 5 (including any font audit discrepancy from Step 7c)
- `propsComparison` — rebuilt array from Step 6
- `tokenAudit` — rebuilt array from Step 7
- `fontAudit` — rebuilt object from Step 7c
- `dependencies` — rebuilt array from Step 7b

**Fields to preserve / merge:**
- `notes` — preserve the existing text. If new findings warrant additions, append them after a blank line separator:
  ```
  <existing notes>

  ---
  Updated <date>: <new findings>
  ```
- `figmaNodeId` — update to the new session nodeId

**Do not touch:**
- Any story exports (`Default`, `AllVariants`, `Disabled`, etc.)
- The `meta` object (title, component, tags) — except `figmaNodeId` in the design parameter URL
- Imports

---

## Step 9 — Lint Check

```bash
<commands.lint> -- <paths.components>/ComponentName/ComponentName.stories.tsx
```

Errors are blocking — fix all before proceeding.

---

## Step 10 — STOP: Present Diff to User

**Do not proceed to Step 11 without explicit user approval.**

Present:
1. Score change: `<old score> → <new score>` with badge colors
2. New discrepancies (if any added or resolved)
3. propsComparison changes (if Figma or code props changed)
4. tokenAudit changes (if component classes changed)
5. Notes field: show what was preserved and what was appended
5b. Font audit: `<status>` — list any missing families
6. File to be committed: `<paths.components>/ComponentName/ComponentName.stories.tsx`

<!-- shared: _shared/approval-gate.md -->

---

## Step 11 — After Approval: Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   Read the current registry. Write or update the entry for `<ComponentName>`:
   - `figmaNodeId` — update to current session nodeId
   - `lastSyncedAt` — current ISO timestamp
   - `parityScore` — new score from Step 5
   - `syncedBy` — `"update-docs"`
   - `status` — preserve existing status (`synced` or `docs-only`); do not downgrade a `synced` component to `docs-only`
   - `figmaComponentName` — update if a more precise name was found in Step 2
   - Preserve `children` / `parent` linkage fields untouched

   Update root `lastUpdated`. Write the file back.

2. Stage and commit both files together:
   ```
   <paths.components>/ComponentName/ComponentName.stories.tsx
   src/design-system/design-gen.registry.json
   ```
   Commit message: `docs: update parity report for <ComponentName>`
