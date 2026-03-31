# Workflow: detach-component

Creates `<Name>.detached.tsx` — an editable copy of the component with traceability metadata.
No Figma MCP calls required.

## Checklist
[ ] Step 1 — Read source component
[ ] Step 2 — Check for existing detached file
[ ] Step 3 — Write ComponentName.detached.tsx
[ ] Step 4 — Lint check
[ ] Step 5 — Confirm not in index.ts + present to user

---

## Step 1 — Read Source Component

Read: `<paths.components>/ComponentName/ComponentName.tsx`

If the file does not exist, stop:
> `<ComponentName>` has not been imported yet. Use `/design add-component <ComponentName>` first.

---

## Step 2 — Check for Existing Detached File

Check if `<paths.components>/ComponentName/ComponentName.detached.tsx` exists.

If it exists:
> `ComponentName.detached.tsx` already exists. Overwrite it? (yes/no)

Wait for confirmation before proceeding.

---

## Step 3 — Write `ComponentName.detached.tsx`

Write to `<paths.components>/ComponentName/ComponentName.detached.tsx`.

Prepend this traceability block before the existing file content, replacing the original `/* Generated from Figma. */` header (or legacy `/* Auto-generated from Figma ... */`) if present:

    /* detached-from: ComponentName
     * source: src/design-system/components/ComponentName/ComponentName.tsx
     * detached-at: <current ISO timestamp>
     * Free to modify — not exported from index.ts.
     */

Then append the full original file content (minus the replaced header line).

---

## Step 4 — Lint Check

```bash
<commands.lint> -- <paths.components>/ComponentName/ComponentName.detached.tsx
```

Errors are blocking. Fix and re-run. Warnings are OK.

---

## Step 5 — Confirm Not in `index.ts` + Present

Read `<paths.components>/ComponentName/index.ts`.
Verify `.detached` is not exported from it. Do not modify it.

Present:
1. File path: `<paths.components>/ComponentName/ComponentName.detached.tsx`
2. Note: "This file is not exported from index.ts and will not affect the component library."
3. Note: "You can freely modify this file — it is detached from the original."
