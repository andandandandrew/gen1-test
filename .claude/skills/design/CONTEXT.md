# Design System Skills — LLM Reference

Claude Code skills for two workflows: (1) bootstrapping and maintaining a token-backed React component library synced to Figma, and (2) implementing Figma designs into React with verified parity. Both use the same token layer, authoring rules, and parity standard. All commands: `/design <command>`. Config: `src/design-system/design-gen.config.json`.

---

## Key Constraints (read first)

- **nodeIds are session-specific.** Always call `figma_search_components` fresh each session. Never reuse IDs from a previous conversation.
- **Parallel Step 2.** Before writing component code, run `figma_get_component_for_development` + `figma_get_component_details` + `figma_get_token_values` + `figma_take_screenshot` in parallel.
- **`parityReport` is never exported.** `const parityReport = {...}` — plain const. Exporting it creates ghost stories in Storybook.
- **No duplicate native attrs in props.** Never redeclare `disabled`, `onClick`, `className`, `onChange`, `aria-*`, `data-*` — they come from the extended HTML element interface.
- **Always spread `...rest`.** Spread onto the root element. Destructure `className` explicitly; append it last in the computed class array. Place DS defaults before `{...rest}` so callers can override.
- **Approval gate before commit.** Stop at Step 9/11 and wait for user approval before committing any component. Exception: `autoAccept: true` in subagent mode skips the gate.
- **CSS var limitation deflates parity scores.** The parity tool cannot resolve `var(--token)` to hex. Scores 70–85 with correct token usage are normal. Document the adjusted estimate in `parityReport.notes`; do not iterate to "fix" it.
- **`tags: ['autodocs']` is required** in every story meta. Without it the Docs tab does not appear in the Storybook sidebar.
- **No `decorators` array in meta.** Removed from pattern — do not add it.
- **Config file is the only place to change behavior.** Edit `design-gen.config.json` — never edit skill files to change thresholds or paths.
- **`design-gen.registry.json` is read at start, written at final commit.** Read it first to get prior `parityScore` and `figmaComponentName`. Write it last, merging with existing entries (never overwrite the whole file).
- **`design-tokens.css` and `figma-var-collection.json` are never hand-edited.** Both are generated outputs.
- **Native component file naming depends on project type.** Dual-platform projects (`DUAL_PLATFORM`) use `.native.tsx` suffix for Metro/bundler resolution. Native-only projects (`NATIVE_ONLY`) use plain `.tsx` (no suffix needed). Shared presentational types in `<Name>.types.ts` are only for `DUAL_PLATFORM`.
- **`StyleSheet.create()` for static styles, `useTheme()` for dynamic colors.** Maximize static StyleSheet props; only inline styles for values that depend on variant/theme at runtime.
- **Native components extend RN primitive props** (`PressableProps`, `ViewProps`, `TextProps`) — same "no duplicate attrs" rule as web.
- **`PLATFORM_INCLUDES_NATIVE` gates all native-specific skill logic.** Derived from `config.platform.targets`. When false (default), all RN branches are skipped. Compound flags `NATIVE_ONLY` and `DUAL_PLATFORM` further refine file naming and type-sharing behavior.

---

## Commands

| Command | Description | Figma MCP | Gate |
|---------|-------------|-----------|------|
| `add <Name>` | Auto-detect direction, add new asset | Required | Approval |
| `pull-variables` | Figma → code token sync | Required | Diff approval |
| `pull-styles` | Figma → code style sync | Required | Diff approval |
| `pull-components [names]` | Figma → code component sync | Required | Step 9 |
| `push-variables` | Code → Figma token sync | Required | Changeset approval |
| `push-styles` | Code → Figma style sync | Required | Changeset approval |
| `push-components <Name>` | Code → Figma property sync | Required | Changeset approval |
| `diff-variables` | Variable diff (read-only) | Required | None |
| `diff-styles` | Style diff (read-only) | Required | None |
| `diff-components` | Component diff (read-only) | Required | None |
| `audit-variables` | Scored variable parity | Required | None |
| `audit-styles` | Scored style parity | Required | None |
| `audit-component(s) [names]` | Scored component parity | Required | None |
| `status-variables` | Variable inventory | Required | None |
| `status-styles` | Style inventory | Required | None |
| `status-components` | Component inventory | Required | None |
| `remove-component <Name>` | Delete from code | No | Approval |
| `remove-styles <Name>` | Remove style classes | No | Approval |
| `remove-variables <Name>` | Remove token variables | No | Approval |
| `rename-component <Old> <New>` | Rename in code | No | Approval |
| `rename-styles <Old> <New>` | Rename style classes | No | Approval |
| `rename-variables <Old> <New>` | Rename CSS properties | No | Approval |
| `deprecate-component <Name>` | Mark deprecated | No | None |
| `code-connect <Name>` / `--all` | Manage Code Connect | Required | None |
| `generate-figma <prompt>` | Create Figma component from prompt | Required | Approval |
| `generate-code <prompt>` | Create code component from prompt | No | Approval |
| `generate-docs <Name>` | Generate stories | Required | Step 9 |
| `update-docs <Name>` | Refresh parity report in stories | Required | Step 9 |
| `detach-component <Name>` | Duplicate as editable copy | No | None |
| `component-namespacing` | Set directory + export namespace | No | None |
| `swap-icon-library <lib>` | Swap icon library | No | None |
| `sync-fonts` | Sync font declarations | Optional | None |
| `sync-status` | System-wide sync report | Required | None |
| `audit-tools` | MCP tool schema drift detection | No | None |
| `validate` | Check config/registry health | No | None |
| `help [category]` | Show available commands | No | None |
| `init --from figma` | Bootstrap from Figma | Required | Multi-phase |
| `init --from code` | Bootstrap from code (stub) | Required | None |
| `scan-components` | Codebase component discovery | No | None |
| `extract-component <selector> from <path>` | Scaffold inline JSX into DS | No | Approval |
| `relocate-component <path>` | Move component into DS | No | Approval |
| `upgrade-component <Name>` | Version upgrade + consumer migration | No | Multi-gate |
| `swap-instances <Old> <New>` | Replace component usages | No | Approval |
| `audit-conformance <target> [--flags]` | DS conformance scoring | No | None |
| `migrate-component <subcommand>` | Single-component router | No | Varies |
| `migrate-to-design-system` | Codebase-wide orchestrator | No | Multi-phase |

---

## Init Flow Phases

| Phase | Name | Gate | Notes |
|-------|------|------|-------|
| 0 | Detection | — | Figma: `figma_get_status` + `figma_get_design_system_summary`. Codebase: package.json, tsconfig, existing components. Detects React Native / Expo installation. Prints structured summary. |
| 1 | Questionnaire + Seed Doc | **Gate** | Structured interview; detected values pre-fill or skip questions. Code Connect + namespacing asked here (not standalone phases). Seed doc generated and approved. |
| 2 | Config Write + Scaffold | auto | Writes `design-gen.config.json` (all sections). Directory structure, `design-gen.registry.json`, build scripts. |
| 3 | Token Extraction | **Gate** | Export vars → `design-tokens.css`; user approves diff |
| 4 | Typography, Styles, Fonts | auto | `web.css`, `effects/web.css`, `fonts.css`, Storybook preview |
| 5 | Component Generation | Mode-dependent | validate-first: generates reference component, pauses for review, then batches rest; auto-accept: all components auto-committed; dry-run: prints plan only, no files written |
| 6 | Documentation | auto | Missing stories files; final registry write + commit |

**Generation modes** (set in Phase 1 questionnaire, stored in `config.init`):

| Question | Options | Effect |
|----------|---------|--------|
| Init mode | `validate-first` (default) / `auto-accept` | validate-first pauses after the reference component for designer review; auto-accept batches all without gates |
| Reference component | component name or "first alphabetically" | validate-first only — which component to generate first |
| Parity checks | enabled (default) / skip | skip: `parityReport` written with `score: null, skipped: true`; parity badge renders gray |
| Dry run | no (default) / yes | scaffold + tokens generated; component generation prints a plan only, no component files written |

These were previously CLI flags (`--auto-accept-parity`, etc.). They are now interview questions in the questionnaire and are stored in `config.init`.

---

## Component Authoring Rules

1. **Extend native element props.** `interface FooProps extends React.ButtonHTMLAttributes<HTMLButtonElement>`. Only add props for presentation decisions not expressible via HTML (`appearance`, `size`, `error`, `label`, etc.).
2. **Never redeclare native attrs.** `disabled`, `onClick`, `className`, `onChange`, `aria-*`, `data-*` already exist in the extended interface.
3. **Always spread `...rest` on root element.** Destructure `className` explicitly.
4. **`className` goes last** in the computed class string — after all DS-controlled classes.
5. **DS defaults before `{...rest}`.** E.g. `<button type="button" {...rest} className={classes} />` so callers can override `type`.
6. **Use `React.forwardRef` for all components.** Forward the ref to the root element.
7. **Use CSS custom properties for all color/spacing/typography.** No hardcoded hex values or pixel sizes that should be tokens.
8. **Styling approach matches `config.styling.approach`.** Default is Tailwind v4 utility classes. For CSS Modules or vanilla CSS projects, see `_shared/component-authoring-rules.md` for method-specific rules (module imports, `var()` token references, class naming). No inline `style={{}}` unless absolutely unavoidable.
9. **Conditional class arrays** — build class strings with array + `.filter(Boolean).join(' ')` pattern.
10. **`displayName`** — always set on `forwardRef` components.

### Native Component Authoring Rules (when `NATIVE_ONLY` or `DUAL_PLATFORM`)

See `_shared/rn-component-authoring-rules.md` for the full reference. Key differences from web:

1. **Extend RN primitive props** — `PressableProps`, `ViewProps`, `TextProps` instead of HTML element attributes.
2. **`StyleSheet.create()`** for all static layout/spacing. Only use inline `style` for dynamic values driven by variants or theme.
3. **`useTheme()` hook** for runtime color tokens — never import CSS variables.
4. **No CSS classes** — all styling is object-based via StyleSheet or inline style objects.
5. **Accessibility** — use `accessibilityRole`, `accessibilityLabel`, `accessibilityState` instead of `aria-*` / `role`.
6. **Element mapping** — `<button>` → `<Pressable>`, `<div>` → `<View>`, all text → `<Text>`. See `_shared/rn-element-mapping.md`.
7. **Shared types** — dual-platform components share variant types in `<Name>.types.ts`. See `_shared/shared-component-types.md`.

### Native Styling Methodology

The `styling.nativeApproach` config key controls how React Native components are styled:

- **`stylesheet`** (default) — `StyleSheet.create()` + `useTheme()` hook. Maximum control, no extra dependencies. Tokens accessed via TypeScript objects.
- **`uniwind`** — Tailwind CSS v4 utility classes via UniWind. Build-time compilation. Tokens accessed as CSS custom properties via Tailwind classes. Requires `uniwind` + `tailwindcss` packages, React 19+, RN 0.81+.

The `NATIVE_USES_CLASSNAMES` derived flag (true when `nativeApproach === "uniwind"` and native target is active) gates all conditional behavior across authoring rules, token access, parity loop, and story generation.

### Navigation Library Detection

`platform.navigation` stores detected navigation library info (auto-populated during init detection). Values: `expo-router`, `react-navigation`, `wix-rnn`, or `null`.

Navigation detection is **informational only** — DS components never import navigation libraries. Detection affects:
- Usage examples in native stories
- Link/navigation patterns in documentation
- Element mapping references

Detection priority: expo-router > react-native-navigation (Wix) > @react-navigation/native.

---

## Token Architecture

Three layers, each aliasing the one above via `var()`:

**Layer 1 — Root Colors** (`--root-{scale}-{stop}`)
- Raw hex values. Never referenced directly by components.
- Examples: `--root-gray-100`, `--root-slate-1000`, `--root-white`

**Layer 2 — Semantic Color Tokens** (`--color-base-*`, `--color-status-*`, `--color-inverse-*`, `--color-brand-*`)
- Alias Root Colors. These are what components reference.
- Light-mode defaults in `:root`; `[data-theme="dark"]` overrides only vars that differ.
- Example: `--color-base-bg-surface-1: var(--root-white)`

**Layer 3 — Component Tokens** (`--color-component-*`)
- Alias semantic tokens. Pin component roles to semantic slots.
- Example: `--color-component-input-base-bg: var(--color-base-bg-surface-1)`

**Naming:**
- Root: `--root-{scale}-{stop}` → `--root-gray-100`
- Semantic: `--color-{figma-path-dashes}` → `--color-base-bg-surface-1`
- Component: `--color-component-{component}-{role}` → `--color-component-input-base-bg`
- Special single-value: `--root-white`, `--root-black` (no scale/stop)

### Native Token Output (when `PLATFORM_INCLUDES_NATIVE`)

The same `build-tokens.mjs` script generates both CSS and native outputs via `--targets=web,native`:

- **CSS** (web): `design-tokens.css` with `:root` / `[data-theme="dark"]` blocks
- **Native** (JS/TS): `paths.tokensNative` directory — exports a token object with light/dark mode values, consumed via `useTheme()` hook or direct imports for static tokens. See `_shared/rn-token-access.md`.

Scripts: `npm run tokens:build` (web), `npm run tokens:build:native` (native), `npm run tokens:build:all` (both).

**`figma-aliases.json` format:**
```json
{
  "Color": {
    "base/bg/surface/1": {
      "light": { "alias": "root:base/white" },
      "dark":  { "alias": "root:gray/1000" }
    }
  }
}
```
- `root:` prefix → emits `var(--root-*)`
- `color:` prefix → emits `var(--color-*)`
- No entry → raw hex from `figma-var-collection.json`

---

## Parity Loop Rules

- Run after each implementation iteration. Max `parity.maxIterations` (default 3).
- Pass threshold: `parity.passingScore` (default 90).
- **First pass only:** run accessibility audit (keyboard, focus-visible, aria).
- After max iterations without passing: document remaining discrepancies in `notes`, set `severity: 'info'`, proceed.
- **CSS var limitation:** parity tool cannot resolve `var(--token)` → hex. Color comparisons always fail. Deflated scores are expected. Always document adjusted estimate.
- `propsComparison` status values: `matched`, `renamed`, `mapped-differently`, `code-only`, `figma-only`
- `tokenAudit` status values: `token`, `hardcoded`, `not-applicable`
- `discrepancies` severity values: `error` (must fix), `warning` (acceptable with explanation), `info` (paradigm difference, not a bug)

---

## Storybook Rules

- `tags: ['autodocs']` — required in every meta
- `parameters.docs.page: ComponentDocs` — import from config `componentDocsImport` path
- `parameters.parityReport` — plain `const parityReport`, never `export const`
- `parameters.design.type: 'figma'` with Figma URL
- Minimum stories: `Default`, `AllVariants`, `Disabled` (from config `storiesMinimumCoverage`)
- No `decorators` array in meta
- `argTypes` — only for props that benefit from Storybook controls
- `AllVariants` and `Disabled` stories use `render()` to show all states

---

## Registry Schema

**`components` entry fields:**

| Field | Type | Description |
|-------|------|-------------|
| `figmaComponentName` | string | Exact name in Figma |
| `codePath` | string | Path to component directory (no trailing slash) |
| `figmaNodeId` | string | Session-specific — documents last sync node |
| `lastSyncedAt` | string (ISO 8601) | Timestamp |
| `parityScore` | number | Score from last parity check |
| `syncedBy` | string | Command that last wrote this entry |
| `status` | `"synced"` \| `"docs-only"` \| `"generated"` | Sync status |
| `source` | `"figma"` \| `"code"` | (generated only) which side was created |
| `children` | string[] | (optional) child component names |
| `parent` | string | (optional) parent component name |

**`tokens` entry fields:**

| Field | Description |
|-------|-------------|
| `figmaCollection` | Figma variable collection name |
| `sourceFile` | Path to JSON source |
| `aliasFile` | (Color only) path to `figma-aliases.json` |
| `cssOutput` | Path to generated CSS |
| `lastSyncedAt` | ISO 8601 |
| `status` | `"synced"` |

**`styles` entry fields:**

| Field | Description |
|-------|-------------|
| `cssFile` | Path to generated CSS |
| `storiesFile` | (typography only) path to stories |
| `status` | `"synced"` |

---

## Configuration Reference

File: `src/design-system/design-gen.config.json`

| Key | Default | Purpose |
|-----|---------|---------|
| `figma.fileKey` | (required) | Figma file key from URL |
| `paths.components` | `src/design-system/components` | Component directory root |
| `paths.tokensCSS` | `src/design-system/tokens/build/css/design-tokens.css` | Token CSS output |
| `paths.tokensSource` | `src/design-system/tokens/source/figma-var-collection.json` | Raw Figma export |
| `paths.tokensBuildScript` | `src/design-system/tokens/build-tokens.mjs` | Build script path |
| `paths.componentDocsImport` | `@ds/storybook/ComponentDocs` | Storybook docs page import |
| `paths.migrations` | `src/design-system/docs/migrations` | Migration guides dir |
| `paths.fontsCSS` | `src/design-system/styles/fonts/fonts.css` | Font CSS output |
| `paths.stylesDir` | `src/design-system/styles` | Styles directory root |
| `paths.typographyCSS` | `src/design-system/styles/typography/web.css` | Typography CSS output |
| `commands.tokensBuild` | `npm run tokens:build` | Token rebuild command |
| `commands.lint` | `npm run lint` | Lint command (run before commit) |
| `parity.passingScore` | `90` | Minimum score to exit parity loop |
| `parity.maxIterations` | `3` | Max iterations before proceeding with notes |
| `parity.cssVarLimitationNote` | (string) | Reminder text about CSS var deflation |
| `component.autoGeneratedHeader` | `/* Generated from Figma. */` | Header comment in generated component files |
| `component.storiesMinimumCoverage` | `["Default","AllVariants","Disabled"]` | Required story names |
| `registry.path` | `src/design-system/design-gen.registry.json` | Registry file path |
| `fonts.source` | `google` | Font source (`google` or `local`) |
| `fonts.filesDir` | `src/design-system/styles/fonts/files` | Self-hosted font files dir |
| `icons.packageName` | `lucide-react` | Icon library package |
| `icons.importPath` | `lucide-react` | Import path |
| `icons.iconType` | `LucideIcon` | TypeScript type for icon props |
| `codeConnect.enabled` | `false` | Enable Code Connect generation |
| `codeConnect.storybookUrl` | `""` | Storybook URL for Code Connect |
| `codeConnect.parityComments` | `false` | Add parity comments to Code Connect files |
| `namespacing.directoryStructure` | `flat` | `flat` or `namespaced` directory layout |
| `namespacing.exportNamespace` | `flat` | `flat` or `namespaced` export pattern |
| `project.name` | (from questionnaire) | Human-readable design system name |
| `project.packageNamespace` | `@ds` | Import alias (e.g. `import { Button } from '@ds/components'`) |
| `project.outputDirectory` | `src/design-system` | Root output directory |
| `project.repoStructure` | `standalone` | `standalone` or `monorepo` |
| `platform.target` | `react` | `react` |
| `platform.reactVersion` | (detected) | React version string |
| `styling.approach` | `tailwind-v4` | `tailwind-v4`, `css-modules`, or `vanilla-css` |
| `styling.conditionalClassUtil` | `clsx` | `clsx`, `cn`, `classnames`, `twMerge`, or `null` |
| `styling.applyUsage` | `false` | Allow `@apply` in CSS |
| `styling.selectorNesting` | `true` | Allow `&` nesting (CSS Modules / vanilla only) |
| `styling.classNaming` | `flat` | `flat` or `BEM` (CSS Modules / vanilla only) |
| `styling.layerOrganization` | `false` | Wrap in `@layer components {}` (CSS Modules / vanilla only) |
| `platform.targets` | `["web"]` | Array of `"web"` and/or `"native"` — drives `PLATFORM_INCLUDES_WEB` / `PLATFORM_INCLUDES_NATIVE` / `NATIVE_ONLY` / `DUAL_PLATFORM` flags |
| `paths.tokensNative` | `src/design-system/tokens/build/native` | Native token output directory (required when targets includes `"native"`) |
| `paths.tokensNativeTheme` | `null` | Path to generated UniWind theme config (null when stylesheet) |
| `styling.nativeApproach` | `stylesheet` | `"stylesheet"` or `"uniwind"` — native component styling methodology |
| `platform.navigation` | `null` | Detected navigation library object or null (`expo-router`, `react-navigation`, `wix-rnn`) |
| `componentLibrary.base` | `none` | `none`, `base-ui`, `shadcn-ui`, or `radix` |
| `tokens.source` | `figma-variables` | `figma-variables` or `figma-styles` |
| `tokens.darkModeStrategy` | `data-theme` | `data-theme`, `prefers-color-scheme`, or `class` |
| `tokens.additionalModes` | `[]` | Extra mode names beyond Light/Dark |
| `init.mode` | `validate-first` | `validate-first` or `auto-accept` — component generation strategy |
| `init.referenceComponent` | `null` | Component name for validate-first review, or null (first alphabetically) |
| `init.skipParity` | `false` | Skip parity checks during init |
| `init.dryRun` | `false` | Scaffold + tokens only; print component plan without generating |
| `init.seedFile` | `null` | Path to `seed-defaults.md` used to pre-fill this init |

---

## Shared Fragments

Skill files use `<!-- shared: _shared/<fragment>.md -->` — read the fragment and follow it inline.

| Fragment | File | Used by |
|----------|------|---------|
| Figma preflight | `_shared/figma-preflight.md` | All commands requiring Figma MCP |
| Parity + a11y loop | `_shared/parity-loop.md` | `add-component`, `update-component`, `generate-docs`, `update-docs`, `audit-component` |
| Component authoring rules | `_shared/component-authoring-rules.md` | `add-component`, `update-component`, `detach-component` |
| Library wrapper rules (Base UI) | `_shared/library-wrapper-rules-base-ui.md` | `shared-if` from `component-authoring-rules.md`, `add-component` (when `RESOLVED_LIBRARY === "base-ui"`) |
| Library wrapper rules (shadcn) | `_shared/library-wrapper-rules-shadcn.md` | `shared-if` from `component-authoring-rules.md`, `add-component` (when `RESOLVED_LIBRARY === "shadcn-ui"`) |
| shadcn token bridge | `_shared/shadcn-token-bridge.md` | `add-component`, `pull-components` (when shadcn library) |
| Library parity rules | `_shared/library-parity-rules.md` | `shared-if` from `parity-loop.md` (when `componentLibrary.base !== "none"`) |
| Registry read/merge/write | `_shared/registry-update.md` | All commands that modify `design-gen.registry.json` |
| Approval gate | `_shared/approval-gate.md` | `add-component`, `update-component`, `update-variables`, `update-styles`, init gates |
| RN component authoring rules | `_shared/rn-component-authoring-rules.md` | `add-component`, `generate-code`, `pull-components` (gated by `PLATFORM_INCLUDES_NATIVE`) |
| RN token access | `_shared/rn-token-access.md` | `add-component`, `generate-code` (gated by `PLATFORM_INCLUDES_NATIVE`) |
| RN element mapping | `_shared/rn-element-mapping.md` | `add-component`, `generate-code` (gated by `PLATFORM_INCLUDES_NATIVE`) |
| Shared component types | `_shared/shared-component-types.md` | `add-component`, `generate-code` (gated by `DUAL_PLATFORM`) |
| Alias extraction | `_shared/alias-extraction.md` | `init` Phase 3, `pull-variables` |
| Recency check | `_shared/recency-check.md` | `pull-components`, `push-components`, `pull-variables`, `push-variables` |
| RN className authoring rules | `_shared/rn-classname-authoring-rules.md` | UniWind/className-based component authoring (conditional on `NATIVE_USES_CLASSNAMES`) |

---

## Subagent Architecture

Phase 5 (`init`) and `add-component` / `update-component` / `generate-docs` / `update-docs` support subagent delegation for fresh context per component.

```
for each component:
  spawn Agent(prompt: "/design add-component <Name> [autoAccept: true]")
  await result                    // sequential — not parallel
  merge result into design-gen.registry.json
```

- `autoAccept: true` → skips approval gate; component committed after parity passes or iterations exhausted
- Set by `init.mode: 'auto-accept'` in config (captured in Phase 1 questionnaire); also set by validate-first mode after the reference component is approved
- True parallelism deferred (concurrent MCP access not validated)

---

## What Gets Committed Per Command

| Command | Files |
|---------|-------|
| `init-figma-design-system` | Config, scaffold, tokens CSS, typography/effects/fonts CSS, component TSX + stories per component, `design-gen.registry.json` |
| `add-component` | `ComponentName.tsx`, `ComponentName.stories.tsx`, `index.ts`, `design-gen.registry.json` |
| `update-component` | `ComponentName.tsx`, `ComponentName.stories.tsx`, `design-gen.registry.json` |
| `generate-docs` | `ComponentName.stories.tsx`, `design-gen.registry.json` |
| `update-docs` | `ComponentName.stories.tsx`, `design-gen.registry.json` |
| `update-variables` | `design-tokens.css`, `figma-var-collection.json`, `design-gen.registry.json` |
| `update-styles` | `typography/web.css`, `effects/web.css`, `design-gen.registry.json` |
| `sync-fonts` | `fonts.css`, `.storybook/preview.ts`, `.storybook/preview-head.html`, `design-gen.registry.json` |
| `rename-component` | All files containing old name |
| `deprecate-component` | `ComponentName.tsx`, `ComponentName.stories.tsx` |
| `audit-component` | `ComponentName.stories.tsx`, `design-gen.registry.json` |
| `code-connect` | `.figma/code-connect/*.figma.tsx`, `figma.config.json` |
| `generate-figma` | `design-gen.registry.json` |
| `generate-code` | `ComponentName.tsx`, `ComponentName.stories.tsx`, `index.ts`, CSS file (if applicable), `design-gen.registry.json` |
| `sync-status` | Nothing |
| `diff-variables` | Nothing |
| `diff-components` | Nothing |
| `swap-icon-library` | All component TSX files containing icon imports, `design-gen.config.json` |

---

## Scripts Infrastructure

Deterministic skill steps are extracted into Node.js scripts at `src/design-system/scripts/`. Scripts follow the same conventions as `build-tokens.mjs`:

- ES modules (`.mjs`), `#!/usr/bin/env node` shebang
- `node:fs`, `node:path`, `node:url` only — no external deps
- JSON output to stdout: `{ "ok": true, "data": {...}, "warnings": [...] }` or `{ "ok": false, "error": "...", "hint": "..." }`
- Config-driven paths via `design-gen.config.json`

**Available scripts:**

| Script | npm script | Purpose |
|--------|-----------|---------|
| `_utils.mjs` | — | Shared utilities (config, registry, CSS parsing) |
| `validate.mjs` | `ds:validate` | Config + registry + path health checks |
| `benchmark-skills.mjs` | `ds:benchmark` | Skill file word/line/step counter |
| `status-variables.mjs` | `ds:status-variables` | Code-side variable inventory |
| `status-styles.mjs` | `ds:status-styles` | Code-side style inventory |
| `status-components.mjs` | `ds:status-components` | Code-side component inventory |
| `find-references.mjs` | `ds:find-refs` | Universal reference finder |
| `apply-rename.mjs` | `ds:rename` | Search-replace across files |
| `test-skill-integrity.mjs` | `ds:test-integrity` | Structural skill validation (shared refs, routes, config keys, registry) |
| `scan-codebase.mjs` | `ds:scan-codebase` | React component discovery engine |
| `verify-migration.mjs` | `ds:verify-migration` | Structural assertions for migration skill outputs |

**Script-skill boundary:**
- Scripts handle: file I/O, parsing, searching, JSON manipulation, validation
- LLM handles: MCP tool calls, user-facing formatting, approval gates, judgment
- Scripts never call MCP tools
- Scripts are idempotent — same filesystem state = same output

**Status scripts** support `--detail=full` for diff/audit reuse:
- `status-variables.mjs --detail=full` → includes variable names and values (used by diff-variables, audit-variables)
- `status-styles.mjs --detail=full` → includes class names (used by diff-styles, audit-styles)
- `status-components.mjs --detail=full` → includes file lists (used by diff-components)

---

## Intent Routing

Users can type natural language after `/design` (e.g., "what changed in the tokens?") and the LLM routes to the correct command. Explicit commands always take priority. When intent is ambiguous, the user is asked to pick from 2-3 candidates. See SKILL.md "Intent Routing" section for the full signal table and routing rules.

---

## Migration Tooling

Migration skills handle component lifecycle evolution: extraction, relocation, upgrades, swaps, and conformance auditing.

**State file:** `migration-state.json` (path in `config.migration.statePath`) tracks active migrations, codebase migration progress, and deprecated components.

**Config keys:**
| Key | Default | Purpose |
|-----|---------|---------|
| `migration.statePath` | `src/design-system/migration-state.json` | Migration state tracking |
| `migration.historyDir` | `src/design-system/docs/migrations/history` | Pre-upgrade archives |
| `migration.todoPrefix` | `[DS-MIGRATE]` | Prefix for TODO comments |
| `migration.scanExclude` | `["node_modules","dist",".storybook","src/design-system"]` | Scan exclusions |

**Shared fragments (migration-specific):**
| Fragment | Used by |
|----------|---------|
| `_shared/migration-plan-template.md` | extract, relocate, upgrade, swap |
| `_shared/codemod-patterns.md` | relocate, upgrade, swap, extract |
| `_shared/history-artifact.md` | upgrade |
| `_shared/scan-heuristics.md` | scan-components |

**Migration scripts:**
| Script | Purpose |
|--------|---------|
| `scan-codebase.mjs` | Component discovery for scan-components |
| `verify-migration.mjs` | Post-skill structural assertions |

**Orchestration:** `migrate-to-design-system` follows the init phased pattern (scan → curate → plan → approve → execute → reconcile) with resume support via `migration-state.json`.

---

## Troubleshooting

**Desktop Bridge not connected:** Open Figma Desktop (not browser) → open Desktop Bridge plugin → confirm "Connected" → re-run command.

**Parity score stuck below threshold:** Scores 60–85 with no visible issues = CSS var limitation. Do not iterate. Visually compare Storybook render vs Figma screenshot. If correct: document adjusted estimate in `parityReport.notes` + add `severity: 'info'` discrepancy.
