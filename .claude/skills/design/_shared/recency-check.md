# Shared Fragment: Sync Recency Check

Detects potential cross-direction conflicts by comparing timestamps in the registry. Phase 1: advisory warnings only (does not block operations).

## For Pull Operations (Figma -> Code)

Check the registry for `lastPushedAt` on the target:
- Components: `registry.components[name].lastPushedAt`
- Variables: `registry.tokens[collection].lastPushedAt` (if present)

**If `lastPushedAt` exists AND is more recent than `lastSyncedAt`:**

Print this warning prominently above the changeset:

```
+------------------------------------------------------------------+
| RECENCY WARNING                                                  |
| A push to Figma occurred at <lastPushedAt>                       |
| (after last pull at <lastSyncedAt>).                             |
| This pull may overwrite values that were intentionally pushed.   |
| Review the changeset carefully before approving.                 |
+------------------------------------------------------------------+
```

## For Push Operations (Code -> Figma)

Two checks, run in sequence:

### Check 1: Registry-based Figma recency

Check `lastSyncedAt` vs `lastPushedAt`:
- If `lastSyncedAt > lastPushedAt` (or no push recorded): Figma may have newer data. Print:

```
+------------------------------------------------------------------+
| RECENCY NOTE                                                     |
| The last sync from Figma was at <lastSyncedAt> but no push has   |
| occurred since. Figma may contain changes not yet in code.       |
| Consider running /design pull first to check for Figma updates.  |
+------------------------------------------------------------------+
```

### Check 2: Git-based code-side human edit detection

Run:
```bash
git log --no-merges --since="<lastSyncedAt>" --grep="Co-Authored-By: Claude" --invert-grep --oneline -- <codePath>
```

This returns only commits NOT made by Claude (i.e., human edits).

**If human commits are found**, list them in the warning:

```
+------------------------------------------------------------------+
| CODE EDITS DETECTED                                              |
| The following human edits were made since last sync:              |
|   - <commit subject 1>                                           |
|   - <commit subject 2>                                           |
| This push will send these changes to Figma.                      |
+------------------------------------------------------------------+
```

**If no human commits found** (all edits since last sync were by Claude): no warning needed for this check.

## Path Resolution

- **Components:** `<codePath>` = `<paths.components>/<ComponentName>/`
- **Variables:** `<codePath>` = `src/design-system/tokens/`

## Registry Fields Used

| Field | Set by | Purpose |
|-------|--------|---------|
| `lastSyncedAt` | pull-components, pull-variables, add-component | When we last read from Figma |
| `lastPushedAt` | push-components, push-variables | When we last wrote to Figma |
| `syncedBy` | All sync operations | Which command last touched this entry |

## Notes

- This is Phase 1 (warn only). Warnings appear inside the existing approval gates — they do not add a new gate or block proceeding.
- If registry fields are missing (e.g., component was never pushed), skip the corresponding check silently.
- The git command is fast (~37ms) and safe to run on every push gate.
