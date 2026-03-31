# Workflow: audit-styles

Produces a scored parity report for design styles. Checks for orphaned classes, missing Figma counterparts, property mismatches, and naming convention violations.

**Direction:** Read-only (no files modified)

## Checklist

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Gather code + Figma data
[ ] Step 2 — [LLM]   Compute metrics, score, and report
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design audit-styles` -->

---

## Step 1 — Gather Code + Figma Data

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-styles.mjs --detail=full` — code-side class names and property lists

**Fallback (if script does not exist):** Read `<paths.typographyCSS>` and `<paths.effectsCSS>`. Parse all CSS classes with their full property-value pairs. Build structured output matching script's `--detail=full` format.
2. Call `figma_get_styles({ enrich: true, export_formats: ["css"], include_usage: true })` — Figma-side data

---

## Step 2 — [LLM] Compute Metrics, Score, and Report

Using the code-side JSON and Figma MCP response, compute:

| Category | Weight | Scoring |
|----------|--------|---------|
| Sync coverage | 40% | `(in_sync / total_unique) * 100` |
| Property accuracy | 30% | `(matching_props / total_props) * 100` |
| Token references | 20% | `(token_refs / total_values) * 100` |
| Naming conventions | 10% | `(conforming / total) * 100` |

Print report with per-category scores, issues list, and recommendations.

```
Style Parity Audit
═══════════════════════════════════════

Overall Score: 82/100

Text Styles:     14 synced / 2 Figma-only / 1 code-only
Effect Styles:    4 synced / 0 Figma-only / 0 code-only

Recommendations:
  1. Run /design pull-styles to sync 2 new text styles
  2. Review .caption-deprecated — may be orphaned
```

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| No Figma connection | Stop with error |
| Style files not found | Score at 0 |
| No styles in Figma | Report code-only inventory |
