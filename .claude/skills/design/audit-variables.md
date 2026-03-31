# Workflow: audit-variables

Produces a scored parity report for design token variables. Checks for orphaned tokens, missing theme entries, collection drift, and naming convention violations.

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
<!-- skill-command: `/design audit-variables` -->

---

## Step 1 — Gather Code + Figma Data

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-variables.mjs --detail=full` — code-side variable names, values, prefix groups

**Fallback (if script does not exist):** Read `<paths.tokensCSS>`, parse all `--` custom properties with values from `:root` and `[data-theme='dark']`. Group by prefix. Read `figma-aliases.json` if it exists. Build structured output matching script's `--detail=full` format.
2. Call `figma_get_variables({ enrich: true, export_formats: ["css"], include_usage: true, include_dependencies: true })` — Figma-side data

---

## Step 2 — [LLM] Compute Metrics, Score, and Report

Using the code-side JSON from the script and the Figma MCP response, compute:

### Parity metrics

| Category | Weight | Scoring |
|----------|--------|---------|
| Sync coverage | 40% | `(in_sync / total_unique) * 100` |
| Value accuracy | 25% | `((in_sync - mismatches) / in_sync) * 100` |
| Dark mode coverage | 15% | `(vars_with_both_modes / total_semantic_vars) * 100` |
| Naming conventions | 10% | `(conforming / total) * 100` |
| Alias integrity | 10% | `(valid_aliases / total_aliases) * 100` (100 if no aliases) |

### Print report

```
Variable Parity Audit
═══════════════════════════════════════

Overall Score: 87/100

Sync Coverage (40%):          92/100
  Total unique variables: 156
  In sync: 144 | Figma-only: 8 | Code-only: 4

Value Accuracy (25%):         96/100
  Matching: 138 | Mismatched: 6

Dark Mode Coverage (15%):     85/100
  Both modes: 102 | Light-only: 18

Naming Conventions (10%):     100/100
Alias Integrity (10%):        78/100

───────────────────────────────────────
Recommendations:
  1. Run /design pull-variables to sync 8 Figma-only variables
  2. Review 4 code-only variables — may be orphaned
```

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| No Figma connection | Stop with error |
| `design-tokens.css` not found | Score sync coverage at 0 |
| No alias file | Skip alias integrity; redistribute weight |
