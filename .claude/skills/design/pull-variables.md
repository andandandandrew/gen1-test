# Workflow: pull-variables

Syncs Figma variable collections into the codebase using the existing build pipeline. Applies only what has changed.

**Direction:** Figma → Code
**Aliases:** `update-variables` (deprecated)

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0  — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1  — [SCRIPT] Fetch Figma variables + save source JSON
[ ] Step 1b — [SCRIPT] Re-extract alias chains from Figma
[ ] Step 2  — [SCRIPT] Run build pipeline + capture diff
[ ] Step 3  — [SCRIPT] Print diff summary
[ ] Step 4  — [LLM]   STOP: present diff to user
[ ] Step 5  — [SCRIPT] (After approval) Commit + update registry
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design pull-variables` -->

Also check that `<paths.tokensSource>` (`tokens/source/figma-var-collection.json`) exists. If it is missing, warn the user that this repo may not have been initialized, then ask whether to proceed anyway.

---

## Step 1 — [SCRIPT] Fetch Figma Variables + Save Source JSON

Read the current contents of `<paths.tokensSource>` and hold it in memory as `previousSource` (for diffing in Step 2).

Call:
```
figma_get_variables({
  enrich: true,
  export_formats: ["css"],
  include_usage: true,
  include_dependencies: true
})
```

<!-- shared: _shared/variable-freshness.md -->

After receiving the response, check for staleness:
- If the response contains `cached: true`, print the staleness warning from the shared fragment.
- Ask the user whether to proceed with potentially stale data or abort.

If the response returns no collections, **do not overwrite the source file**. Print:
> `figma_get_variables` returned no collections. Aborting to avoid overwriting existing data. Check your Figma connection and file.

Otherwise, save the complete raw MCP response verbatim to `<paths.tokensSource>`, overwriting the existing file.

---

## Step 1b — [SCRIPT] Re-extract Alias Chains

<!-- shared: _shared/alias-extraction.md -->

Re-extract alias chains from Figma to ensure `figma-aliases.json` stays in sync with the current variable structure. This prevents alias drift when designers add or modify Color variables.

Save the output to `<paths.tokensSource>/../figma-aliases.json`, overwriting the existing file.

Apply the safety checks from the shared fragment (abort if count drops to 0, warn if < 80% of previous).

---

## Step 2 — [SCRIPT] Run Build Pipeline + Capture Diff

Read the current contents of `<paths.tokensCSS>` and hold it in memory as `beforeCSS`.

Run the build script:
```bash
<commands.tokensBuild>
```

If the build fails, stop and print the error. Do not proceed.

Read the new contents of `<paths.tokensCSS>` and hold it as `afterCSS`.

Compute the diff between `beforeCSS` and `afterCSS` by comparing CSS custom property declarations:
- **Added** — present in `afterCSS`, absent in `beforeCSS`
- **Removed** — present in `beforeCSS`, absent in `afterCSS`
- **Changed** — present in both but value differs

---

## Step 3 — [SCRIPT] Print Diff Summary

Print the diff before asking for approval:

```
Variables diff (design-tokens.css):
  + 3 added   (--color-surface-overlay, --spacing-2xl, --radius-xs)
  ~ 2 changed (--color-brand-primary: #4375FF → #3D6EF5, --font-size-lg: 18px → 20px)
  - 1 removed (--color-deprecated-teal)
```

If there are no changes, print:
> `design-tokens.css` is already up to date. No changes were made.

Then stop — do not proceed to Step 4.

Note: Removed CSS vars are **not** automatically deleted by the build script. If any were removed from Figma, note them here with:
> Action required: verify no usages of `--color-deprecated-teal` before removing it from the source.

---

## Step 4 — [LLM] STOP: Present to User

**Do not proceed to Step 5 without explicit user approval.**

<!-- shared: _shared/recency-check.md -->

Before presenting the diff, run the pull-direction recency check. If `registry.tokens[collection].lastPushedAt` is more recent than `lastSyncedAt`, include the recency warning above the diff summary.

Present:
1. Any recency warnings (if applicable)
2. The diff summary from Step 3
3. The source file that was updated: `<paths.tokensSource>`
4. The alias file that was updated: `<paths.tokensSource>/../figma-aliases.json`
5. The CSS file that was regenerated: `<paths.tokensCSS>`
6. Any removed variables requiring developer review

<!-- shared: _shared/approval-gate.md -->

---

## Step 5 — [SCRIPT] After Approval: Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   For each token collection in the `tokens` section of `design-gen.registry.json`, update:
   ```json
   {
     "lastSyncedAt": "<current ISO timestamp>",
     "syncedBy": "pull-variables"
   }
   ```

   Update the top-level `lastUpdated` field. Write the file back.

2. Stage and commit all files together:
   ```
   <paths.tokensSource>
   <paths.tokensSource>/../figma-aliases.json
   <paths.tokensCSS>
   src/design-system/design-gen.registry.json
   ```
   Commit message: `chore: sync design variables from Figma`

---

## Error Handling

| Condition | Action |
|---|---|
| `figma_get_variables` returns no collections | Do not overwrite source. Print error and stop. |
| Build script fails | Print the error output. Do not commit anything. |
| CSS parse produces unexpected format | Note it but do not block — the build script is authoritative. |
| User declines approval | Stop cleanly. The source JSON has already been written (Step 1), but the CSS was already regenerated by the build script. Remind user that `<paths.tokensSource>` was updated and should be committed or reverted. |
