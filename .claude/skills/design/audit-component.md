# Workflow: audit-component

Runs `figma_check_design_parity` on demand for a single component and writes the result back into the component's story file. Does not regenerate the component — only updates the parity data.

---

## Subagent Mode

This workflow can be invoked as a subagent by orchestrators that need a parity refresh without user interaction.

When invoked as a subagent, the prompt context will include:
```json
{
  "componentName": "Button",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- Read `configPath` to populate all `<paths.*>` values.
- `autoAccept: true` → skip any console warning pauses; proceed automatically.

**Return payload** — when running as a subagent, print this JSON block at the very end:
```json
{
  "componentName": "<ComponentName>",
  "previousScore": 82,
  "newScore": 88,
  "discrepancyCount": 3,
  "filesModified": ["<paths.components>/ComponentName/ComponentName.stories.tsx"]
}
```

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — Verify Figma Console MCP + connection
[ ] Step 1 — Locate component + read current parityReport
[ ] Step 2 — Build code spec from .tsx
[ ] Step 3 — Run figma_check_design_parity
[ ] Step 4 — Update parityReport in stories file
[ ] Step 5 — Update registry parityScore
[ ] Step 6 — Console warning (if score < 70)
[ ] Step 7 — Report to user
```

---

## Step 0 — Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design audit-component <ComponentName>` -->

---

## Step 1 — Locate the Component

Use `Glob` to confirm the component directory exists:

```
Glob(pattern: "<paths.components>/<ComponentName>/")
```

If no match is found, **stop** and tell the user: "No component directory found for `<ComponentName>` at `<paths.components>/<ComponentName>/`. Check the name and try again."

Read `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx` and extract the current `parityReport` const:
- `parityReport.figmaNodeId` — required to run the check
- `parityReport.score` — current score (for before/after comparison)
- `parityReport.checkedAt` — current timestamp (to show staleness)

If `figmaNodeId` is missing or null, **stop** and tell the user: "Cannot run audit — no Figma node ID found in `parityReport`. Re-run `/design add-component <ComponentName>` to populate it."

---

## Step 2 — Build the Code Spec

**Library detection:** Before building the code spec, resolve the component's library:
1. Check `registry[componentName].libraryBase`
2. Fall back to `config.componentLibrary.base`
3. Fall back to `"none"`

If the component wraps a library primitive (e.g. `"base-ui"`), note this — it affects how discrepancies are classified in Step 3 and what passing score threshold applies.

Read `<paths.components>/<ComponentName>/<ComponentName>.tsx` and extract:

```ts
codeSpec: {
  visual: {
    // backgroundColor, borderRadius, opacity, border — from className analysis
    // Map Tailwind token classes back to their CSS variable values
    // e.g. "bg-brand-primary" → backgroundColor: "var(--color-brand-primary)"
  },
  spacing: {
    // paddingTop, paddingRight, paddingBottom, paddingLeft, gap
    // from p-*, px-*, py-*, gap-* classes
  },
  typography: {
    // fontFamily, fontSize, fontWeight, lineHeight
    // from font-*, text-*, leading-* classes
  },
  componentAPI: {
    props: [ /* prop names from the TypeScript props interface */ ]
  },
  metadata: {
    name: "<ComponentName>",
    filePath: "<paths.components>/<ComponentName>/<ComponentName>.tsx"
  }
}
```

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
**Native codeSpec extraction:** If a native component file exists (`<ComponentName>.native.tsx` for `DUAL_PLATFORM`, or `<ComponentName>.tsx` for `NATIVE_ONLY`), also read it and build a parallel `nativeCodeSpec`:

```ts
nativeCodeSpec: {
  visual: {
    // Extract from StyleSheet.create() static styles
    // Extract from useTheme() lookups — map theme keys back to token names
    // e.g. theme.colors['base-bg-surface-1'] → backgroundColor: "var(--color-base-bg-surface-1)"
  },
  spacing: {
    // From StyleSheet.create() — padding, paddingHorizontal, paddingVertical, gap, margin
  },
  typography: {
    // From StyleSheet.create() — fontFamily, fontSize, fontWeight (note: RN fontWeight is a string)
    // From useTheme() — dynamic typography tokens
  },
  componentAPI: {
    props: [ /* from the TypeScript props interface — may reference .types.ts for shared types */ ]
  },
  metadata: {
    name: "<ComponentName>",
    filePath: "<paths.components>/<ComponentName>/<ComponentName>.native.tsx (or .tsx for NATIVE_ONLY)",
    platform: "native"
  }
}
```

Pass both `codeSpec` (web) and `nativeCodeSpec` (native) to Step 3. If only a native component exists (`NATIVE_ONLY` uses `.tsx`, `DUAL_PLATFORM` uses `.native.tsx`), use `nativeCodeSpec` as the primary spec.
<!-- /shared-if -->

---

## Step 3 — Run the Parity Check

```ts
figma_check_design_parity({
  nodeId: "<figmaNodeId from parityReport>",
  codeSpec: { /* built in Step 2 */ },
  canonicalSource: "design",
  enrich: true
})
```

Record the exact ISO 8601 timestamp at the moment this call is made — this becomes the new `checkedAt` value.

---

## Step 4 — Update the Story File

Find the `parityReport` const in `<ComponentName>.stories.tsx` and replace it entirely with the new result:

```ts
const parityReport = {
  score: <new score from figma_check_design_parity>,
  checkedAt: "<actual ISO 8601 timestamp from Step 3>",
  figmaNodeId: "<nodeId>",
  notes: "<preserve any existing notes — do not overwrite>",
  discrepancies: [
    {
      property: "<property>",
      severity: "critical" | "major" | "minor" | "info",
      figmaValue: "<value>",
      codeValue: "<value>",
      suggestion: "<suggestion from MCP if provided>"
    }
    // ... all discrepancies
  ],
  propsComparison: [], // preserve existing if present
  tokenAudit: []       // preserve existing if present
};
```

Do not modify any other part of the story file. Preserve the existing `notes` field — append to it rather than replacing if you have new observations.

---

## Step 5 — Update Registry parityScore

<!-- shared: _shared/registry-update.md -->

Read `<registry.path>`. Find the entry for `<ComponentName>`. Update:
- `parityScore` → new score from Step 3
- `lastSyncedAt` → current ISO timestamp

Write the registry file back. Do **not** change `syncedBy`, `status`, `figmaNodeId`, or any other field.

---

## Step 6 — Console Warning for Blocking Scores

**Library-aware threshold:** When the component wraps a library primitive (resolved in Step 2), use the effective passing score:
```
effectivePassingScore = <parity.passingScore> - <parity.libraryBaselineNoise[library]>
```
Apply this threshold for the blocking/warning decision below, and classify `library-behavior` discrepancies separately from real mismatches.

**Additional `library-behavior` items for shadcn-ui:**
- `cva` class name differences (shadcn's variant class names vs DS token overrides)
- `cn()` merge artifacts (tailwind-merge resolution produces different class order)
- Radix internal `data-*` attributes (`data-state`, `data-orientation`) — not authored by DS
- shadcn default variant values not overridden by DS wrapper

If the new score is below 70 (or below `effectivePassingScore - 20` for wrapper components), print a warning listing all `critical` and `major` discrepancies:

```
⚠️  Parity score for <ComponentName>: <score>/100 — BLOCKING
Critical/Major discrepancies:
  - <property>: Figma=<figmaValue>, Code=<codeValue> → <suggestion>
```

---

## Step 7 — Report to User

Print a summary:

```
✅ Audit complete: <ComponentName>
   Previous score : <old score> (<old checkedAt>)
   New score      : <new score> (<new checkedAt>)
   Discrepancies  : <count> (<critical count> critical, <major count> major, <minor count> minor)
   Story updated  : <paths.components>/<ComponentName>/<ComponentName>.stories.tsx
   Registry       : <registry.path> — parityScore updated
```

If the tool call failed, set `score: null`, `error: "<message>"`, write gray badge data, and report the failure clearly.

---

## Error Handling

| Condition | Action |
|---|---|
| Component directory not found | Stop. Tell user the component name doesn't match any in `<paths.components>/`. |
| `figmaNodeId` missing from `parityReport` | Stop. Instruct user to re-run `add-component` to populate it. |
| `figma_check_design_parity` call fails | Write `score: null, error: "<msg>"` to parityReport. Badge renders gray. Report failure. |
| Story file has no `parityReport` const | Append a new one at the end of the file. |
| Score unchanged | Report it — don't skip the update. `checkedAt` must still be refreshed. |
| Registry entry not found | Update only the story file; note in output that registry was not updated. |
