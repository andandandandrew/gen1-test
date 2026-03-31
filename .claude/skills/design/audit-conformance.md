# Workflow: audit-conformance

Scores a component or codebase area against design system conformance dimensions.

**Direction:** Read-only (generates report, no files modified)

## Input

- `<target>` — component name, file path, or directory to audit
- Dimension flags (at least one required, or `--all`):
  - `--tokens` — hardcoded values vs token usage
  - `--styles` — styling methodology consistency
  - `--components` — inline JSX vs DS component usage
  - `--types` — parallel type definitions
  - `--themes` — semantic token usage and theme responsiveness
  - `--variables` — CSS variable reference validity
  - `--all` — run all dimensions

If no flags are provided, prompt the user to select dimensions.

## Steps

### Step 1 — Resolve Target + Parse Flags

1. If `<target>` is a component name: check registry, resolve to `codePath`
2. If `<target>` is a file path: use directly
3. If `<target>` is a directory: audit all `.tsx` and `.css` files within
4. Parse dimension flags
5. Read config: `paths.tokensCSS`, `paths.components`, `paths.migrations`, `styling.approach`

### Step 2 — Run Dimension Checks

For each selected dimension:

#### Tokens `[SCRIPT]`
Scan the target's CSS files for hardcoded hex/px/rem values. Cross-reference against values in `<paths.tokensCSS>`:

```bash
node src/design-system/scripts/find-references.mjs --type token --name <token-name> --scope <target-dir>
```

For each hardcoded value found:
- Check if an equivalent token exists in `design-tokens.css`
- Record: file, line, hardcoded value, suggested token (if match found)
- Severity: `error` if exact token match exists, `warning` if approximate, `info` if no match

#### Styles `[SCRIPT]`
Check styling methodology consistency against `config.styling.approach`:

- If `css-modules`: flag any `style={{}}` inline styles, any `.css` files that aren't `.module.css`, any missing CSS module imports
- If `vanilla-css`: flag mixed approaches, missing component-name prefixes on classes
- Flag any `!important` usage
- Check that CSS files use `var(--token)` references, not hardcoded values

#### Components `[LLM]`
Compare inline JSX against the DS component inventory from registry:

- Read the target's JSX
- For each inline element (button, input, select, div with interactive behavior):
  - Check if a DS component exists that could replace it
  - Assess similarity (props, structure, behavior)
  - Flag as: `replaceable` (high match), `adaptable` (partial match), `unique` (no match)

#### Types `[SCRIPT]`
Scan for type/interface definitions that overlap with `src/design-system/types/`:

- Grep for `interface.*Props`, `type.*Props` in target files
- Compare against exported types from DS components
- Flag duplicates or near-duplicates

#### Themes `[LLM]`
Check theme responsiveness:

- Are semantic tokens used (vs raw primitives like `--root-gray-100`)?
- Does the component respond to `[data-theme="dark"]`?
- Any hardcoded colors that should switch with theme?
- Check for `prefers-color-scheme` media queries when `data-theme` is the strategy

#### Variables `[SCRIPT]`
Verify all `var(--*)` references resolve to actual tokens:

- Grep for `var(--` in target CSS files
- For each reference, check if the variable name exists in `design-tokens.css`
- Flag unresolved references (typos, deleted tokens, custom vars)

### Step 3 — Score + Generate Report

`[LLM]` For each dimension:

1. Calculate score 0-100:
   - 100 = fully conformant
   - 0 = no conformance
   - Formula: `(conformant_items / total_items) * 100`

2. Generate per-finding entries:
   ```
   | Severity | File:Line | Finding | Suggestion |
   |----------|-----------|---------|------------|
   ```

3. Calculate overall score: weighted average of dimension scores

Write report to `<paths.migrations>/audit-<target>-<YYYY-MM-DD>.md`:

```markdown
# Conformance Audit: <target>

**Date:** <date>
**Overall Score:** <n>/100

## Summary

| Dimension | Score | Findings |
|-----------|-------|----------|
| Tokens | <n> | <n> issues |
| Styles | <n> | <n> issues |
| ... | ... | ... |

## Tokens (<score>/100)

| Severity | File:Line | Hardcoded Value | Suggested Token |
|----------|-----------|----------------|----------------|
| error | ... | #09090B | --color-base-content-default |

## Styles (<score>/100)
...

## Components (<score>/100)
...

## Recommendations

1. <highest-impact recommendation>
2. ...
```

### Step 4 — Print Summary

```
Audit complete: <target>
Report: <path>

Overall: <score>/100

  Tokens:     <score>/100 (<n> issues)
  Styles:     <score>/100 (<n> issues)
  Components: <score>/100 (<n> issues)
  Types:      <score>/100 (<n> issues)
  Themes:     <score>/100 (<n> issues)
  Variables:  <score>/100 (<n> issues)
```

No approval gate — this is a read-only operation.
