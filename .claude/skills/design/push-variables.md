# Workflow: push-variables

Syncs CSS design tokens from code into Figma variable collections.

**Direction:** Code → Figma

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Read local design-tokens.css, parse CSS custom properties
[ ] Step 2 — [SCRIPT] Fetch Figma variables + build ID resolution map
[ ] Step 3 — [SCRIPT] Compute diff (local vs Figma): additions, updates, deletions
[ ] Step 4 — [LLM]   Classify ambiguous mappings
[ ] Step 5 — [LLM]   GATE: Present changeset, wait for approval
[ ] Step 6 — [SCRIPT] Execute batch writes
[ ] Step 7 — [SCRIPT] Read-back verification
[ ] Step 8 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design push-variables` -->

---

## Step 1 — [SCRIPT] Read Local Tokens

Read `<paths.tokensCSS>` (`tokens/build/css/design-tokens.css`).

Parse all CSS custom property declarations from both `:root {}` and `[data-theme="dark"] {}` blocks.

Build a map:
```
{
  "--root-gray-100": { light: "#F5F5F5", dark: null },
  "--color-base-bg-surface-1": { light: "#FFFFFF", dark: "#0A0A0A" },
  ...
}
```

---

## Step 2 — [SCRIPT] Fetch Figma Variables + Build ID Resolution Map

<!-- shared: _shared/id-resolution.md -->

Build the full resolution map of Figma variable names → IDs.

---

## Step 3 — [SCRIPT] Compute Diff

Compare local tokens against Figma variables:

- **Additions** — CSS vars with no matching Figma variable (new tokens to create)
- **Updates** — CSS vars where the resolved value differs from Figma (values to update)
- **Deletions** — Figma variables with no matching CSS var (only flagged, not auto-deleted)
- **Unchanged** — matching on both sides

For value comparison:
- COLOR: compare hex values (normalize to lowercase 6-digit hex)
- FLOAT: compare numbers
- STRING: compare strings

---

## Step 4 — [LLM] Classify Ambiguous Mappings

Some CSS vars may not cleanly map to Figma variable names. Present these for user classification:

```
Ambiguous mappings (need your input):
  --custom-overlay-bg   → No matching Figma collection/path. Options:
    a) Create in "Color" collection as "custom/overlay-bg"
    b) Create in "Root Colors" collection as "custom-overlay-bg"
    c) Skip this variable
```

Wait for user input on each ambiguous mapping.

---

## Step 5 — [LLM] GATE: Present Changeset

<!-- shared: _shared/figma-write-preflight.md -->
<!-- shared: _shared/recency-check.md -->

Before presenting the changeset, run the push-direction recency check:
1. Compare `registry.tokens[collection].lastSyncedAt` vs `lastPushedAt` — if no push since last sync, include the recency note.
2. Run git-based human edit detection against `src/design-system/tokens/`. If human commits found, include the code-edits-detected warning with commit subjects.

Include any warnings above the changeset.

Present the full changeset:
```
Push Variables Changeset:
  + 3 to create in Figma
    --color-new-surface → Color/new/surface (Light: #FFFFFF, Dark: #1A1A1A)
    ...
  ~ 2 to update in Figma
    --color-brand-primary: #4375FF → #3D6EF5 (Light mode)
    ...
  - 1 in Figma not in code (will NOT be deleted — use --delete flag to remove)
  = 48 unchanged

Proceed? (approve / cancel)
```

---

## Step 6 — [SCRIPT] Execute Batch Writes

### For updates:
Use `figma_batch_update_variables` with the resolved IDs:
```
updates: [
  { variableId: "<id>", modeId: "<lightModeId>", value: "#3D6EF5" },
  { variableId: "<id>", modeId: "<darkModeId>", value: "#2A4BB0" },
  ...
]
```

### For additions:
1. Determine target collection (from CSS var prefix → collection mapping)
2. Use `figma_batch_create_variables`:
```
{
  collectionId: "<id>",
  variables: [
    { name: "new/surface", resolvedType: "COLOR", valuesByMode: { "<lightModeId>": "#FFFFFF", "<darkModeId>": "#1A1A1A" } }
  ]
}
```

If a collection doesn't exist yet, create it first with `figma_create_variable_collection`.

### For deletions (only with `--delete` flag):
Use `figma_delete_variable` for each. Require double confirmation for deletions.

Batch in groups of up to 100 (API limit).

---

## Step 7 — [SCRIPT] Read-Back Verification

Use `figma_execute` with async API to read back all modified variables and verify values match:

```javascript
const collections = await figma.variables.getLocalVariableCollectionsAsync();
// ... read specific variables by ID, compare values
```

Report any mismatches. Retry failed writes once.

---

## Step 8 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Update `tokens` section:
```json
{
  "lastSyncedAt": "<ISO timestamp>",
  "lastPushedAt": "<ISO timestamp>",
  "syncedBy": "push-variables"
}
```

Stage and commit:
```
src/design-system/design-gen.registry.json
```
(No code files are modified — only Figma was changed)

Commit message: `chore: push design variables to Figma (<N> created, <M> updated)`

---

## Error Handling

| Condition | Action |
|---|---|
| `design-tokens.css` not found | Stop: "No token file found. Run /design pull-variables first." |
| Figma connection lost mid-write | Stop. Report how many writes completed. Partial state is safe (each write is atomic). |
| Batch write partially fails | Report failures. Retry failed items individually. |
| Read-back mismatch | Retry once. If still mismatched, warn user. |
| Collection doesn't exist for a prefix | Ask user whether to create it or skip those variables |
| User cancels at gate | Stop cleanly. No Figma changes made. |
