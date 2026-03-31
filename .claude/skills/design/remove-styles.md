# Workflow: remove-styles

Removes style CSS classes from the codebase, with usage verification.

**Direction:** Code-only (no Figma interaction)

## Checklist

```
[ ] Step 0 — [SCRIPT] Find references
[ ] Step 1 — [LLM]   Present removal plan
[ ] Step 2 — [SCRIPT] Remove (after approval)
[ ] Step 3 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Find References

<!-- shared: _shared/script-or-inline.md -->

Run: `node src/design-system/scripts/find-references.mjs --type style --name <name>`

**Fallback (if script does not exist):** Grep for `.<name>` in CSS files for definitions. Grep for `'<name>'` or `"<name>"` in TSX/JSX files for usages.

---

## Step 1 — [LLM] Present Removal Plan

Using the script output, present definitions and usages. If no usages: "No usages found — safe to remove."

<!-- shared: _shared/approval-gate.md -->

---

## Step 2 — [SCRIPT] Remove (After Approval)

1. Remove the CSS class declaration from the style file
2. Remove the CSS custom property from the token file (if applicable)
3. Do NOT automatically remove usages in component files — warn about them

---

## Step 3 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Commit message: `chore: remove style class .name`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Style not found | Stop: "No style '.name' found" |
| Style has active usages | Warn prominently before approval |
