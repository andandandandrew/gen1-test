# Workflow: add-styles

Adds styles that exist on one side only. Auto-detects direction:
- **Figma-only** styles → adds to code CSS classes
- **Code-only** styles → routes to `push-styles` (if available)

**Direction:** Auto-detected

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Fetch Figma styles
[ ] Step 2 — [SCRIPT] Parse code styles
[ ] Step 3 — [SCRIPT] Compute asymmetric diff
[ ] Step 4 — [LLM]   Classify direction + present plan
[ ] Step 5 — [SCRIPT] Execute (after approval)
[ ] Step 6 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design add-styles` -->

---

## Step 1 — [SCRIPT] Fetch Figma Styles

Call:
```
figma_get_styles({
  enrich: true,
  export_formats: ["css"],
  include_usage: true
})
```

---

## Step 2 — [SCRIPT] Parse Code Styles

Read and parse:
1. `styles/typography/web.css` — extract all CSS class names
2. `styles/effects/web.css` — extract all CSS class names (if exists)
3. `styles/effects/effects-tokens.css` — extract all CSS custom property names (if exists)

---

## Step 3 — [SCRIPT] Compute Asymmetric Diff

Compare Figma styles against code:
- **Figma-only** — Figma style with no corresponding CSS class/var
- **Code-only** — CSS class/var with no corresponding Figma style
- **Both** — exists on both sides (skip)

If `<name>` argument provided, filter to matching styles only.

---

## Step 4 — [LLM] Classify Direction + Present Plan

### Case A: Only Figma-only styles
Present the styles to add and wait for approval. Then route to `pull-styles` logic for the subset.

### Case B: Only code-only styles
Print instructions to use `push-styles`.

### Case C: Both directions
Ask user which direction to process.

### Case D: No additions
Print "All styles are already synced."

<!-- shared: _shared/approval-gate.md -->

---

## Step 5 — [SCRIPT] Execute (After Approval)

For Figma → Code: follow the same generation logic as `pull-styles` Steps 3-6, but only for the new styles.

For Code → Figma: route to `push-styles`.

---

## Step 6 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Update `styles` section with `lastSyncedAt` and `syncedBy: "add-styles"`.

Commit message: `chore: add <N> new styles from Figma`

---

## Error Handling

| Condition | Action |
|---|---|
| No Figma styles | Stop with error |
| No code style files | Treat code as empty; all Figma styles are additions |
| Name filter matches nothing | Print "No styles matching '<name>' found" |
