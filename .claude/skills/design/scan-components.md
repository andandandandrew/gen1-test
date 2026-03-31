# Workflow: scan-components

Read-only codebase scan. Identifies React components and bifurcates them into replacement candidates (DS equivalent exists) and intake candidates (no DS equivalent).

**Direction:** Read-only (no files modified, no approval gate)

## Input

- `[directory]` — optional target directory (default: `src/`, excluding DS directory)
- `--min-usages <n>` — optional filter: only surface components used in n+ files

## Steps

### Step 1 — Read Config

Read `src/design-system/design-gen.config.json`. Resolve:
- `paths.components` — DS components directory (exclude from scan)
- `paths.tokensCSS` — token file for hardcoded value detection
- `paths.migrations` — output directory for scan report
- `migration.statePath` — migration state file
- `migration.scanExclude` — directories to skip

### Step 2 — Run Scan Script

`[SCRIPT]` Run the codebase scanner:

```bash
node src/design-system/scripts/scan-codebase.mjs --dir <target> [--exclude <migration.scanExclude joined by comma>]
```

<!-- shared: _shared/script-or-inline.md -->

Parse the JSON output. The script returns:
- `components[]` — each with `file`, `exportName`, `type`, `usageCount`, `classification`, `hardcodedTokenCandidates`, `consumers[]`
- `inlineElements[]` — each with `file`, `elementTag`, `dsEquivalent`, `count`, `parentComponent`, `parentClassification`, `attributes`, `hasLocalCSS`, `confidence`
- `summary` — aggregate counts by classification, plus `inlineElementCandidates`

### Step 3 — Route and Enrich

Split scan results into two groups using the routing rule:

<!-- shared: _shared/scan-heuristics.md -->

**Step 3.0 — Route by classification:**
- **Replacement candidates:** `classification === "partial-match"` (has `partialMatchTarget`)
- **Intake candidates:** all other components (`local-component`, `inline-pattern`)

**Step 3a — Replacement candidate enrichment:**

For each replacement candidate, perform prop compatibility analysis:

<!-- shared: _shared/replacement-analysis.md -->

Read the source component and the DS target component (resolve path from registry via `partialMatchTarget`). Produce the compatibility table and risk level.

**Step 3c — Inline element enrichment:**

For each entry in `inlineElements[]`:
1. Note the `dsEquivalent` — the DS component that replaces this element
2. If `hasLocalCSS` is true, read the component's CSS file and check whether the element's styles overlap with DS component defaults (colors, spacing, typography that match token values)
3. Record the enrichment in the inline element entry for the report

**Step 3b — Intake candidate enrichment:**

Apply existing tier rules (from scan-heuristics) to intake candidates only:

1. **Tier assignment:**
   - Tier 1 (High confidence): 3+ consumer files, clear purpose, uses/could use tokens
   - Tier 2 (Likely relocate): 2+ consumers, well-structured, in feature directory
   - Tier 3 (Needs review): 1-2 consumers, ambiguous, may be tightly coupled
   - Excluded: one-off, heavy business logic, already in DS

2. **Recommended action** per intake candidate:
   - `extract` — inline pattern, needs full scaffolding
   - `relocate` — already well-structured, move as-is
   - `skip` — not a DS candidate

3. **Token adoption assessment** — Use `hardcodedTokenCandidates` count + read the component's CSS file to identify specific hardcoded values that map to tokens in `design-tokens.css`.

4. **Dependency order** — Note if any candidate imports another candidate (migrate the dependency first).

### Step 4 — Generate Report

Write the scan report to `<paths.migrations>/scan-report-<YYYY-MM-DD>.md`:

```markdown
# Codebase Scan Report — <date>

**Scanned:** <directory>
**Replacement candidates:** <n> (DS equivalent exists)
**Intake candidates:** <n> (no DS equivalent)

## Section 1: Replacement Candidates

Components that match an existing DS component.

### <SourceName> → DS <TargetName>

**Source:** `<file path>` | **Consumers:** <n> files

#### Prop Compatibility

| Source Prop | Target Prop | Status | Notes |
|-------------|------------|--------|-------|

**Risk:** LOW / MEDIUM / HIGH (<summary>)

**Options:**
- (a) Swap all instances → DS component, then remove source
- (b) Keep both — bring local version into DS as a separate component
- (c) Skip

(repeat per replacement candidate)

## Section 2: Intake Candidates

### Tier 1 — High Confidence

| Component | File | Consumers | Tokens Needed | Action |
|-----------|------|-----------|---------------|--------|

### Tier 2 — Likely Relocate

| Component | File | Consumers | Tokens Needed | Action |
|-----------|------|-----------|---------------|--------|

### Tier 3 — Needs Review

| Component | File | Consumers | Notes | Action |
|-----------|------|-----------|-------|--------|

## Excluded

| Component | File | Reason |
|-----------|------|--------|

## Section 3: Inline Element Candidates

Native HTML elements inside components that have a DS equivalent. These appear even in excluded components.

| File | Parent | Element | DS Equiv | Count | Confidence | Notes |
|------|--------|---------|----------|-------|------------|-------|

(one row per element-type-per-file; confidence: high/medium/low per scan-heuristics rules)

## Recommended Processing Order

(replacement candidates first, then inline element swaps, then intake by tier)

1. <Name> → swap with DS <Target> (replacement, LOW risk)
2. <Name> → swap with DS <Target> (replacement, MEDIUM risk)
3. <File>:<element> → DS <Equiv> (inline element, high confidence)
4. <Name> — extract/relocate (intake, Tier 1)
...

## Token Adoption Opportunities

Hardcoded values found in candidate components that match existing design tokens:

| Component | Hardcoded Value | Suggested Token | File:Line |
|-----------|----------------|----------------|-----------|
```

### Step 5 — Update Migration State

Read `<migration.statePath>`. Update the `codebaseMigration` section:

```json
{
  "codebaseMigration": {
    "lastScanAt": "<ISO timestamp>",
    "scanReportPath": "<path to report>",
    "scannedDir": "<directory>",
    "candidateCount": <n>,
    "tierBreakdown": { "replacement": <n>, "tier1": <n>, "tier2": <n>, "tier3": <n> }
  }
}
```

Write the file back.

### Step 6 — Print Summary

Print a concise summary to the user:

```
Scan complete. Report: <path>

Found <n> components in <dir>:
  Replacement (DS exists): <n>  ← swap + remove
  Tier 1 (ready):          <n>
  Tier 2 (relocate):       <n>
  Tier 3 (review):         <n>
  Excluded:                <n>

Next steps:
  /design swap-instances <Old> <New>   — replace with DS equivalent + remove source
  /design extract-component <Name>     — scaffold inline component into DS
  /design relocate-component <path>    — move existing component into DS
  /design migrate-to-design-system     — orchestrate full migration
```

No approval gate — this is a read-only operation.
