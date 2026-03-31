# Workflow: deprecate-component

Marks a component as deprecated in its types, story, and docs. Adds a migration guide pointing to a replacement component. Does not delete anything. No Figma MCP calls required.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 1 — Validate arguments
[ ] Step 2 — Add JSDoc deprecation notice to .tsx
[ ] Step 3 — Add runtime useEffect warning to .tsx
[ ] Step 4 — Update stories file
[ ] Step 5 — Create migration guide (if replacement provided)
[ ] Step 6 — Update design-gen.registry.json
[ ] Step 7 — STOP: present summary to user
[ ] Step 8 — (After approval) Commit all files
```

---

## Step 1 — Validate Arguments

<!-- shared: _shared/file-naming.md -->

Use the file map from the fragment above to determine which files exist for this component.

- Confirm `<ComponentName>` is provided. If not, stop:
  > Usage: `/design deprecate-component <ComponentName> [--replacement <ReplacementName>]`
- Confirm `<paths.components>/<ComponentName>/` exists. If not, stop:
  > Component `<ComponentName>` not found. Use `/design diff-components` to see available components.
- If `--replacement <ReplacementName>` is provided, check if `<paths.components>/<ReplacementName>/` exists. If not, warn but do not stop:
  > Warning: replacement component `<ReplacementName>` not found in codebase. Proceeding without a verified replacement path.
- If no `--replacement` is specified, proceed without a migration target.
- If the component is already deprecated (JSDoc `@deprecated` already present in its `.tsx`), print a notice and skip Steps 2–3. Still apply Steps 4–6 in case they are out of sync.

---

## Step 2 — Add JSDoc Deprecation Notice to `.tsx`

Read `<paths.components>/<ComponentName>/<ComponentName>.tsx`.

Add a JSDoc block immediately above the exported component function:

**With replacement:**
```tsx
/**
 * @deprecated Use <ReplacementName> instead. This component will be removed in the next major version.
 * Migration guide: <paths.migrations>/<ComponentName>-to-<ReplacementName>.md
 */
export function ComponentName(props: ComponentNameProps) {
```

**Without replacement:**
```tsx
/**
 * @deprecated This component is deprecated and will be removed in the next major version.
 * Review the design system for alternatives.
 */
export function ComponentName(props: ComponentNameProps) {
```

If the component is already deprecated (JSDoc block already present), skip this step.

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
**Native variant:** If a native component file exists (`<ComponentName>.native.tsx` for `DUAL_PLATFORM`, or `<ComponentName>.tsx` for `NATIVE_ONLY`), apply the same `@deprecated` JSDoc block above its exported function.
<!-- /shared-if -->

---

## Step 3 — Add Runtime Warning to `.tsx`

Add a `useEffect` to the component body that logs a deprecation warning in development.

Import `useEffect` if not already imported.

**With replacement:**
```tsx
useEffect(() => {
  if (process.env.NODE_ENV === 'development') {
    console.warn(
      '[Design System] <ComponentName> is deprecated. Use <ReplacementName> instead. ' +
      'See <paths.migrations>/<ComponentName>-to-<ReplacementName>.md'
    );
  }
}, []);
```

**Without replacement:**
```tsx
useEffect(() => {
  if (process.env.NODE_ENV === 'development') {
    console.warn('[Design System] <ComponentName> is deprecated and will be removed in the next major version.');
  }
}, []);
```

If a `useEffect` with `[]` dependency already exists in the component, add the warning inside it rather than creating a second `useEffect`.

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
**Native variant:** If a native component file exists (`<ComponentName>.native.tsx` for `DUAL_PLATFORM`, or `<ComponentName>.tsx` for `NATIVE_ONLY`), add the same `useEffect` + `console.warn` pattern. React Native supports `useEffect` and `console.warn` identically.
<!-- /shared-if -->

---

## Step 4 — Update Stories File

Read `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx`.

Make these changes:

### 4a — Move to `Deprecated/` category

Update the `title` in the meta object:
```tsx
title: 'Deprecated/<ComponentName>',
```

### 4b — Add a `Deprecated` story with an inline banner

Do **not** add a `decorators` array to the meta object. Instead, add a dedicated story that wraps the component with a deprecation banner:

```tsx
export const Deprecated: Story = {
  render: (args) => (
    <div>
      <div style={{ background: '#FEF3C7', border: '1px solid #F59E0B', borderRadius: 4, padding: '6px 12px', marginBottom: 12, fontSize: 13 }}>
        Deprecated — use <strong><ReplacementName></strong> instead
      </div>
      <<ComponentName> {...args} />
    </div>
  ),
};
```

If no replacement is provided, omit the "use X instead" text.

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
### 4b-native — Update native stories (if present)

If `<paths.components>/<ComponentName>/<ComponentName>.native.stories.tsx` exists, apply the same changes: move `title` to `'Deprecated/<ComponentName>'` and add a `Deprecated` story with the deprecation banner (using React Native `View` + `Text` elements instead of HTML `div`/`strong`).
<!-- /shared-if -->

### 4c — Update `parityReport` const

Update the existing `parityReport` const (do **not** add `export`):
```typescript
const parityReport = {
  ...existingFields,        // keep all existing fields unchanged
  deprecated: true,
  deprecatedAt: "<current ISO timestamp>",
  replacement: "<ReplacementName>",  // or null if none
};
```

---

## Step 5 — Create Migration Guide (if replacement provided)

If `--replacement` was provided, create `<paths.migrations>/<ComponentName>-to-<ReplacementName>.md`:

```markdown
# Migrating from <ComponentName> to <ReplacementName>

<ComponentName> is deprecated as of <current date>. Use <ReplacementName> instead.

## What changed

<!-- TODO: Fill in the key differences between the two components -->

## Migration steps

1. Replace all imports:
   ```tsx
   // Before
   import { <ComponentName> } from '<paths.components>/<ComponentName>';

   // After
   import { <ReplacementName> } from '<paths.components>/<ReplacementName>';
   ```

2. Update props:
   <!-- TODO: List any prop name or type changes -->

## Example

<!-- TODO: Add before/after usage example -->
```

If `<paths.migrations>` directory does not exist, create it first.

If no `--replacement` was provided, skip this step.

---

## Step 6 — Update `design-gen.registry.json`

Read `<registry.path>`. In the `components` section, update the `<ComponentName>` entry:
```json
{
  "status": "deprecated",
  "deprecatedAt": "<current ISO timestamp>"
}
```

Update the top-level `lastUpdated` field. Write the file back.

---

## Step 7 — STOP: Present to User

**Do not proceed to Step 8 without explicit user approval.**

Present:
1. Files modified:
   - `<paths.components>/<ComponentName>/<ComponentName>.tsx` (JSDoc + runtime warning)
   - `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx` (Deprecated/ category + Deprecated story + parityReport)
   <!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
   - `<paths.components>/<ComponentName>/<ComponentName>.native.tsx` (JSDoc + runtime warning, if present — DUAL_PLATFORM only; NATIVE_ONLY uses plain .tsx)
   - `<paths.components>/<ComponentName>/<ComponentName>.native.stories.tsx` (Deprecated/ category, if present)
   <!-- /shared-if -->
   - `src/design-system/design-gen.registry.json` (status: deprecated)
2. Files created (if replacement provided):
   - `<paths.migrations>/<ComponentName>-to-<ReplacementName>.md`
3. Next steps reminder:
   - If a migration guide was created, remind the user to fill in the TODOs
   - Suggest: `grep -r "<ComponentName>" src/` to find all usages

<!-- shared: _shared/approval-gate.md -->

---

## Step 8 — After Approval: Commit All Files

<!-- shared: _shared/registry-update.md -->

Commit all modified and created files:
```
<paths.components>/<ComponentName>/<ComponentName>.tsx
<paths.components>/<ComponentName>/<ComponentName>.stories.tsx
<paths.components>/<ComponentName>/<ComponentName>.native.tsx            (if present + DUAL_PLATFORM)
<paths.components>/<ComponentName>/<ComponentName>.native.stories.tsx    (if present + PLATFORM_INCLUDES_NATIVE)
<paths.migrations>/<ComponentName>-to-<ReplacementName>.md              (if created)
src/design-system/design-gen.registry.json
```
Commit message: `chore: deprecate <ComponentName> component`

---

## Error Handling

| Condition | Action |
|---|---|
| Component already deprecated (JSDoc present) | Skip Steps 2–3. Still apply Steps 4–6 in case they're out of sync. Note in summary. |
| Replacement component not found | Warn but proceed. Omit replacement references from all notices and migration guide. |
| `useEffect` already present | Append the warning inside the existing `useEffect` rather than adding a second one. |
| User declines approval | Stop cleanly. No commit made. |
