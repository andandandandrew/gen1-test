# Workflow: migrate-component

Thin router for single-component migration operations. Parses the subcommand and delegates to the appropriate skill.

**Direction:** Depends on subcommand

## Usage

```
/design migrate-component extract <selector> from <path>
/design migrate-component relocate <path>
/design migrate-component upgrade <Name>
/design migrate-component swap <Old> with <New>
/design migrate-component audit <Name> [--flags]
/design migrate-component status [<Name>]
/design migrate-component reconcile
```

## Steps

### Step 1 — Parse Subcommand

Parse the arguments after `migrate-component`:

| Pattern | Route To |
|---------|----------|
| `extract <selector> from <path>` | `extract-component.md` with source=`<path>`, selector=`<selector>` |
| `relocate <path>` | `relocate-component.md` with source=`<path>` |
| `upgrade <Name>` | `upgrade-component.md` with Name=`<Name>` |
| `swap <Old> with <New>` | `swap-instances.md` with source=`<Old>`, target=`<New>` |
| `audit <Name> [--flags]` | `audit-conformance.md` with target=`<Name>` and flags |
| `status [<Name>]` | Step 2 below |
| `reconcile` | Step 3 below |

If no subcommand matches, print usage and stop.

### Step 2 — Status (inline)

Read `<migration.statePath>` (`migration-state.json`).

If `<Name>` is provided:
- Filter `activeMigrations` for entries matching that component
- Print migration history for that component

If no name:
- Print all active migrations
- Print `codebaseMigration` summary (last scan, phase, progress)
- Print deprecated components list

Format:

```
Migration Status
================

Active Migrations: <n>
  <type> <Name> — completed <date>
  ...

Codebase Migration:
  Last scan: <date> (<n> candidates)
  Phase: <phase> (<n>/<total> components)

Deprecated Components: <n>
  <Name> — deprecated <date>
```

### Step 3 — Reconcile (inline)

Verify all TODOs from previous migration steps have been resolved:

1. Grep for `config.migration.todoPrefix` across `src/`:
   ```bash
   node src/design-system/scripts/find-references.mjs --type style --name "DS-MIGRATE" --scope src/
   ```
   (Use Grep tool if script doesn't support this pattern)

2. For each TODO found, report: file, line, content

3. Summary:
   ```
   Reconciliation Report
   =====================
   Outstanding TODOs: <n>
     <file>:<line> — <description>
     ...

   All resolved? <yes/no>
   ```

4. If all resolved: update `migration-state.json` to mark migrations as `reconciled`
