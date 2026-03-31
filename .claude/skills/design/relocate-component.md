# Workflow: relocate-component

Moves a well-structured component from a feature directory into the design system, rewrites all imports, and registers it.

**Direction:** Code mutation (creates DS component, updates consumers)

## Input

- `<source-path>` — path to the component file (e.g. `src/features/shared/CustomButton.tsx`)
- `[target-name]` — optional DS component name (defaults to the export name from source)

## Steps

### Step 1 — Validate

1. Confirm source path exists and is a `.tsx` file
2. Extract the primary export name from the source file
3. Resolve target name: use provided name, or the export name
4. Check `<registry.path>` — target name must not already exist in `components`
5. Read config: `paths.components`, `paths.tokensCSS`, `project.packageNamespace`, `styling.approach`

If validation fails, print the error and stop.

### Step 2 — Discover References

`[SCRIPT]` Run reference discovery:

```bash
node src/design-system/scripts/find-references.mjs --type component --name <ExportName> --scope src/
```

<!-- shared: _shared/script-or-inline.md -->

Parse the output to get:
- `definitions[]` — where the component is defined
- `usages[]` — where it's used in JSX
- `importStatements[]` — all import lines referencing this component

### Step 3 — Generate Migration Plan

`[LLM]` Analyze the component and generate a plan:

<!-- shared: _shared/migration-plan-template.md -->

Populate each section:
- **Summary:** relocate from `<source>` to `<paths.components>/<Name>/`
- **Prop Mapping:** compare source props interface against DS authoring rules
- **Token Candidates:** scan source CSS for hardcoded values matching `design-tokens.css`
- **Breaking Changes:** import path changes (list each consumer file)
- **Ambiguous Cases:** any props or patterns that don't follow DS conventions
- **Files Affected:** source files to copy, consumer files to update, new files to create (story, barrel)

Present the plan to the user.

### Step 4 — Approval Gate

<!-- shared: _shared/approval-gate.md -->

### Step 5 — Copy Component Files

1. Create directory `<paths.components>/<Name>/`
2. Copy the component `.tsx` file to `<paths.components>/<Name>/<Name>.tsx`
3. Copy the CSS file (`.module.css` or `.css`) to `<paths.components>/<Name>/<Name>.module.css` (or `.css` per `styling.approach`)
4. If a barrel export (`index.ts`) exists at source, note it — a new one will be generated

### Step 6 — Adapt to DS Conventions

`[LLM]` Review and adapt the copied component:

<!-- profile: platform+styling -->

Apply these modifications:
1. Ensure `React.forwardRef` wrapping (add if missing)
2. Ensure props interface extends native HTML element type
3. Ensure `...rest` spread on root element
4. Ensure `className` is destructured and appended last
5. Replace hardcoded hex/px values in CSS with `var(--token-name)` references
6. Add `displayName` if missing
7. Do NOT add the auto-generated Figma header — this is a code-sourced component

### Step 7 — Generate Story

`[LLM]` Create `<paths.components>/<Name>/<Name>.stories.tsx`:
- `Default` story only (no Figma parity — this is code-sourced)
- `tags: ['autodocs']` in meta
- Import `ComponentDocs` from `<paths.componentDocsImport>`
- Set `parameters.docs.page: ComponentDocs`
- Include a simple `parityReport` with `source: 'code'`, `score: null`, `skipped: true`, `notes: 'Code-sourced component — no Figma reference'`
- No `decorators` array

### Step 8 — Write Barrel Export + Update Index

1. Write `<paths.components>/<Name>/index.ts`:
   ```ts
   export { <Name> } from './<Name>';
   export type { <Name>Props } from './<Name>';
   ```

2. Update `<paths.components>/index.ts` — add export line:
   ```ts
   export { <Name> } from './<Name>';
   ```

### Step 9 — Rewrite Consumer Imports

`[SCRIPT]` Rewrite imports in all consumer files:

<!-- shared: _shared/codemod-patterns.md -->

For each import statement found in Step 2:
- Replace the old import path with `<project.packageNamespace>/components/<Name>`
- Preserve named vs default import style
- If the export name changed, update JSX references too

Use `apply-rename.mjs` or Edit tool with `replace_all`:

```bash
node src/design-system/scripts/apply-rename.mjs --old "<old-import-path>" --new "<new-import-path>" --files "src/**/*.{ts,tsx}"
```

### Step 10 — Delete Original Files

Remove the source component files:
- The `.tsx` file
- The associated CSS file
- The barrel `index.ts` if it only exported this component

### Step 11 — Update Registry + Migration State

<!-- shared: _shared/registry-update.md -->

Registry entry:
```json
{
  "<Name>": {
    "figmaComponentName": null,
    "codePath": "<paths.components>/<Name>",
    "figmaNodeId": null,
    "lastSyncedAt": "<ISO timestamp>",
    "parityScore": null,
    "syncedBy": "relocate-component",
    "status": "generated",
    "source": "code"
  }
}
```

Update `migration-state.json` — add to `activeMigrations`:
```json
{
  "type": "relocate",
  "component": "<Name>",
  "sourcePath": "<original-path>",
  "completedAt": "<ISO timestamp>",
  "filesModified": <count>
}
```

### Step 12 — Commit Approval Gate

Present the full diff summary:
- Files created in DS
- Files modified (import rewrites)
- Files deleted (original source)

<!-- shared: _shared/approval-gate.md -->

### Step 13 — Commit

Stage specific files and commit:

```
feat: relocate <Name> component to design system

Moved from <source-path> to <paths.components>/<Name>/.
Rewrote <n> import statements across <n> consumer files.
```
