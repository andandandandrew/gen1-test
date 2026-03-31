# Workflow: status-variables

Inventory of what variable tokens exist in code vs Figma, with collection mapping and last-sync timestamps.

**Direction:** Read-only (no files modified)

## Checklist

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Run status script + fetch Figma variables
[ ] Step 2 — [LLM]   Merge and print inventory
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design status-variables` -->

---

## Step 1 — [SCRIPT] Run Status Script + Fetch Figma Variables

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-variables.mjs` — parse JSON output for code-side data

**Fallback (if script does not exist):** Read `<paths.tokensCSS>`, parse `:root` block for `--` custom properties. Count variables per prefix group (`--root-*`, `--color-*`). Read `<registry.path>` for sync metadata.
2. Call `figma_get_variables({ format: "summary", enrich: false })` — Figma-side data

---

## Step 2 — [LLM] Merge and Print Inventory

Combine script output (code-side counts per collection) with Figma MCP response (Figma-side counts). Print:

```
Variable Token Status
═══════════════════════════════════════

                    Figma    Code    Status
Root Colors           48      48    ✓ In sync
Color (semantic)      62      60    ~ 2 Figma-only
───────────────────────────────────────
Total                130     132

Last synced: 2026-03-10T14:22:00Z (by pull-variables)

Modes: Light, Dark

Quick actions:
  /design diff-variables    — see detailed differences
  /design pull-variables    — sync Figma → code
  /design push-variables    — sync code → Figma
  /design audit-variables   — scored parity report
```

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| No Figma connection | Show code-side inventory only; note Figma data unavailable |
| Script fails | Show Figma-side inventory only; note code not initialized |
| No registry entry | Show "Never synced" instead of timestamp |
