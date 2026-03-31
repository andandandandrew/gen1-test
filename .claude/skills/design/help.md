# Workflow: help

Shows available `/design` commands, optionally filtered by category.

**Direction:** Read-only

## Usage

```
/design help              — show all commands grouped by category
/design help pull         — show only pull commands
/design help push         — show only push commands
/design help diff         — show only diff commands
/design help audit        — show only audit commands
/design help status       — show only status commands
/design help mutation     — show only mutation commands (rename, remove, deprecate, detach)
/design help generation   — show only generation commands
/design help bootstrap    — show only bootstrap commands
/design help migration    — show only migration commands
/design help utility      — show only utility commands
/design help intent       — show natural language routing examples
```

## Steps

### Step 1 — Parse Category Filter

If a category argument is provided, filter the command list to that category only. Valid categories: `pull`, `push`, `diff`, `audit`, `status`, `mutation`, `generation`, `migration`, `bootstrap`, `utility`, `intent`.

If an invalid category is given, print: `Unknown category "<arg>". Valid categories: pull, push, diff, audit, status, mutation, generation, bootstrap, utility, intent`

### Step 2 — Print Command List

Print the formatted command list below. For the full list:

```
/design — Design System Commands
═══════════════════════════════════════

Pull (Figma → Code)
  pull-variables              Sync Figma variables into design-tokens.css
  pull-styles                 Sync Figma styles (text, effects) into CSS
  pull-components <Name>      Re-sync component(s) with Figma source
  add-component <Name>        Import a new Figma component
  add-variables               Add variables that exist on one side only

Push (Code → Figma)
  push-variables              Sync CSS tokens → Figma variables
  push-styles                 Sync CSS classes → Figma styles
  push-components <Name>      Sync component props + visual → Figma

Comparison (Read-Only)
  diff-variables              Variable token differences
  diff-styles                 Style differences
  diff-components             Component differences
  audit-variables             Scored variable parity report
  audit-styles                Scored style parity report
  audit-component <Name>      Re-run parity check
  status-variables            Variable inventory
  status-styles               Style inventory
  status-components           Component inventory
  audit-tools                 MCP tool schema drift report

Mutation (Code-Only)
  rename-component <Old> <New>    Rename everywhere
  rename-variables <Old> <New>    Rename CSS properties
  rename-styles <Old> <New>       Rename style classes
  remove-component <Name>         Delete from code
  remove-variables <Name>         Remove token variables
  remove-styles <Name>            Remove style classes
  deprecate-component <Name>      Mark deprecated
  detach-component <Name>         Duplicate as editable copy

Generation
  generate-figma <prompt>     Create Figma component from text
  generate-code <prompt>      Create code component from text
  generate-docs <Name>        Generate stories file
  update-docs <Name>          Refresh parity report in stories

Migration
  scan-components             Discover extraction candidates
  extract-component           Scaffold inline JSX into DS component
  relocate-component          Move existing component into DS
  upgrade-component <Name>    Version upgrade + consumer migration
  swap-instances <Old> <New>  Replace component usages
  audit-conformance <target>  DS conformance scoring
  migrate-component <sub>     Single-component router
  migrate-to-design-system    Codebase-wide orchestrator

Utility
  validate                    Check config/registry health
  help [category]             This help
  sync-fonts                  Sync font declarations
  code-connect <Name>         Manage Code Connect mappings
  sync-status                 System-wide sync report

Bootstrap
  init --from figma           Bootstrap from Figma file
  init --from code            Bootstrap from existing code

ℹ All commands are platform-aware. When platform.targets includes "native",
  components generate native variants (.native.tsx for dual-platform, .tsx for
  native-only), tokens emit native JS/TS exports, and mutation/audit skills
  handle both web and native files automatically.

  Native styling: When platform.targets includes "native", the
  styling.nativeApproach config key determines component output format.
  "stylesheet" (default) uses StyleSheet.create() + useTheme(). "uniwind"
  uses Tailwind CSS v4 utility classes via UniWind with className props.
```

For the `intent` category, show this instead:

```
/design — Intent Routing
═══════════════════════════════════════

You can use natural language after /design instead of exact command names.
Explicit commands always take priority — intent routing is a fallback.

Examples:
  "what changed in the tokens"         → diff-variables
  "show component inventory"           → status-components
  "delete Badge"                       → remove-component Badge
  "sync tokens from figma"             → pull-variables
  "send Button to figma"               → push-components Button
  "score the Button"                   → audit-component Button
  "create a toggle in figma"           → generate-figma <prompt>
  "build me a sidebar"                 → generate-code <prompt>
  "is everything configured right"     → validate

When intent is ambiguous (e.g., "check the tokens"), you'll be asked
to pick from 2-3 candidate commands.

Tip: explicit commands are faster — use /design help to see them all.
```

For all other filtered output, show only the matching category section.
