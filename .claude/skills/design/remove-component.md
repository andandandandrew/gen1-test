# Workflow: remove-component

Deletes a component from code: removes directory, updates barrel exports, checks for dangling imports.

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

Run: `node src/design-system/scripts/find-references.mjs --type component --name <Name>`

**Fallback (if script does not exist):** Glob `<paths.components>/<Name>/*` for definition files. Grep `import.*<Name>` across `src/` for usage locations (exclude the component's own directory).

Parse JSON output for definition files and usage locations.

---

## Step 1 — [LLM] Present Removal Plan

Using the script output, present:

```
Remove component: <Name>

Files to delete:
  (list definition files from script output)

References found:
  (list usages from script output)

WARNING: N consumer import(s) found. These imports will break after removal.
Proceed? (approve / cancel)
```

<!-- shared: _shared/approval-gate.md -->

---

## Step 2 — [SCRIPT] Remove (After Approval)

1. Delete the entire component directory
2. Remove the export line from barrel files
3. Do NOT automatically fix consumer imports — warn about them

---

## Step 3 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Remove the component entry from `registry.components`. If it has children, also remove child entries.

Commit message: `chore: remove <Name> component`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Component not found (script returns 0 definitions) | Stop: "No component '<Name>' found" |
| Component has children | Warn: will also remove N child components |
| Active consumer imports | Warn prominently; require explicit confirmation |
