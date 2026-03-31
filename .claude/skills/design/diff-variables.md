# Workflow: diff-variables

Shows what variable tokens exist in Figma but not in code, and vice versa. Read-only — makes no changes.

## Checklist

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Gather code + Figma data
[ ] Step 2 — [LLM]   Compute and print diff
```

---

## Step 0 — Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design diff-variables` -->

---

## Step 1 — Gather Code + Figma Data

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-variables.mjs --detail=full` — parse JSON for code-side variable names and values

**Fallback (if script does not exist):** Read `<paths.tokensCSS>`, parse both `:root` and `[data-theme='dark']` blocks for all `--` custom properties with their values. Build structured output matching script's `--detail=full` format.
2. Call `figma_get_variables({ enrich: true, export_formats: ["css"], include_usage: true })` — Figma-side data

If no Figma collections returned, fall back to `figma_get_styles`. If both return nothing, stop with error.

---

## Step 2 — [LLM] Compute and Print Diff

Compare Figma variable names against code-side names from the script output. Use `+` for Figma-only, `-` for code-only, `~` for value mismatches:

```
diff-variables — no files will be modified

Collection: Root Colors (N in Figma, N in code)
  + --root-gray-50              [Figma only]        #F9FAFB
  ~ --root-brand-primary        [value mismatch]    Figma: #3D6EF5  Code: #4375FF
  - --root-deprecated-teal      [code only]

Collection: Color (N in Figma, N in code)
  ✓ All Color variables are in sync

─────────────────────────────────────────────
Summary:
  2 variables in Figma not yet in code  ← run /design pull-variables to apply
  1 variable in code not in Figma       ← may be safe to remove, or run /design push-variables
  1 value mismatch                      ← run /design pull-variables to apply
  N variables in sync ✓
```

If everything is in sync: `All variables are in sync. ✓`

Print: `No changes made. Run /design pull-variables to apply changes.`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| `design-tokens.css` not found | Warn, show Figma variables only |
| `figma_get_variables` returns nothing | Fall back to `figma_get_styles` |
| Both return nothing | Stop with error |
