# Workflow: validate

Checks design system health: config schema, path existence, and registry consistency.

**Direction:** Read-only (no files modified)

## Steps

### Step 1 — Run validation script

<!-- shared: _shared/script-or-inline.md -->

```bash
node src/design-system/scripts/validate.mjs
```

Parse the JSON output.

**Fallback (if script does not exist):** Perform validation inline:
1. Read `src/design-system/design-gen.config.json` — verify it parses as valid JSON
2. Check each `paths.*` value exists using Glob
3. Read `<registry.path>` — verify JSON structure has `components`, `tokens`, `styles` keys
4. Read `<paths.tokensCSS>` — verify it contains a `:root` block with `--` custom properties
5. Check `<paths.tokensBuildScript>` exists
<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
6. Verify `paths.tokensNative` is set in config and the directory/file exists
7. Read the native token output and verify it exports a token object (e.g. `export const tokens` or `export default`)
8. If `platform.targets` includes `"native"` but `paths.tokensNative` is not set, report as error: "platform.targets includes 'native' but paths.tokensNative is not configured"
<!-- /shared-if -->
9. Report results in the same format as Step 2

### Step 2 — Format and print results

```
Design System Validation
═══════════════════════════════════════

Config:       ✓ Valid (0 errors)
Paths:        ~ 2 of 12 missing
Registry:     ✓ Healthy (0 stale entries)
Tokens CSS:   ✓ 4 root vars, 3 dark overrides
Tokens Native: ✓ exports found              ← only shown when PLATFORM_INCLUDES_NATIVE
Platform:     web, native                    ← only shown when platform.targets has >1 entry

Warnings:
  paths.effectsTokensCSS: file not found
  paths.migrations: directory not found

Quick actions:
  /design status-variables    — token inventory
  /design status-components   — component inventory
```

If all checks pass:
```
Design System Validation — All checks passed. ✓
```

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Config not found | Stop: "No config found. Run /design init first." |
| Script exits non-zero | Print errors from JSON output |
