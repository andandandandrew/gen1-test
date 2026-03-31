# Workflow: extract-component

Extracts an inline implementation (raw JSX/CSS inside a feature file) and scaffolds it into a full design system component.

**Direction:** Code mutation (creates DS component, rewrites source)

## Input

- `<source-file>` — path to the file containing the inline implementation
- `<selector>` — identifies what to extract: a function name, element selector (e.g. `.submitButton`), or line range
- `[component-name]` — optional name for the new DS component (will be proposed if not given)

## Steps

### Step 1 — Validate + Propose Name

1. Confirm source file exists
2. Read the source file
3. Locate the inline implementation using the selector:
   - Function name → find the function and its JSX return
   - CSS class → find JSX using that class + the CSS rules
   - Line range → extract that range
4. Propose a component name (PascalCase, descriptive) if not provided
5. Check `<registry.path>` — proposed name must not already exist

### Step 2 — Analyze Inline Implementation

`[LLM]` Read the inline JSX and associated styles. Analyze:

1. **DOM structure:** What elements are used? What's the root? What's nested?
2. **Inline styles:** Any `style={{}}` attributes? Map values to tokens.
3. **Event handlers:** What events are handled? Are they component-internal or passed in?
4. **Hardcoded values:** Colors, spacing, font sizes — cross-reference with `design-tokens.css`
5. **Props candidates:** What parts vary or should vary? What would the props interface look like?
6. **State:** Any `useState` / `useRef` that's specific to this inline implementation?

### Step 3 — Infer Props API + Token Candidates

`[LLM]` Design the props interface:

1. Identify which parts of the inline code should become props (varying content, configurable behavior)
2. Determine the root HTML element → pick the right `React.XHTMLAttributes<HTMLXElement>` to extend
3. List custom props with types, defaults, and JSDoc descriptions
4. Map hardcoded CSS values to design token references:

| Hardcoded Value | Token | CSS Property |
|----------------|-------|-------------|

### Step 4 — Generate Extraction Plan

`[LLM]` Generate the migration plan:

<!-- shared: _shared/migration-plan-template.md -->

Include:
- **Summary:** extract from `<source>` as `<Name>`
- **Prop Mapping:** inline values → props
- **Token Candidates:** hardcoded → token map
- **Breaking Changes:** none (new component, source is being refactored)
- **Ambiguous Cases:** complex state logic, tightly-coupled event handlers
- **Files Affected:** source file (will be modified), new DS files

### Step 5 — Approval Gate

<!-- shared: _shared/approval-gate.md -->

Present the extraction plan with:
- Proposed component name and props interface
- Token mapping
- How the source file will change (inline JSX → imported component usage)

### Step 6 — Generate Structured Prompt

`[LLM]` From the analysis in Steps 2-3, generate a detailed prompt for `generate-code`:

```
Component: <Name>
Purpose: <1-2 sentence description>
Root element: <element tag>
Props:
  - <propName>: <type> (default: <value>) — <description>
  - ...
Structure: <describe the DOM structure>
Styling:
  - <CSS property>: var(--<token-name>) — <description>
  - ...
Behavior:
  - <describe any interactive behavior>
Notes:
  - <any special considerations>
```

### Step 7 — Delegate to generate-code

`[DELEGATE]` Invoke `generate-code` in subagent mode:

```
/design generate-code <Name>: <structured prompt from Step 6>
```

Pass `{ componentName: "<Name>", prompt: "<structured prompt>", configPath: "src/design-system/design-gen.config.json", autoAccept: true }`.

`generate-code` handles:
- TSX component file
- CSS Module (or vanilla CSS per config)
- Story file with `source: "code"` parity report
- Barrel export
- Registry entry with `status: "generated"`, `source: "code"`

Wait for the subagent to complete. Verify the component was created at `<paths.components>/<Name>/`.

### Step 8 — Replace Inline JSX in Source

`[LLM]` Modify the source file:

1. Add import statement at the top:
   ```tsx
   import { <Name> } from '<project.packageNamespace>/components/<Name>';
   ```

2. Replace the inline JSX with the new component:
   ```tsx
   // Before: <button type="submit" className={styles.submitButton}>Sign In</button>
   // After:  <Name>Sign In</Name>
   ```

3. Map inline props/attributes to component props
4. Remove CSS classes from the source CSS file that were extracted (if they're now unused)
5. Remove state/handlers that moved into the component (if fully extracted)

### Step 9 — Find Other Occurrences

`[SCRIPT]` Run reference discovery to find other files with the same pattern:

```bash
node src/design-system/scripts/find-references.mjs --type component --name <selector-or-class> --scope src/
```

For each match that looks like the same inline pattern:
- If confident it's the same: apply the same replacement
- If ambiguous: insert a TODO comment:
  ```tsx
  // [DS-MIGRATE]: This inline implementation may be replaceable with <Name>. Review and update.
  ```

Use the `todoPrefix` from `config.migration.todoPrefix`.

### Step 10 — Update Migration State

Read `<migration.statePath>`. Add to `activeMigrations`:

```json
{
  "type": "extract",
  "component": "<Name>",
  "sourcePath": "<original-file>",
  "selector": "<selector>",
  "completedAt": "<ISO timestamp>",
  "filesModified": <count>,
  "todosInserted": <count>
}
```

### Step 11 — Commit Approval Gate

Present the full diff summary:
- New DS component files
- Source file changes
- Other files modified or TODO'd

<!-- shared: _shared/approval-gate.md -->

### Step 12 — Commit

Stage specific files and commit:

```
feat: extract <Name> component from <source-file>

Scaffolded new DS component from inline implementation.
Replaced inline JSX in <source> with <Name> import.
<n> TODO comments inserted for similar patterns.
```
