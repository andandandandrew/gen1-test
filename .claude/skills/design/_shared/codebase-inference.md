# Shared Fragment: Codebase Inference

Infer design system conventions from the target directory and project when no `design-gen.config.json` exists. This fragment is called by `environment-mode-detection.md` in **standalone** and **interactive** modes only.

---

## Inputs

- `TARGET_DIR` — the directory where the component will be created (e.g. `src/components`)
- `PROJECT_ROOT` — the repository root (where `package.json` lives)

---

## Step I-1: Determine Target Directory

**Standalone mode** (`--target` provided): use the path directly.

**Interactive mode** (no `--target`): search for candidate directories, then ask the user.

```
Glob: src/**/components/
Glob: src/**/ui/
Glob: lib/components/
```

Present matches as a numbered list. If exactly one match, propose it as default. If no matches, ask the user to provide a path.

> Where should the component be created?
> 1. src/components (detected)
> 2. Enter a custom path

If the chosen path does not exist, ask: "Directory `<path>` does not exist. Create it? (yes/no)"

---

## Step I-2: Infer Styling Approach

Scan in order of specificity. Stop at the first confident signal.

| Priority | Signal | Detection Method | Result |
|----------|--------|-----------------|--------|
| 1 | `@theme` block in CSS entry point | Grep `src/**/*.css` for `@theme` | `tailwind-v4` |
| 2 | `tailwind.config.ts` or `tailwind.config.js` exists | Glob project root | `tailwind-v3` |
| 3 | Sibling components import `.module.css` | Grep `TARGET_DIR/**/*.tsx` for `from '.*.module.css'` | `css-modules` |
| 4 | Sibling components import side-effect `.css` | Grep `TARGET_DIR/**/*.tsx` for `import '.*.css'` (not `.module.css`) | `vanilla-css` |
| 5 | `tailwindcss` in `package.json` dependencies | Read `package.json` | `tailwind-v4` if version `>=4`, else `tailwind-v3` |
| 6 | No signal | — | `tailwind-v4` (default) |

Record which file/line produced the signal in the inference report.

---

## Step I-3: Infer Conditional Class Utility

Grep sibling `.tsx` files in `TARGET_DIR` (and one level of parent siblings if `TARGET_DIR` has no `.tsx` files yet):

| Priority | Signal | Detection Method | Result |
|----------|--------|-----------------|--------|
| 1 | `import { cn }` or `import cn from` | Grep `.tsx` files | `cn` — also record the import path (often a local utility) |
| 2 | `from 'clsx'` or `from "clsx"` | Grep `.tsx` files | `clsx` |
| 3 | `from 'classnames'` or `from "classnames"` | Grep `.tsx` files | `classnames` |
| 4 | `clsx` in `package.json` dependencies | Read `package.json` | `clsx` |
| 5 | `classnames` in `package.json` dependencies | Read `package.json` | `classnames` |
| 6 | No signal | — | `null` (use template literal concatenation) |

If multiple utilities detected, use the one with the most import occurrences.

---

## Step I-4: Infer Component Library Base

Grep sibling `.tsx` files in `TARGET_DIR`:

| Priority | Signal | Detection Method | Result |
|----------|--------|-----------------|--------|
| 1 | `from '@base-ui-components/react` or `from '@base-ui/react` | Grep imports | `base-ui` |
| 2 | `components/ui/` directory exists + `@radix-ui` imports | Glob + Grep | `shadcn-ui` |
| 3 | `from '@radix-ui/react-` | Grep imports | `none` (direct Radix usage, not a supported wrapper) |
| 4 | `@base-ui-components/react` or `@base-ui/react` in `package.json` | Read `package.json` | `base-ui` |
| 5 | No signal | — | `none` |

---

## Step I-5: Infer Icon Library

Grep sibling `.tsx` files and `package.json`:

| Package | Detection | `packageName` | `iconType` |
|---------|-----------|---------------|------------|
| `lucide-react` | Import or dep | `lucide-react` | `LucideIcon` |
| `@heroicons/react` | Import or dep | `@heroicons/react` | `React.ComponentType<React.SVGProps<SVGSVGElement>>` |
| `@phosphor-icons/react` | Import or dep | `@phosphor-icons/react` | `Icon` |
| `react-icons` | Import or dep | `react-icons` | `IconType` |
| No signal | — | `null` | `ReactNode` |

---

## Step I-6: Infer File Naming Conventions

Scan sibling component directories in `TARGET_DIR`:

| Convention | Detection Method | Record |
|------------|-----------------|--------|
| **Case** | Are directories/files PascalCase (`Button.tsx`) or kebab-case (`button.tsx`)? | `fileNaming.case` |
| **Barrel exports** | Does each component dir have an `index.ts` or `index.tsx`? | `fileNaming.barrel` (boolean) |
| **Co-located stories** | Are `*.stories.tsx` files in the same directory as the component? | `fileNaming.colocatedStories` (boolean) |
| **Co-located tests** | Are `*.test.tsx` or `*.spec.tsx` files co-located? | `fileNaming.colocatedTests` (boolean) |

If `TARGET_DIR` has no existing components, fall back to PascalCase + barrel + co-located stories (standard convention).

---

## Step I-7: Infer Token Availability

Search for existing design token files:

1. Glob for `**/design-tokens.css`, `**/tokens.css`, `**/variables.css` in `src/`
2. Grep global CSS files (e.g. `src/index.css`, `src/globals.css`, `src/app.css`) for `:root {` with `--color-` or `--spacing-` custom properties
3. If using Tailwind v4, check for `@theme` blocks that define custom properties

| Result | `tokens.file` | `tokens.format` |
|--------|---------------|-----------------|
| Token CSS file found | path to file | `css-custom-properties` |
| `@theme` block with tokens | path to CSS entry | `tailwind-theme` |
| No tokens found | `null` | `none` |

If tokens are found, read the file and make it available as the token reference for downstream steps.

---

## Step I-7.5: Detect Platform

Scan `package.json` dependencies to determine platform targets:

- If `react-native` in dependencies → include `"native"` in targets
- If `react` in dependencies (without `react-native`) → include `"web"` in targets
- If both `react` and `react-native` → `targets: ["web", "native"]`
- If neither → `targets: ["web"]` (default)

Set `CODEBASE_INFERENCE.platform = { targets: [...] }`.

---

## Step I-7.6: Native Styling Methodology

If `reactNativeInstalled` is true:
1. Check for `"uniwind"` in `package.json` deps → `styling.nativeApproach: "uniwind"`
2. If not found → `styling.nativeApproach: "stylesheet"` (default)

Also run navigation detection (same logic as phase-0-detection):
1. Check deps for `expo-router` → `react-native-navigation` → `@react-navigation/native`
2. First match wins; record in `platform.navigation` with `{ library, version, subPackages? }`
3. If none found → `platform.navigation: null`

Set `CODEBASE_INFERENCE.styling.nativeApproach` and `CODEBASE_INFERENCE.platform.navigation`.

---

## Step I-8: Detect Figma Source

In standalone/interactive modes, the Figma file is determined by the currently open file:

```
figma_get_status()
```

Extract `fileKey` and `fileName` from the response. If no file is open, ask the user to open the target Figma file in Figma Desktop and re-run.

---

## Inference Report

After all detection steps, print a summary for the user:

```
Environment: Standalone mode (no design-gen.config.json found)
Target directory: <TARGET_DIR>

Inferred configuration:
  Styling:        <approach> (detected <signal source>)
  Class util:     <util> (found in <N>/<M> sibling components)
  Library base:   <base> (<signal source>)
  Icons:          <package> / <type> (<signal source>)
  File naming:    <case> with <barrel|no barrel>, <colocated|separate> stories
  Tokens:         <file path> (<format>) | None detected
  Figma file:     <fileName> (<fileKey>)

Proceed with these settings? (yes / adjust)
```

If the user says **adjust**, present each value as a numbered list and let them override individual values. Re-print the report after adjustments.

---

## Conflict Handling

If conflicting signals are detected for any dimension (e.g. some siblings use CSS Modules, others use Tailwind):

1. Report the conflict explicitly:
   > Mixed styling detected: 3 files use CSS Modules, 2 files use Tailwind utilities.
2. Ask the user to choose
3. Record their choice

Never silently pick one approach when evidence is ambiguous.

---

## Output

This fragment produces a `CODEBASE_INFERENCE` object consumed by `environment-mode-detection.md`:

```
CODEBASE_INFERENCE: {
  targetDir: string
  styling: { approach: string, signal: string }
  classUtil: { name: string | null, importPath: string | null, signal: string }
  componentLibrary: { base: string, signal: string }
  icons: { packageName: string | null, iconType: string, signal: string }
  fileNaming: { case: string, barrel: boolean, colocatedStories: boolean, colocatedTests: boolean }
  tokens: { file: string | null, format: string, signal: string }
  figma: { fileKey: string, fileName: string }
  conflicts: string[]  // list of dimensions where conflicts were detected
  userOverrides: string[]  // list of dimensions the user manually adjusted
}
```
