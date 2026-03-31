# Workflow: status-styles

Inventory of what styles exist in code vs Figma, with type breakdown and last-sync timestamps.

**Direction:** Read-only (no files modified)

## Checklist

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Run status script + fetch Figma styles
[ ] Step 2 — [LLM]   Merge and print inventory
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design status-styles` -->

---

## Step 1 — [SCRIPT] Run Status Script + Fetch Figma Styles

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-styles.mjs` — parse JSON output for code-side data

**Fallback (if script does not exist):** Read `<paths.typographyCSS>` and `<paths.effectsCSS>`, parse CSS class names (`.text-*`, `.shadow-*`, `.blur-*`). Read `<registry.path>` for sync metadata.
2. Call `figma_get_styles({ enrich: false })` — Figma-side data

---

## Step 2 — [LLM] Merge and Print Inventory

Combine script output (code-side class/var counts) with Figma MCP response (Figma-side style counts). Print:

```
Style Status
═══════════════════════════════════════

                    Figma    Code    Status
Text Styles           16      14    ~ 2 Figma-only
Effect Styles          4       4    ✓ In sync
───────────────────────────────────────
Total (actionable)    20      18

Typography last synced: 2026-03-10T14:22:00Z (by pull-styles)
Effects last synced:    2026-03-10T14:22:00Z (by pull-styles)

Quick actions:
  /design diff-styles     — see detailed differences
  /design pull-styles     — sync Figma → code
  /design push-styles     — sync code → Figma
  /design audit-styles    — scored parity report
```

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| No Figma connection | Show code-side inventory only |
| Script fails | Show Figma-side inventory only |
| No registry entry | Show "Never synced" |
