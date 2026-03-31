# Workflow: rename-variables

Renames CSS custom properties and all references across the codebase.

**Direction:** Code-only (no Figma interaction)

## Checklist

```
[ ] Step 0 — [SCRIPT] Find all references
[ ] Step 1 — [LLM]   Present changeset
[ ] Step 2 — [SCRIPT] Apply renames (after approval)
[ ] Step 3 — [SCRIPT] Rebuild tokens + commit
```

---

## Step 0 — [SCRIPT] Find All References

<!-- shared: _shared/script-or-inline.md -->

Run: `node src/design-system/scripts/find-references.mjs --type variable --name <old-name>`

**Fallback (if script does not exist):** Use Grep to search for the variable name across `src/`. Search patterns: `var(<old-name>)` for usages and `<old-name>:` for definitions in CSS files.

Both names should include the `--` prefix. Example: `/design rename-variables --color-brand-primary --color-brand-main`

---

## Step 1 — [LLM] Present Changeset

Using the script output, list all files that will be modified:

```
Rename: --color-brand-primary → --color-brand-main

Files to modify:
  (list all files from definitions + usages)

Total: N references in M files
Proceed? (approve / cancel)
```

<!-- shared: _shared/approval-gate.md -->

---

## Step 2 — [SCRIPT] Apply Renames (After Approval)

<!-- shared: _shared/script-or-inline.md -->

Run: `node src/design-system/scripts/apply-rename.mjs --old "<old-name>" --new "<new-name>" --files "<comma-separated-paths>"`

**Fallback (if script does not exist):** Use Edit tool with `replace_all: true` on each file identified in Step 0. Replace `<old-name>` with `<new-name>` in all occurrences.

Use file paths from the find-references output. Also update alias file paths if the variable appears there (rename the Figma path key, not just the CSS name).

---

## Step 3 — [SCRIPT] Rebuild Tokens + Commit

Run `<commands.tokensBuild>` to regenerate CSS if the build script or alias file was modified.

<!-- shared: _shared/registry-update.md -->

Commit message: `refactor: rename token <old-name> → <new-name>`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Old name not found | Stop: "No references to '<old-name>' found" |
| New name already exists | Warn and ask for confirmation |
| Build fails after rename | Print error; suggest manual fix |
