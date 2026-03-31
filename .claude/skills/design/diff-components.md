# Workflow: diff-components

Shows what components exist in Figma but not in the codebase, and what exists in code but has no corresponding Figma node. Read-only — makes no changes.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Fetch Figma components
[ ] Step 2 — [SCRIPT] Read codebase components
[ ] Step 3 — [LLM]   Compute and print diff
[ ] Step 4 — [SCRIPT] Exit cleanly
```

---

## Step 0 — Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design diff-components` -->

---

## Step 1 — Fetch Figma Components

Call:
```
figma_get_design_system_kit({
  include: ["components"],
  format: "full"
})
```

Extract the full list of published component names and their Figma node IDs.

If the kit returns no components, stop and warn:
> Figma returned no components. Check your connection and file. Do not print a misleading "all in sync" result.

---

## Step 2 — Read Codebase Components

Build the code-side component list from two sources:

**Source A — Registry:** Read `<registry.path>`. Extract all entries from the `components` section. For each entry, record:
- Component name (registry key)
- `codePath`
- `parityScore` (may be null)
- `lastSyncedAt` (may be null)
- `status` (synced, deprecated, docs-only, etc.)

**Source B — Directory scan:** Use Glob to scan `<paths.components>/*/` for subdirectories. Cross-reference against Source A to find any component folders that are **not** in the registry (unregistered components).

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
**Platform detection:** For each component directory, check which platform variants exist:
- `<Name>.tsx` present (no `.native.tsx`) → `web` (or `native` if `NATIVE_ONLY`)
- `<Name>.native.tsx` present → `native` (implies `DUAL_PLATFORM`)
- Both `.tsx` and `.native.tsx` → `web+native` (`DUAL_PLATFORM`)
- `<Name>.types.ts` present → dual-platform shared types confirmed (`DUAL_PLATFORM` only)
<!-- /shared-if -->

**Parity data:** For each registered component, check if `<codePath>/<ComponentName>.stories.tsx` contains a `parityReport` const. If present, use `parityScore` from the registry. If the stories file has no `parityReport`, note `score: null (no parityReport)`.

**Library wrapper data:** For each registered component, check `registry[name].libraryBase`. If set (e.g. `"base-ui"`), display it in the diff output as a tag. This helps distinguish wrapper components from scratch-built ones, since wrappers have different expected parity baselines.

---

## Step 3 — Compute and Print the Diff

```
diff-components — no files will be modified

In Figma but not in code (N components):
  + Tooltip            figma:node/<nodeId>
  + Breadcrumb         figma:node/<nodeId>

In code but not in Figma (N components):
  - LegacyModal        <paths.components>/LegacyModal/

Unregistered (in directory, not in design-gen.registry.json):
  ? SomeComponent      <paths.components>/SomeComponent/   (not in registry)

In both — parity status:                                      ← Platform column shown only when PLATFORM_INCLUDES_NATIVE
  ✓ Button             score: 96   last synced: 2025-03-07    web+native
  ✓ Input              score: 91   last synced: 2025-03-07    web
  ⚠ Card               score: 74   last synced: 2025-03-05    web+native
  ✗ Badge              score: 61   last synced: 2025-03-01    web         ← BLOCKING (below <parity.passingScore>)
  ? Checkbox           score: null (no parityReport)          native
  ~ Tooltip            score: 88   status: deprecated         web

─────────────────────────────────────────────
Summary:
  N Figma components missing from code   ← run /design add-component <name> to scaffold
  N code components missing from Figma   ← verify if intentional or stale
  N unregistered components              ← run /design add-component or register manually
  N components below parity threshold (< <parity.passingScore>)
  N components never parity-checked

Suggested next steps:
  /design add-component Tooltip
  /design add-component Breadcrumb
  /design update-docs Badge
```

Score legend: ✓ ≥ `<parity.passingScore>` (passing) · ⚠ ≥ 70 but below passing · ✗ < 70 (blocking) · ? no data · ~ deprecated

**Library-aware scoring:** When a component has `libraryBase` set, use the effective passing score (`passingScore - libraryBaselineNoise[library]`) for the ✓/⚠/✗ thresholds. Display `[base-ui]` or `[shadcn-ui]` tag after the component name for wrapper components. For `shadcn-ui` components, the effective threshold is `passingScore - 25` (default: 90 - 25 = 65). Exclude shadcn internal CSS vars from the diff unless they are mapped via the token bridge.

Replace `/design audit-component` with `/design update-docs` in all suggestions.

---

## Step 4 — Exit Cleanly

Do not modify any files. There is no commit step.

---

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| `design-gen.registry.json` `components` section is empty | List Figma components only, label all as "missing from code". |
| A component's stories file has no `parityReport` | Show `score: null (no parityReport)` in the table. |
| Figma kit returns no components | Stop and warn. Do not print a misleading "all in sync" result. |
| A component exists in registry but its folder is missing | Show it with a `⚠ folder missing` note in the table. |
