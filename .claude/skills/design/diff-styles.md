# Workflow: diff-styles

Shows what styles exist in Figma but not in code, and vice versa. Read-only — makes no changes.

**Direction:** Read-only

## Checklist

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Gather code + Figma data
[ ] Step 2 — [LLM]   Compute and print diff
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design diff-styles` -->

---

## Step 1 — Gather Code + Figma Data

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-styles.mjs --detail=full` — parse JSON for code-side class names

**Fallback (if script does not exist):** Read `<paths.typographyCSS>` and `<paths.effectsCSS>`. For each CSS class, extract all property-value pairs. Build structured output matching script's `--detail=full` format.
2. Call `figma_get_styles({ enrich: true, export_formats: ["css"], include_usage: true })` — Figma-side data

If no styles returned from Figma, stop with error.

---

## Step 2 — [LLM] Compute and Print Diff

Compare Figma style names against code-side class names from the script output:

```
diff-styles — no files will be modified

TEXT Styles (N in Figma, M in code)
  + .heading-display-lg        [Figma only]
  ~ .body-md                   [value mismatch]    font-size: Figma 14px, Code 16px
  - .caption-deprecated        [code only]
  ✓ 12 text styles in sync

EFFECT Styles (N in Figma, M in code)
  ✓ 4 effect styles in sync

─────────────────────────────────────────────
Summary:
  1 style in Figma not in code    ← run /design pull-styles to apply
  1 style in code not in Figma    ← may be safe to remove
  16 styles in sync ✓
```

Print: `No changes made. Run /design pull-styles to apply changes.`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Style CSS files not found | Warn, show Figma styles only |
| `figma_get_styles` returns nothing | Stop with error |
