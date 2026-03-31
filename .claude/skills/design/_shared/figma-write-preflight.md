# Shared Fragment: Figma Write Preflight

This fragment is used by all **push** operations (code → Figma). It ensures safe writes via a preview-confirm-verify pattern.

---

## Pre-write checks

1. **Figma connection:** Run the standard preflight check.
   <!-- shared: _shared/figma-preflight.md -->

2. **Compute changeset:** Before any writes, build a full diff of what will change:
   - **Additions** — items in code that don't exist in Figma
   - **Updates** — items in both but with differing values
   - **Deletions** — items in Figma that don't exist in code (only if `--delete` flag is passed; otherwise just warn)

3. **Present changeset for approval:**

   ```
   Push changeset (<target>):
     + <N> to add     (<list first 5, then "and N more">)
     ~ <N> to update  (<list first 5, then "and N more">)
     - <N> to delete  (<list first 5, then "and N more">)
     = <N> unchanged

   Proceed? (approve / cancel)
   ```

   <!-- shared: _shared/approval-gate.md -->

   **Do not execute any writes until the user explicitly approves.**

---

## Post-write verification

After all writes complete:

1. **Read-back:** Use `figma_execute` with async Figma API to read back the values just written. Do not rely on `figma_get_variables` (caching issues — see Gate 0 validation report).

2. **Compare:** Verify each written value matches the intended value.

3. **Report:**
   ```
   Write verification:
     ✓ <N> values confirmed
     ✗ <N> mismatches (list each with expected vs actual)
   ```

4. If any mismatches:
   - Retry the failed writes (max 1 retry per value)
   - If still mismatched after retry, report as warning and continue

---

## Constraint notes (from Gate 0 validation)

- **Variable writes** use native structured tools (`figma_batch_create_variables`, `figma_batch_update_variables`) — these work without permission issues.
- **Component property writes** and **node manipulation** may require `figma_execute` fallback if structured tools are permission-denied.
- **Style writes** must use `figma_execute` exclusively (no structured style write tools).
- **Always use Async API variants** in `figma_execute`: `getNodeByIdAsync`, `getLocalTextStylesAsync`, `getLocalVariableCollectionsAsync`.
- **Font loading required** before text property changes: `await figma.loadFontAsync(...)`.
- **Color format in `figma_execute`:** Use `{ r, g, b }` with 0-1 floats, not hex strings.
