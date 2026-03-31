# Workflow: add-variables

Adds variables that exist on one side only. Auto-detects direction:
- **Figma-only** variables → adds to code (equivalent to running `pull-variables` for the subset)
- **Code-only** variables → routes to `push-variables` (if available) or prints instructions

**Direction:** Auto-detected

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Fetch Figma variables
[ ] Step 2 — [SCRIPT] Parse code variables
[ ] Step 3 — [SCRIPT] Compute asymmetric diff
[ ] Step 4 — [LLM]   Classify direction + present plan
[ ] Step 5 — [SCRIPT] Execute (after approval)
[ ] Step 6 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design add-variables` -->

---

## Step 1 — [SCRIPT] Fetch Figma Variables

Call:
```
figma_get_variables({
  enrich: true,
  export_formats: ["css"],
  include_usage: true
})
```

If no collections returned, stop with error.

---

## Step 2 — [SCRIPT] Parse Code Variables

Read `<paths.tokensCSS>` (`tokens/build/css/design-tokens.css`). Extract all CSS custom property names and values from `:root {}` and `[data-theme="dark"] {}` blocks.

If `<paths.tokensCSS>` does not exist, treat code as empty (all Figma variables are "new").

---

## Step 3 — [SCRIPT] Compute Asymmetric Diff

Compare Figma variables against code variables:

- **Figma-only** — variable exists in Figma but has no corresponding CSS custom property
- **Code-only** — CSS custom property exists but has no corresponding Figma variable
- **Both** — exists on both sides (skip these — they're handled by `pull-variables` or `push-variables`)

If an optional `<name>` argument was provided (e.g. `/design add-variables ColorScale`), filter to only variables matching that name/collection pattern.

---

## Step 4 — [LLM] Classify Direction + Present Plan

Based on the diff:

### Case A: Only Figma-only variables found
```
Found <N> variables in Figma not in code:
  + --color-new-surface   (Color collection, Light: #FFFFFF, Dark: #1A1A1A)
  + --spacing-3xl         (Sizes collection, 32px)
  ...

These will be added to code via the token build pipeline.
Proceed? (approve / cancel)
```

### Case B: Only code-only variables found
```
Found <N> variables in code not in Figma:
  + --custom-overlay-bg    (not in any Figma collection)
  ...

To push these to Figma, run: /design push-variables
```
Stop here — do not automatically push.

### Case C: Both directions have additions
```
Found variables on both sides:
  Figma → Code: <N> variables to add
  Code → Figma: <M> variables to add

Which direction? (pull / push / both / cancel)
```

### Case D: No additions on either side
```
All variables are already synced. Nothing to add.
Run /design diff-variables for a full comparison.
```

<!-- shared: _shared/approval-gate.md -->

---

## Step 5 — [SCRIPT] Execute (After Approval)

### For Figma → Code additions:
1. The token build pipeline handles this. Run `<commands.tokensBuild>` — the build script will pick up new variables from the source JSON.
2. If source JSON is stale, re-save Figma data to `<paths.tokensSource>` first.
3. Verify new CSS custom properties appear in `<paths.tokensCSS>`.

### For Code → Figma additions:
Route to `push-variables` workflow. If push-variables is not yet available, print:
> Code → Figma push is not yet implemented. The following variables exist only in code: <list>

---

## Step 6 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Update `tokens` section in registry with `lastSyncedAt` and `syncedBy: "add-variables"`.

Stage and commit:
```
<paths.tokensSource>  (if updated)
<paths.tokensCSS>     (if updated)
src/design-system/design-gen.registry.json
```
Commit message: `chore: add <N> new design variables from Figma`

---

## Error Handling

| Condition | Action |
|---|---|
| No collections from Figma | Stop with connection error |
| `design-tokens.css` not found | Treat code as empty; all Figma vars are additions |
| Build pipeline fails | Print error, do not commit |
| User cancels | Stop cleanly |
| Name filter matches nothing | Print "No variables matching '<name>' found on either side" |
