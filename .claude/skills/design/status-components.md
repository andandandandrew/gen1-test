# Workflow: status-components

Inventory of what components exist in code vs Figma, with Code Connect mapping status.

**Direction:** Read-only (no files modified)

## Checklist

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Run status script + fetch Figma components
[ ] Step 2 — [LLM]   Merge and print inventory
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design status-components` -->

---

## Step 1 — [SCRIPT] Run Status Script + Fetch Figma Components

<!-- shared: _shared/script-or-inline.md -->

In parallel:
1. Run `node src/design-system/scripts/status-components.mjs` — parse JSON output for code-side data

**Fallback (if script does not exist):** Read `<registry.path>` for component metadata. Glob `<paths.components>/*/` for component directories. Cross-reference to build code-side inventory.
2. Call `figma_search_components({ query: "", limit: 25 })` — Figma-side data

---

## Step 2 — [LLM] Merge and Print Inventory

Combine script output (code directories, registry data) with Figma MCP response (Figma component names).

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
**Platform detection:** For each code component, determine platform coverage. For `DUAL_PLATFORM`: check for `.native.tsx` alongside `.tsx` (`web`, `native`, or `web+native`). For `NATIVE_ONLY`: all `.tsx` files are native. Show the `Platform` column in the output table. Omit the column when `PLATFORM_INCLUDES_NATIVE` is false.
<!-- /shared-if -->

Print:

```
Component Status
═══════════════════════════════════════

Component        Figma    Code    Parity    Last Synced           Code Connect    Platform
Button           ✓        ✓       91        2026-03-10 14:22      ✓               web+native
Card             ✓        ✓       88        2026-03-10 14:22      ✓               web
Dialog           ✓        ✗       -         -                     -               -
Badge            ✗        ✓       -         -                     -               native
───────────────────────────────────────────────────────────────────
Total:  4 components (2 synced, 1 Figma-only, 1 code-only)

Quick actions:
  /design diff-components     — detailed differences
  /design pull-components     — sync Figma → code
  /design push-components     — sync code → Figma
  /design audit-components    — re-run parity checks
  /design add-component       — import new component
```

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| No Figma connection | Show code-side only |
| Script fails | Show Figma-side only |
| No registry | Show directories found; note never synced |
