# Design System Skills — Changelog

## [2026-03-19] POC11b: Replacement vs. Intake Bifurcation

### New Script
- **`compare-props.mjs`** (`ds:compare-props`) — deterministic prop extraction + comparison between source and DS target components

### New Shared Fragment
- `_shared/replacement-analysis.md` — two-phase prop compatibility analysis (script for raw data, LLM for semantic enrichment)

### Modified Skills
- **`scan-components`** — bifurcated Steps 3-6 into replacement path (DS equivalent exists → prop compatibility analysis) and intake path (no DS equivalent → tier assignment). Report now has Section 1 (Replacement Candidates) and Section 2 (Intake Candidates). Migration state includes `replacement` count in `tierBreakdown`.
- **`swap-instances`** — Step 2 now uses `_shared/replacement-analysis.md` for prop comparison. Added Steps 10 (verify zero remaining usages) and 11 (remove source component files). Commit step renumbered to 12. Migration state includes `sourceRemoved` flag.
- **`migrate-to-design-system`** — Phase 1 curation bifurcated: replacement candidates shown first with (a) swap+remove / (b) keep both / (c) skip choices. Phase 2 ordering: replacements execute first (LOW risk → HIGH risk), then intake by tier.

### Modified Shared Fragments
- `_shared/scan-heuristics.md` — added "Routing: Replacement vs. Intake" section before tier assignment. Removed partial-match mention from Tier 3.
- `_shared/script-or-inline.md` — added `compare-props.mjs` inline fallback

### Infrastructure
- Added `ds:compare-props` npm script to `package.json`

## [2026-03-19] POC11: Migration Tooling

### New Skills (8)
- **`scan-components`** — read-only codebase scan, identifies extraction candidates with tier classification
- **`relocate-component`** — moves a well-structured component from feature dir into DS, rewrites imports
- **`extract-component`** — scaffolds an inline JSX pattern into a full DS component, delegates to `generate-code`
- **`upgrade-component`** — archives pre-upgrade state, generates migration plan, applies codemod transforms
- **`swap-instances`** — replaces all usages of one component with another, applying prop transforms
- **`audit-conformance`** — scores components against DS conformance dimensions (tokens, styles, types, themes)
- **`migrate-component`** — thin router for single-component migration operations
- **`migrate-to-design-system`** — codebase-wide orchestrator with phased execution and resume support

### New Shared Fragments (4)
- `_shared/migration-plan-template.md` — standard sections for migration plan documents
- `_shared/codemod-patterns.md` — import rewriting + JSX prop transform patterns
- `_shared/history-artifact.md` — format for archiving pre-upgrade component state
- `_shared/scan-heuristics.md` — component vs non-component classification rules

### New Scripts (3)
- `find-references.mjs` (`ds:find-refs`) — cross-file reference discovery
- `scan-codebase.mjs` (`ds:scan-codebase`) — React component discovery engine
- `apply-rename.mjs` (`ds:rename`) — search-and-replace across files
- `verify-migration.mjs` (`ds:verify-migration`) — structural assertions for skill outputs

### Infrastructure
- **Config:** Added `migration` section to `design-gen.config.json` (statePath, historyDir, todoPrefix, scanExclude)
- **Schema:** Added `migration` schema to `design-gen.config.schema.json`
- **State:** Created `migration-state.json` for tracking active migrations and codebase migration progress
- **Router:** Added Migration section to `SKILL.md` with routes for all 8 new skills
- **Updated:** `_shared/script-or-inline.md` with `scan-codebase.mjs` fallback

### Test Environment
- Created `src/test-app/` with fixture components across 4 feature areas:
  - `dashboard/` — StatsCard (extract candidate), ChartContainer (excluded), MetricBadge (audit target)
  - `auth/` — LoginForm (inline extraction target)
  - `shared/` — CustomButton (relocate target)
  - `settings/` — SettingsInput (swap target), SettingsSelect (upgrade target)
  - `utils/formatters.ts` — non-component (scan skip verification)

- Files: 8 skill files, 4 shared fragments, 4 scripts, ~15 test fixtures, config updates, SKILL.md, CONTEXT.md, help.md, CHANGELOG.md

## [2026-03-18] Update README documentation
- **Rewritten:** Intro section — stronger pitch with 6 use-case bullets replacing the generic 3-bullet overview
- **Added:** Styling × Component Library compatibility matrix (Tailwind/CSS Modules/vanilla × scratch/Base UI/shadcn/Radix)
- **Added:** Best Practices section with 8 practical tips (validate-first, diff-before-pull, parity score guidance, etc.)
- **Changed:** Commands Reference — converted 7 grouped tables to category headers + bullet lists (~50% shorter, more scannable)
- **Fixed:** Missing `base-ui` option in Supported Stack table and Config Reference `componentLibrary.base`
- Files: `README.md`

## [2026-03-16] Phase 2: Further optimize /design skill load time
- **Removed:** Commands tables from SKILL.md (~500 words) — dispatch table is sufficient for routing; help.md has the formatted table
- **Deferred:** Intent Routing section → `_shared/intent-routing.md` (~530 words) — only loaded when NL fallback is needed
- **Condensed:** Shared Fragments section to a one-liner (~110 words) — convention is self-documenting in workflow files
- **Shortened:** Frontmatter description (~50 words) — `/design` is explicitly invoked, minimal keywords needed
- **Updated:** help.md to use its own inline table instead of reading from SKILL.md
- **Net savings:** ~1,190 words (70% of Phase 1 result); cumulative ~2,285 words (82% from original)
- Files: `SKILL.md`, `_shared/intent-routing.md` (new), `help.md`, `CHANGELOG.md`

## [2026-03-16] Phase 1: Optimize /design skill load time
- **Removed:** Inline config JSON from SKILL.md frontmatter (~600 words); config is now read on-demand after routing
- **Moved:** Requirements table → `_shared/requirements.md` (~500 words)
- **Condensed:** Intent Signals table from 28 rows to 15 pattern-grouped rows (~340 words saved)
- **Added:** Config-read instruction in dispatch preamble so workflow files still resolve config values
- **Net savings:** ~1,540 words (55%) reduction in router prompt size
- Files: `SKILL.md`, `_shared/requirements.md`, `CHANGELOG.md`

## [2026-03-16] Intent-based skill invocation
- **Added:** Intent Routing section in SKILL.md — natural language phrases route to the correct command when explicit command names aren't used
- **Changed:** SKILL.md fallback behavior — unrecognized subcommands now attempt intent routing before showing usage table
- **Added:** `intent` category in help.md — `/design help intent` shows example phrases and their resolved commands
- **Added:** Intent Routing note in CONTEXT.md
- Files: `SKILL.md`, `help.md`, `CONTEXT.md`, `CHANGELOG.md`
