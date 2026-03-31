# Workflow: sync-status

Read-only system-wide diagnostic report. Combines component sync state, parity scores, token diff, and style status in a single output. Makes no changes.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — Verify Figma Console MCP + connection
[ ] Step 1 — Fetch Figma state
[ ] Step 2 — Read local state (registry + stories + CSS files)
[ ] Step 3 — Compute and print report
[ ] Step 4 — Exit cleanly
```

---

## Step 0 — Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design sync-status` -->

---

## Step 1 — Fetch Figma State

Call **all three in parallel**:
- `figma_get_status()`
- `figma_get_design_system_summary()`
- `figma_get_variables({ enrich: true, export_formats: ["css"], include_usage: true })`

From `figma_get_status`: capture `fileName` and `lastModified`.

From `figma_get_design_system_summary`: capture:
- `figmaComponents` — full list of published component names and node IDs
- `textStyleCount` and `textStyleNames`
- `effectStyleCount`

From `figma_get_variables`: capture:
- `figmaCollections` — array of `{ name, variableCount }` for each collection

If `figma_get_variables` returns nothing, note that token status is unavailable for this run.

---

## Step 2 — Read Local State

Read all of the following in parallel:

**Registry:** Read `<registry.path>` (`design-gen.registry.json`). Extract:
- `components` section — all entries with `parityScore`, `lastSyncedAt`, `status`, `codePath`
- `tokens` section — all entries with `figmaCollection`, `cssOutput`, `lastSyncedAt`, `status`
- `styles` section — all entries with `cssFile`, `status`

**Config:** Read `src/design-system/design-gen.config.json`. Use the `parity.passingScore` threshold for status classification.

**Parity scores from stories files:** For each registered component, check if `<codePath>/<ComponentName>.stories.tsx` exists and contains a `parityReport` const. If the registry score is stale (older than 30 days) or null, read it fresh from the stories file. Otherwise, use the registry value.

**Token CSS:** Read `<paths.tokensCSS>` and extract all declared `--` custom property names. Group by collection prefix to determine per-collection coverage.

**Style CSS files:**
- `<paths.typographyCSS>` — check if exists and contains at least one CSS rule
- `<paths.effectsCSS>` — check if exists and contains at least one CSS rule
- `<paths.fontsCSS>` — check if exists and contains at least one `@font-face` rule

---

## Step 3 — Compute and Print Report

Determine status for each entity:

**Component status:**
- `✅ In sync` — exists in both Figma and registry, `parityScore >= parity.passingScore`
- `⚠️ Drift` — exists in both, score is set but below `parity.passingScore`
- `⬜ Skipped` — `parityScore: null` and stories file has `skipped: true` in parityReport
- `❓ Unknown` — `parityScore: null` and no parityReport found
- `❌ Missing` — exists in Figma component list but not in registry

Components in registry but not in Figma: show with `~ [name]` (possibly removed from Figma or renamed).

**Token collection status:**
- `✅` — collection tracked in registry, CSS file exists and has vars for that collection
- `⚠️` — collection tracked but Figma has significantly more variables than are in the CSS (>10% gap)
- `❌` — collection in Figma but not tracked in registry / no corresponding CSS vars found

**Style type status:**
- `✅` — CSS file exists and is non-empty
- `⚠️` — Figma has styles of this type (textStyleCount > 0 or effectStyleCount > 0) but CSS file is missing or empty
- `➖` — Figma has 0 styles of this type and CSS file doesn't exist (not applicable)

Print the report in this format:

```
Design System Sync Status — [ISO timestamp]
Figma source: "[fileName]" · last modified: [lastModified]

Components ([n] registered · [n] in Figma):

  Name                Score    Status
  ─────────────────────────────────────────────
  Button               92      ✅ In sync       last synced: 2026-03-07
  Card                 87      ⚠️ Drift        last synced: 2026-03-05
  Input                --      ❌ Missing from code
  Avatar               94      ✅ In sync       last synced: 2026-03-07
  Badge                --      ⬜ Skipped
  LegacyModal          72      ~ Not in Figma  (may be stale or renamed)

Tokens ([n] collections):

  Collection           Vars     Status
  ─────────────────────────────────────────────
  Color                58       ✅ In sync
  Spacing              12       ✅ In sync
  Typography           20       ⚠️ Partial (3 missing)
  Radius               8        ✅ In sync

Styles:

  Type                 Status
  ─────────────────────────────────────────────
  Typography           ✅ In sync   ([n] text styles)
  Effects              ✅ In sync   ([n] effect styles)
  Fonts                ⚠️ Missing  (Figma has font tokens but fonts.css not found)

─────────────────────────────────────────────────────────────
Summary:
  Components: [n] in sync · [n] drifted · [n] missing from code · [n] not in Figma
  Tokens:     [n]/[n] collections in sync
  Styles:     [n]/[n] style types in sync

Suggested actions:
  /design add-component Input           ← missing from code
  /design audit-component Card          ← parity drift (score 87 < [passingScore])
  /design update-variables              ← Typography collection has missing vars
  /design sync-fonts                    ← fonts.css missing
```

If everything is in sync, print:
```
Design System Sync Status — [ISO timestamp]
Figma source: "[fileName]" · last modified: [lastModified]

All components, tokens, and styles are in sync. ✓
```

Only print "Suggested actions" if there are actionable items. Omit the section if everything is passing.

---

## Step 4 — Exit Cleanly

Do not modify any files. Do not commit.

Print: `No changes made.`

---

## Error Handling

| Condition | Action |
|---|---|
| `design-gen.registry.json` not found | Warn: "Registry not found — run `/design init-figma-design-system` first." Print Figma component list only, all labeled as missing. |
| `figma_get_variables` returns nothing | Skip token section; note "Token status unavailable — Figma returned no variable collections." |
| `figma_get_design_system_summary` returns no components | Warn: "Figma returned no components — check your connection and file." Do not print a misleading "all in sync" result. |
| `design-tokens.css` not found | Show all token collections as `❌` in status. |
| A component's folder is missing but it's in the registry | Show with `⚠️ folder missing` note. |
| Parity score in registry is null and no parityReport in stories | Show `❓ Unknown (no parity data)`. |
