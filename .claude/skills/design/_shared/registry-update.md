# Shared Fragment: Registry Update + Commit

Standard pattern for reading, updating, and writing `design-gen.registry.json`, then staging and committing.

**Precondition:** This fragment only applies when `WRITE_REGISTRY` is `true` (i.e., `ENV_MODE` is `"full"` or `"config-only"`). In standalone/interactive modes, the calling workflow handles file staging and commits directly without registry involvement. If `WRITE_REGISTRY` is `false`, skip this fragment entirely.

---

## Registry Update Pattern

1. Read the current `<registry.path>` JSON. If the file does not exist, create it with:
   ```json
   { "lastUpdated": "", "components": {}, "tokens": {}, "styles": {} }
   ```

2. Merge your changes into the appropriate section (`components`, `tokens`, or `styles`). The calling workflow specifies which fields to set.

3. Update the top-level `lastUpdated` field to the current ISO timestamp.

4. Write the file back.

## Commit Pattern

- Stage all modified files using `git add <file1> <file2> ...` — list specific files, never use `git add -A`.
- `design-gen.registry.json` is always included in the commit.
- Use the commit message specified by the calling workflow.
- The calling workflow defines the exact file list and commit message.
