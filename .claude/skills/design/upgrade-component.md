# Workflow: upgrade-component

Archives a component's current state, applies a new version, and migrates all consumers.

**Direction:** Code mutation (modifies DS component + consumers)

## Input

- `<Name>` — name of the DS component to upgrade (must exist in registry)
- `[--reason <text>]` — optional description of why the upgrade is happening

## Steps

### Step 1 — Validate

1. Read `<registry.path>` — component must exist in `components`
2. Read config: `paths.components`, `migration.historyDir`, `migration.todoPrefix`
3. Resolve component directory: `<paths.components>/<Name>/`
4. Read all component files (TSX, CSS, stories, barrel)

If the component is not found, print error and stop.

### Step 2 — Generate History Artifact

`[LLM]` Archive the component's current state before making changes:

<!-- shared: _shared/history-artifact.md -->

Read the component's current:
- TSX source (full file)
- CSS source (full file)
- Props interface
- Token usage (grep for `var(--` in CSS)
- Current `parityScore` from registry

Apply the heuristic:
- 3 or fewer source files → single markdown archive
- More than 3 → directory archive

### Step 3 — Write History Artifact

Write the archive to `<migration.historyDir>/<Name>-<YYYY-MM-DD>.md` (or directory).

Create the `<migration.historyDir>/` directory if it doesn't exist.

### Step 4 — Gate 1 (Designer Review)

Present the delta summary to the user:

```
Component: <Name>
Archived to: <path>
Current parity score: <score>

The following changes are pending for this component:
<describe what will change — new props, removed props, visual changes, etc.>

Proceed with upgrade?
```

<!-- shared: _shared/approval-gate.md -->

### Step 5 — Generate Migration Plan

`[LLM]` Analyze the upgrade and generate a migration plan:

<!-- shared: _shared/migration-plan-template.md -->

For each prop in the current interface:
- `identical` — no change
- `renamed` — name changed (e.g. `items` → `options`)
- `type-changed` — type signature changed
- `removed` — prop no longer exists
- `added` — new required prop

`[SCRIPT]` Run `find-references.mjs` to discover all consumer usages:

```bash
node src/design-system/scripts/find-references.mjs --type component --name <Name> --scope src/
```

Classify each consumer usage:
- **Clean:** all props have 1:1 mapping → can be auto-migrated
- **Ambiguous:** some props need judgment → will get TODO comments
- **Breaking:** incompatible usage → requires manual intervention

### Step 6 — Gate 2 (Engineer Review)

Present the migration plan with classified usages:

```
Migration Plan for <Name> Upgrade
==================================

Prop Changes:
  items → options (renamed)
  selected → value (renamed)
  onSelect → onChange (renamed)

Consumer Classification:
  Clean (auto-migrate): <n> usages in <n> files
  Ambiguous (TODO): <n> usages in <n> files
  Breaking (manual): <n> usages in <n> files

Proceed with migration?
```

<!-- shared: _shared/approval-gate.md -->

### Step 7 — Execute Codemod on Clean Usages

`[SCRIPT]` Apply automated transforms:

<!-- shared: _shared/codemod-patterns.md -->

For each clean usage:
1. Rename props in JSX
2. Update prop values if needed
3. Adjust import paths if changed

### Step 8 — Insert TODO Comments

`[LLM]` For ambiguous and breaking usages, insert TODO comments:

```tsx
// [DS-MIGRATE]: <Name> upgrade — `<prop>` needs manual review.
// Old: <old usage>
// Options: (1) <option>, (2) <option>
```

Use `config.migration.todoPrefix`.

### Step 9 — Handle Breaking API Changes

If there are breaking API changes (prop removals, type incompatibilities):

`[DELEGATE]` Check if `deprecate-component` should be invoked:
- If the old API needs to coexist temporarily → delegate to `deprecate-component`
- If it's a clean break → document in the migration plan only

### Step 10 — Update Registry + Migration State

<!-- shared: _shared/registry-update.md -->

Update the component's registry entry:
- `lastSyncedAt` → current timestamp
- `syncedBy` → `"upgrade-component"`
- `parityScore` → preserve existing (upgrade doesn't re-run parity)

Update `migration-state.json` — add to `activeMigrations`:
```json
{
  "type": "upgrade",
  "component": "<Name>",
  "historyArtifact": "<path>",
  "completedAt": "<ISO timestamp>",
  "cleanMigrations": <n>,
  "todoInsertions": <n>,
  "manualRequired": <n>
}
```

### Step 11 — Commit Approval Gate

Present reconciliation report:

```
Upgrade Complete: <Name>
========================
History archived: <path>
Consumers auto-migrated: <n>
TODO comments inserted: <n>
Manual review needed: <n>
```

<!-- shared: _shared/approval-gate.md -->

### Step 12 — Commit

```
feat: upgrade <Name> component

Archived pre-upgrade state to <history-path>.
Auto-migrated <n> consumer usages, inserted <n> TODOs.
```
