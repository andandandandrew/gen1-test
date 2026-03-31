# Workflow: init --from code

**Status: STUB** — Runs detection and shows a plan of what would be created in Figma. No actual writes.

Bootstraps a Figma design system library from an existing coded design system.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Inventory existing code assets
[ ] Step 2 — [LLM]   Generate creation plan
[ ] Step 3 — [LLM]   Present plan to user
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design init --from code` -->

---

## Step 1 — [SCRIPT] Inventory Existing Code Assets

Scan the codebase and catalog:

### Variables / Tokens
- Read `<paths.tokensCSS>` — count and list all CSS custom properties
- Group by prefix: `--root-*`, `--color-*`, `--size-*`, `--font-*`, etc.
- Identify mode support (`:root` vs `[data-theme="dark"]` overrides)

### Styles
- Read `styles/typography/web.css` — count text style classes
- Read `styles/effects/web.css` — count effect utility classes
- Read `styles/effects/effects-tokens.css` — count effect token vars

### Components
- Glob for `<paths.components>/*/index.ts` — list all component directories
- For each, check: `.tsx`, `.stories.tsx`, CSS file
- Extract prop interfaces from `.tsx` files

### Configuration
- Read `design-gen.config.json` — styling approach, paths, etc.

---

## Step 2 — [LLM] Generate Creation Plan

Based on the inventory, produce a detailed plan:

```
init --from code — Creation Plan
═══════════════════════════════════════

Phase 1: Variables (push-variables)
  Create 3 collections:
    "Root Colors" — 48 COLOR variables (Light mode only)
    "Color" — 62 COLOR variables (Light + Dark modes)
    "Sizes" — 12 FLOAT variables (Light mode only)

Phase 2: Styles (push-styles)
  Create 14 text styles (typography classes → Figma text styles)
  Create 4 effect styles (shadow/blur tokens → Figma effect styles)

Phase 3: Components (push-components, property-only)
  Create/update properties for 5 components:
    Button — 4 properties (variant, size, disabled, icon)
    Card — 2 properties (variant, padding)
    ...

Phase 4: Code Connect
  Register Code Connect mappings for 5 components

Estimated Figma operations:
  Variable creates: 122
  Style creates: 18
  Property creates: 14
  Code Connect maps: 5
```

---

## Step 3 — [LLM] Present Plan to User

```
This is a DRY RUN. No changes will be made to Figma.

To execute this plan, run the push commands individually:
  1. /design push-variables    (122 variables)
  2. /design push-styles       (18 styles)
  3. /design push-components Button,Card,Tag,Dialog,Badge
  4. /design code-connect --all

Or wait for full init --from code implementation (backlog).
```

Stop here. Do not execute any writes.

---

## Error Handling

| Condition | Action |
|---|---|
| No design-tokens.css | Report "No tokens found. Nothing to push." |
| No components | Report "No components found." (still plan tokens+styles) |
| Config file missing | Use defaults; note in plan |
