# Workflow: swap-instances

Replaces all usages of one component with another, applying prop transforms. Optionally removes the source component when all references are eliminated.

**Direction:** Code mutation (modifies consumer files)

## Input

- `<source>` — component to replace (e.g. `SettingsInput`) OR `<tag> in <file>` for element-to-component mode (e.g. `<button> in LoginForm.tsx`)
- `<target>` — component to replace with (e.g. `Input` from DS)
- `[--plan <path>]` — optional path to a pre-built migration plan
- `[--transform <rules>]` — optional inline transform rules (JSON or DSL)

## Steps

### Step 0 — Mode Detection

Determine swap mode from the `<source>` format:

- **Component-to-Component mode:** `<source>` is a component name (e.g. `SettingsInput`) → proceed to Step 1 as normal
- **Element-to-Component mode:** `<source>` matches `<tag> in <file>` pattern (e.g. `<button> in LoginForm.tsx`, `<input> in Settings.tsx`) → use element-mode alternatives below
  - No source component to resolve, no source props interface
  - Skip Steps 1.3 and 11 (no source file to read or remove)

### Step 1 — Validate

1. Confirm source component exists (in codebase — not necessarily in DS registry)
2. Confirm target component exists in `<registry.path>` (or is importable)
3. Read both components' source files to extract props interfaces (**Component mode only** — skip in element mode)
4. If `--plan` provided, read and validate the plan file
5. If `--transform` provided, parse the transform rules

### Step 2 — Generate Transform Rules

If no plan and no transform rules provided:

**Element mode alternative (Step 2e):**

1. Read the target file, find all `<elementTag>` instances, extract attributes from JSX usage
2. Read the DS component's props interface (from registry or source file)
3. Map attributes:
   - Native HTML attrs (`type`, `id`, `placeholder`, `value`, `onChange`, etc.) → pass through directly (DS components extend native element props via `{...rest}`)
   - `className` / `styles.*` → check if DS component defaults cover the styles; if yes, remove; if not, keep as `className` or convert to `style` prop
   - Adjacent `<label>` element → collapse into `label` prop if DS component supports it
   - Adjacent error `<span>` / `<p>` → collapse into `errorMessage` prop if supported
4. Produce mapping table (same format as component mode, "Attribute" column instead of "Source Prop"):

| Attribute | Target Prop | Transform | Confidence |
|-----------|------------|-----------|------------|
| `type="submit"` | `type` | pass-through | high |
| `className={styles.submitButton}` | (removed) | DS default covers styling | high |
| `children` | `children` | pass-through | high |

Then continue to Step 3 with these transform rules.

**Component mode (default):**

Perform prop compatibility analysis:

<!-- shared: _shared/replacement-analysis.md -->

Then classify each mapping into confidence levels:

| Source Prop | Target Prop | Transform | Confidence |
|------------|------------|-----------|------------|
| `label` | `label` | identical | high |
| `errorMessage` | `error` | renamed + type-changed (string → boolean) | medium |
| `placeholder` | `placeholder` | identical | high |
| (none) | `id` | added (optional) | low |

Confidence levels:
- `high` — same name and compatible type (includes Supported props from analysis)
- `medium` — semantic match with type change (includes Mappable props from analysis)
- `low` — no clear mapping, best guess (includes Breaking props from analysis)

### Step 3 — Discover Source Usages

`[SCRIPT]` Find all usages of the source component:

```bash
node src/design-system/scripts/find-references.mjs --type component --name <source> --scope src/
```

<!-- shared: _shared/script-or-inline.md -->

### Step 4 — Classify Usages

`[LLM]` For each usage found, classify it:

- **Clean:** all source props map to target props with high confidence → auto-swap
- **Ambiguous:** some props need judgment (medium confidence) → swap with TODO
- **Breaking:** props that have no target equivalent or incompatible types → TODO only

### Step 5 — Generate Execution Plan

<!-- shared: _shared/migration-plan-template.md -->

Include:
- **Summary:** swap `<source>` → `<target>` across `<n>` files
- **Prop Mapping:** the transform rules from Step 2
- **Breaking Changes:** props that don't map
- **Ambiguous Cases:** medium-confidence mappings
- **Files Affected:** each consumer file with classification

### Step 6 — Approval Gate

<!-- shared: _shared/approval-gate.md -->

Present the plan with per-file breakdown.

### Step 7 — Rewrite Clean Usages

`[SCRIPT]` Apply transforms:

<!-- shared: _shared/codemod-patterns.md -->

**Element mode:**
1. Add DS import: `import { <target> } from '<packageNamespace>/components/<target>'` (no old import to replace)
2. Replace `<elementTag>` → `<DSComponent>` (and closing tags if not self-closing)
3. Transform attributes per mapping (pass-through, remove className, collapse adjacent markup)
4. Collapse adjacent markup into props (e.g., `<label>` before `<input>` → `label` prop on `<Input>`)
5. Remove CSS classes from the module CSS file that are no longer referenced anywhere

**Component mode:**
1. Replace import: `import { <source> }` → `import { <target> } from '<packageNamespace>/components/<target>'`
2. Replace JSX tag: `<source>` → `<target>`
3. Apply prop transforms (rename, value change)
4. Remove the old import if no longer used

### Step 8 — Insert TODOs for Ambiguous/Breaking

`[LLM]` For each non-clean usage:

```tsx
// [DS-MIGRATE]: Replace <source> with <target>. Prop mapping needed:
// - errorMessage (string) → error (boolean): convert truthy check
// - <other issues>
<SourceComponent errorMessage="Required" ... />
```

### Step 9 — Update Migration State

Update `migration-state.json` — add to `activeMigrations`:
```json
{
  "type": "swap",
  "source": "<source>",
  "target": "<target>",
  "completedAt": "<ISO timestamp>",
  "cleanSwaps": <n>,
  "todoInsertions": <n>,
  "sourceRemoved": true|false
}
```

### Step 10 — Verify Zero Remaining Usages

`[SCRIPT]` Run reference check for the source component:

```bash
node src/design-system/scripts/find-references.mjs --type component --name <source> --scope src/
```

<!-- shared: _shared/script-or-inline.md -->

If references remain (TODO-marked ambiguous usages or other consumers), skip removal and print guidance:
```
Source component <source> still has <n> reference(s). Resolve TODOs before removing:
  <file>:<line> — TODO: <reason>
```

If zero references remain, proceed to Step 11.

### Step 11 — Remove Source Component Files

**Element mode:** Skip this step entirely — there is no source component file to remove. The element was inline in a consumer file, not a standalone component.

**Component mode:** Delete the source component's files:
1. Delete the source TSX file
2. Delete associated CSS/module file (`.module.css`, `.css`) if it exists
3. Delete any co-located test/story files for the source component
4. If the directory is now empty, delete it
5. Remove from any barrel index (`index.ts`, `index.tsx`) that re-exports the source

Print what was deleted:
```
Removed source files:
  - <source>.tsx
  - <source>.module.css
  - <directory>/ (empty)
```

### Step 12 — Commit

```
refactor: swap <source> instances with DS <target>

Replaced <n> clean usages, inserted <n> TODOs for manual review.
Source removed: yes/no
```
