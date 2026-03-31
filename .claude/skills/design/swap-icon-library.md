# Workflow: swap-icon-library

Change the icon library used across the entire design system. Updates all component import paths, icon name references, TypeScript types, and `config.icons.*` in one pass.

**Usage:** `/design swap-icon-library <new-library> [--import-path <path>] [--icon-type <type>]`

No Figma MCP required — this is a codebase-only refactor.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — Read config + validate arguments
[ ] Step 1 — Discover affected files
[ ] Step 2 — Present change plan + confirm
[ ] Step 3 — Execute swaps
[ ] Step 4 — Update config
[ ] Step 5 — Print summary + commit
```

---

## Step 0 — Read Config + Validate Arguments

Read `src/design-system/design-gen.config.json`.

Extract current icon config:
- `config.icons.packageName` (current library import)
- `config.icons.importPath` (current import path — may differ from packageName for scoped packages)
- `config.icons.iconType` (current TypeScript type string)

**Parse arguments** from the command invocation. The first positional argument is `<new-library>`. Optional flags:
- `--import-path <path>` — override import path (useful for `@heroicons/react/24/outline` sub-paths)
- `--icon-type <type>` — override TypeScript type

**Known library lookup table:**

| Library arg | packageName | importPath | iconType |
|---|---|---|---|
| `lucide-react` | `lucide-react` | `lucide-react` | `LucideIcon` |
| `@heroicons/react` | `@heroicons/react` | `@heroicons/react/24/outline` | `React.ComponentType<React.SVGProps<SVGSVGElement>>` |
| `@phosphor-icons/react` | `@phosphor-icons/react` | `@phosphor-icons/react` | `Icon` |
| `@tabler-icons/react` | `@tabler-icons/react` | `@tabler-icons/react` | `TablerIcon` |
| `react-feather` | `react-feather` | `react-feather` | `Icon` |

If the provided `<new-library>` matches a key above, resolve `packageName`, `importPath`, and `iconType` from the table. `--import-path` and `--icon-type` flags override the table defaults.

If `<new-library>` is **not** in the table (custom library):
- `packageName` = the provided argument
- `importPath` = value from `--import-path` flag, or same as packageName if not provided
- `iconType` = value from `--icon-type` flag, or `React.ReactNode` if not provided
- Print a note: "Custom library — icon name mapping will not be available. Imports will be updated but icon names must be verified manually."

**Guard:** If `config.icons.packageName` already equals the resolved `packageName`, stop and print:
> Icon library is already set to `[packageName]`. No changes needed.

---

## Step 1 — Discover Affected Files

Scan all `*.tsx` files under `<paths.components>` using Glob.

For each file, check if it contains an import from `config.icons.importPath`. Build a list of affected files.

Also scan for usage of `config.icons.iconType` in TypeScript type annotations (e.g. `icon: LucideIcon`, `Icon: LucideIcon`, `type: LucideIcon`).

**Common icon name mapping** (best-effort — only applies between known libraries):

These icon names exist under the same name in lucide-react, @phosphor-icons/react, @tabler-icons/react, and react-feather:
```
ChevronDown, ChevronRight, ChevronUp, ChevronLeft,
X, Check, Search, Plus, Minus,
ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
Menu, Settings, User, Mail, Phone,
Home, Star, Bell, Info, Trash, Eye, EyeOff,
Lock, Calendar, Clock, Globe, Link, Image, File, Folder,
Filter, Download, Upload, Copy, ExternalLink,
MoreVertical, MoreHorizontal, Edit, Tag
```

For `@heroicons/react`, note that names follow a different convention (e.g. `ChevronDownIcon` instead of `ChevronDown`). When swapping to/from heroicons, names cannot be auto-mapped — flag all icon usages with TODO comments.

Build the change plan:
```
changeplan: {
  affectedFiles: string[],         // files that import from current icon library
  iconImportsPerFile: { file: string, imports: string[] }[],
  iconTypeUsagesPerFile: { file: string, count: number }[],
  nameMapping: { from: string, to: string }[],   // icons that map cleanly
  unmappedIcons: { file: string, iconName: string }[]  // icons needing manual review
}
```

---

## Step 2 — Present Change Plan + Confirm

Print the change plan:

```
swap-icon-library: [current] → [new]

Files to update ([n]):
  src/design-system/components/Button/Button.tsx
    imports: ChevronDown, X
    type ref: LucideIcon × 1

  src/design-system/components/Select/Select.tsx
    imports: ChevronDown, ChevronUp
    type ref: LucideIcon × 2

Icon name mapping:
  ✓ ChevronDown → ChevronDown   (matched)
  ✓ X → X                       (matched)
  ✗ RefreshCw → UNMAPPED        (needs manual replacement)

TypeScript type: LucideIcon → TablerIcon ([n] usages)

Config update:
  icons.packageName:  lucide-react → @tabler-icons/react
  icons.importPath:   lucide-react → @tabler-icons/react
  icons.iconType:     LucideIcon   → TablerIcon

[n] files will be modified. [n] icon names need manual review.
```

<!-- shared: _shared/approval-gate.md -->

Wait for explicit `confirm` before proceeding.

---

## Step 3 — Execute Swaps

For each affected file:

**1. Update import statement:**
```tsx
// Before:
import { ChevronDown, X } from 'lucide-react';

// After:
import { ChevronDown, X } from '@tabler-icons/react';
```

Use Edit to make the replacement. Replace only the import path string — do not change import names unless a mapping is specified.

**2. Replace unmapped icon names** with a TODO comment inline:
```tsx
// Before:
import { RefreshCw } from 'lucide-react';
<RefreshCw className="..." />

// After:
import { /* TODO: replace RefreshCw with equivalent from @tabler-icons/react */ } from '@tabler-icons/react';
{/* TODO: replace RefreshCw with equivalent from @tabler-icons/react */}
```

**3. Replace TypeScript type references:**
```tsx
// Before:
icon: LucideIcon

// After:
icon: TablerIcon
```

If the type comes from a type import (`import type { LucideIcon } from 'lucide-react'`), update the import as well.

---

## Step 4 — Update Config

Edit `src/design-system/design-gen.config.json`:
- Set `icons.packageName` to the new package name
- Set `icons.importPath` to the new import path
- Set `icons.iconType` to the new icon type

Use Edit to make surgical replacements in the JSON. Do not rewrite the entire config file.

---

## Step 5 — Print Summary + Commit

Print:

```
swap-icon-library complete

  [n] files updated
  [n] icon names mapped automatically
  [n] icon names need manual replacement (marked with TODO comments — search for "TODO: replace" to find them)

  Config updated:
    icons.packageName: [old] → [new]
    icons.importPath:  [old] → [new]
    icons.iconType:    [old] → [new]
```

If there are unmapped icons, add:
```
  ⚠️  Run: grep -r "TODO: replace" src/design-system/components/
     to find all icons that need manual replacement.
```

Stage all modified files and commit:
```
git add src/design-system/components src/design-system/design-gen.config.json
git commit -m "chore(design-system): swap icon library from [old] to [new]"
```

---

## Error Handling

| Condition | Action |
|---|---|
| No `<new-library>` argument provided | Print usage: `/design swap-icon-library <library>` with the known libraries table. Stop. |
| `config.icons.packageName` is empty | Warn: "No icon library is currently configured. Set `icons.packageName` in config first." Stop. |
| No component files found importing from current library | Print: "No files found importing from `[current library]`. Config will be updated but no file edits needed." Proceed to Step 4. |
| A file has a complex re-export of icons (e.g. `export * from 'lucide-react'`) | Flag it in the summary: "Complex icon re-export found in [file] — review manually." Do not attempt to edit these. |
