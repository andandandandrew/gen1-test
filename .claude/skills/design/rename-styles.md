# Workflow: rename-styles

Renames CSS style classes and all references across the codebase.

**Direction:** Code-only (no Figma interaction)

## Checklist

```
[ ] Step 0 — [SCRIPT] Find all references
[ ] Step 1 — [LLM]   Present changeset
[ ] Step 2 — [SCRIPT] Apply renames (after approval)
[ ] Step 3 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Find All References

<!-- shared: _shared/script-or-inline.md -->

Run: `node src/design-system/scripts/find-references.mjs --type style --name <old-name>`

**Fallback (if script does not exist):** Use Grep to search for the class name across `src/`. Search patterns: `.<old-name>` in CSS files and `'<old-name>'` or `"<old-name>"` in TSX/JSX files.

Example: `/design rename-styles body-md body-base`

---

## Step 1 — [LLM] Present Changeset

Using the script output, list all files that will be modified. Include both CSS class name (`.old-name`) and any CSS custom property (`--old-name`) references.

<!-- shared: _shared/approval-gate.md -->

---

## Step 2 — [SCRIPT] Apply Renames (After Approval)

<!-- shared: _shared/script-or-inline.md -->

Run: `node src/design-system/scripts/apply-rename.mjs --old "<old-name>" --new "<new-name>" --files "<comma-separated-paths>"`

**Fallback (if script does not exist):** Use Edit tool with `replace_all: true` on each file from Step 0.

---

## Step 3 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Commit message: `refactor: rename style class .old-name → .new-name`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Old name not found | Stop: "No references to '.old-name' found" |
| New name already exists | Warn and ask for confirmation |
