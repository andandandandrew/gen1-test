# Workflow: remove-variables

Removes variables from token files, with usage verification.

**Direction:** Code-only (no Figma interaction)

## Checklist

```
[ ] Step 0 — [SCRIPT] Find references
[ ] Step 1 — [LLM]   Present removal plan
[ ] Step 2 — [SCRIPT] Remove (after approval)
[ ] Step 3 — [SCRIPT] Rebuild tokens + commit
```

---

## Step 0 — [SCRIPT] Find References

<!-- shared: _shared/script-or-inline.md -->

Run: `node src/design-system/scripts/find-references.mjs --type variable --name <name>`

**Fallback (if script does not exist):** Grep for `var(<name>)` across `src/` for usages. Grep for `<name>:` in `<paths.tokensCSS>` and alias files for definitions.

The `<name>` should include the `--` prefix (e.g. `--color-deprecated-teal`).

---

## Step 1 — [LLM] Present Removal Plan

Using the script output, present definitions and usages:

```
Remove: --color-deprecated-teal

Definition:
  (list from script definitions)

Usages found:
  (list from script usages)

WARNING: N usage(s) found. Removing this variable will break those files.
Proceed? (approve / cancel)
```

<!-- shared: _shared/approval-gate.md -->

---

## Step 2 — [SCRIPT] Remove (After Approval)

1. Remove from alias file (if present in definitions)
2. Remove from source JSON (if manual variable)
3. Run `<commands.tokensBuild>` to regenerate CSS
4. Do NOT automatically remove usages — warn about them

---

## Step 3 — [SCRIPT] Rebuild Tokens + Commit

<!-- shared: _shared/registry-update.md -->

Update `tokens` section with `lastSyncedAt`.

Commit message: `chore: remove token <name>`

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Variable not found | Stop: "No variable '<name>' found" |
| Variable has active usages | Warn prominently; require explicit confirmation |
| Build fails after removal | Print error |
