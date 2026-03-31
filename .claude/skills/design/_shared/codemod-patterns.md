# Shared Fragment: Codemod Patterns

Patterns for rewriting imports and transforming JSX props across consumer files. Used by relocate, upgrade, swap, and extract skills.

---

## Import Rewriting

### Pattern 1: Simple path change (relocate)

```
// Before
import { Button } from '../shared/CustomButton';
import { Button } from './features/shared/CustomButton';

// After
import { Button } from '@ds/components/CustomButton';
```

**Script approach:** `node src/design-system/scripts/apply-rename.mjs --old "<old-import-path>" --new "<new-import-path>" --files "src/**/*.{ts,tsx}"`

**Inline approach (if script unavailable):** Use `find-references.mjs` (or Grep fallback) to locate all import statements referencing the old path. Then use the Edit tool with the exact old import line as `old_string` and the new import as `new_string`.

### Pattern 2: Named export change (rename)

```
// Before
import { OldName } from '@ds/components';

// After
import { NewName } from '@ds/components';
```

Use Edit tool with `replace_all: true` on each file — replaces both import and all JSX usages of `<OldName`.

### Pattern 3: Default → named export

```
// Before
import Button from '../shared/Button';

// After
import { Button } from '@ds/components/Button';
```

This requires two edits per file: the import statement AND any JSX usage if the local name differs.

---

## JSX Prop Transforms

Apply these patterns when migrating component usages (upgrade, swap):

### Rename prop
```tsx
// Before: <Select onSelect={handler} />
// After:  <Select onChange={handler} />
```

### Change prop value
```tsx
// Before: <Button type="danger" />
// After:  <Button appearance="secondary" />
```

### Split prop
```tsx
// Before: <Input validation={{ error: true, message: "Required" }} />
// After:  <Input error errorMessage="Required" />
```

### Merge props
```tsx
// Before: <Card header="Title" subheader="Subtitle" />
// After:  <Card title={{ main: "Title", sub: "Subtitle" }} />
```

### Remove prop
```tsx
// Before: <Button raised onClick={fn} />
// After:  <Button onClick={fn} />
```

### Add required prop
```tsx
// Before: <Select items={opts} />
// After:  <Select options={opts} value={undefined} />
```
When a new required prop has no source equivalent, insert `{undefined}` or a sensible default and add a TODO comment.

---

## TODO Insertion

For ambiguous transforms that cannot be automated:

```tsx
// [DS-MIGRATE]: Manual review needed — `customProp` has no equivalent in DS Button.
// Options: (1) remove if unused, (2) use data-* attribute, (3) extend DS component
<Button customProp={value} onClick={fn} />
```

Use the prefix from `config.migration.todoPrefix` (default: `[DS-MIGRATE]`).

---

## Execution Order

1. Run `find-references.mjs` to get all consumer files
2. Classify each usage (clean / ambiguous / breaking) per the migration plan
3. Apply clean transforms first (automated, no judgment needed)
4. Insert TODO comments for ambiguous cases
5. Skip breaking cases (these require the migration plan's "Ambiguous Cases" section)
6. Report: X automated, Y TODO'd, Z skipped
