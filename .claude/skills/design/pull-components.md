# Workflow: pull-components

Re-syncs existing component(s) with their Figma source. Supports single component, comma-separated list, or `--all`.

**Direction:** Figma → Code
**Aliases:** `update-component <Name>` (deprecated, single-component only)

## Subagent Mode

This workflow can be invoked as a subagent by orchestrators or multi-component mode.

When invoked as a subagent, the prompt context will include a JSON block:
```json
{
  "componentName": "Button",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- Read `configPath` to populate all `<paths.*>`, `<parity.*>`, and `<commands.*>` values.
- `autoAccept: true` → skip Step 2e (the approval gate) and proceed directly to Step 2f.
- `autoAccept: false` or absent → normal interactive mode; stop at Step 2e as usual.

**Return payload** — when running as a subagent, print this JSON block at the very end:
```json
{
  "componentName": "<Name>",
  "parityScore": 91,
  "previousScore": 85,
  "filesModified": ["..."],
  "delta": { "propsAdded": 1, "propsChanged": 1, "variantsAdded": 1 },
  "commitHash": "<sha>"
}
```

---

## Usage

```
/design pull-components Button           # single component
/design pull-components Button,Card,Tag  # multiple components
/design pull-components --all            # all registered components
```

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0  — [SCRIPT] Parse arguments + resolve component list
[ ] Step 1  — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 2  — [LLM]   Per-component sync
  [ ] 2a — Read existing component + classify structure
  [ ] 2b — Resolve library + detect paradigm shift
  [ ] 2c — Gather fresh Figma context (parallel)
  [ ] 2d — Compute delta (props, variants, tokens, visual)
  [ ] 2e — GATE: Present change summary
  [ ] 2f — Apply delta to TSX (+ CSS file if applicable)
  [ ] 2g — Update stories file
  [ ] 2h — Parity + lint loop
  [ ] 2i — Update registry + commit
[ ] Step 3  — [LLM]   Summary report
```

---

## Step 0 — [SCRIPT] Parse Arguments + Resolve Component List

Parse the argument:
- Single name: `Button` → `["Button"]`
- Comma-separated: `Button,Card,Tag` → `["Button", "Card", "Tag"]`
- `--all`: Read `<registry.path>`, collect all component names with `status: "synced"`

Verify each component directory exists at `<paths.components>/<Name>/`. If any are missing, warn and skip them.

Read `<configPath>` (default: `src/design-system/design-gen.config.json`) to populate all template values used below.

---

## Step 1 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design pull-components <Names>` -->

---

## Step 2 — [LLM] Per-Component Sync

### Orchestration

**Single component mode:** Execute Steps 2a–2i inline for that component.

**Multi-component mode:** For each component in the list, **sequentially** spawn a subagent:

```json
{
  "componentName": "<Name>",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true,
  "figmaNodeId": "<nodeId or null>",
  "componentKey": "<componentKey or null>",
  "tokenValues": "<token values object or null>"
}
```

If `figmaNodeId` and `componentKey` are provided (non-null), the subagent skips `figma_search_components` in Step 2c and uses these values directly. See `_shared/component-resolution.md`.
If `tokenValues` is provided (non-null), the subagent skips `figma_get_token_values()` in Step 2c and uses the provided values. See `_shared/token-value-fetch.md`.

The subagent reads `.claude/skills/design/pull-components.md` and executes the full workflow (Steps 2a–2i). Sequential execution is required because:
1. MCP tools may not handle concurrent Figma calls reliably
2. Each component needs fresh `figma_search_components` results

---

### Step 2a — Read Existing Component + Classify Structure

Read all files in `<paths.components>/<Name>/`. Extract:

| Source | Extract |
|--------|---------|
| `<Name>.tsx` | Import lines (wrapper? which library?), props interface (custom props + types + defaults), root element tag, className expression (variant branches, class strings), custom code blocks (hooks, refs, handlers — anything not variant mapping) |
| CSS file (if exists: `.module.css` or `.css`) | All rules with selectors + token `var()` references, variant class names |
| `<Name>.stories.tsx` | Current `parityReport` (score, discrepancies), story names, `figmaNodeId` |
| Registry entry | `libraryBase`, `parityScore`, `lastSyncedAt`, `figmaNodeId` |

**Classify the component's current structure:**
- `wrapper.library`: detected from imports (`@base-ui/react/*` → `"base-ui"`, `<componentLibrary.shadcnSourceDir>/*` → `"shadcn-ui"`, none → `"none"`)
- `wrapper.aliasedImports`: detect aliased imports like `import { X as AliasedX } from '@base-ui/react/...'` or `import { X as AliasedX } from '<shadcnSourceDir>/...'` — record both original export name and local alias. The alias is the root element tag in JSX (e.g., `<BaseButton>`, `<ShadcnButton>`). Both are needed: original for API lookups, alias for JSX matching in the Wrapper Preservation Contract.
- `wrapper.styling`: detected from file presence (`.module.css` → `css-modules`, `.css` → `vanilla-css`, neither → `tailwind-v4`)
- `wrapper.hasCustomCode`: boolean — any non-DS logic in function body (hooks, refs, handlers, computed values beyond variant mapping)
- `wrapper.usesCn`: boolean — detected from `import { cn }` or `cn(` calls (shadcn-ui pattern)
- `wrapper.platform`: detected from file presence and flags — if `DUAL_PLATFORM`: `.native.tsx` exists → `"dual"`, only `.native.tsx` → `"native"`, only `.tsx` → `"web"`. If `NATIVE_ONLY`: `.tsx` → `"native"` (no `.native.tsx` suffix needed).

**Platform-aware update:** When `wrapper.platform` is `"dual"`, apply the delta to both `.tsx` (web) and `.native.tsx` (native) files. Use the web authoring rules for `.tsx` and the RN authoring rules for `.native.tsx`. When `wrapper.platform` is `"native"`, apply delta only to the native file (`.native.tsx` for `DUAL_PLATFORM`, `.tsx` for `NATIVE_ONLY`) using RN authoring rules.

<!-- profile: platform+styling -->

**Code classification table** — use this to distinguish variant logic from custom code:

| Pattern | Classification | Pull behavior |
|---------|---------------|---------------|
| `const sizeClasses = { sm: '...', md: '...' }` — keys match prop union values | Variant map | Safe to modify |
| `clsx(...)` or array class composition referencing variant maps | Class builder | Safe to modify |
| `useRef`, `useState`, `useEffect`, event handlers, computed values not from DS props | Custom code | NEVER touch |
| Helper components in same file (e.g., `function ChevronDown()`) | Internal helper | Preserve |

Record the `previousScore` from the existing `parityReport.score` or registry `parityScore`.

---

### Step 2b — Resolve Library + Detect Paradigm Shift

Resolution chain: `registry[name].libraryBase` → `config.componentLibrary.base` → `"none"`

Compare the resolved value against the detected value from Step 2a:

- **Match** → proceed to Step 2c (normal delta flow)
- **Mismatch** → paradigm shift detected. Print warning:

  > **Paradigm shift detected:** `<Name>` was last synced as `<detected>` but resolved library is now `<resolved>`. Delta update cannot preserve structure across paradigm shifts. Recommend running `/design add-component <Name>` for full regeneration.

  Then **STOP processing this component**. Do not attempt surgical update across paradigm boundaries. If in multi-component mode, report the skip and continue with the next component.

---

### Step 2c — Gather Fresh Figma Context (parallel)

<!-- shared: _shared/component-resolution.md -->
<!-- shared: _shared/tool-routing.md -->

Run ALL SIX in parallel before computing the delta:

```
figma_search_components(query: "<Name>")                          → fresh nodeId
mcp__claude_ai_Figma__get_design_context(nodeId, fileKey)         → structural scaffold (reference code, prop hints)
figma_get_component_for_development(nodeId)                       → AUTHORITATIVE: visual spec, layout, variants
figma_get_component_details(componentKey)                         → AUTHORITATIVE: property schema, variant groups
<!-- shared: _shared/token-value-fetch.md -->
figma_get_token_values()                                          → all token values by collection/mode
figma_take_screenshot(nodeId)                                     → reference image for parity
```

**Synthesize using hybrid strategy:** use `get_design_context` for structural hints when computing the delta, but all token/layout values come from figma-console tools (authoritative). If `get_design_context` is unavailable, proceed without it.

**Child detection:** Inspect results for nested sub-components. Check the component registry — if a child exists with `status: "synced"`, it should be imported, not regenerated. Flag new children for creation (recommend `/design add-component <ChildName>`), missing children for review.

<!-- shared: _shared/variable-freshness.md -->

---

### Step 2d — Compute Delta

Compare the Figma spec (Step 2c) against the code snapshot (Step 2a). Produce a structured delta:

| Category | Added | Changed | Removed | Unchanged |
|----------|-------|---------|---------|-----------|
| **Props** | In Figma, not in code interface | Type changed (e.g., new union value) | In code but not in Figma *(flag only — may be developer additions)* | Matching |
| **Variants** | New variant values not in code's variant map | Token mapping differs for existing variant | Code variant values not in Figma *(flag only)* | Matching |
| **Tokens** | New token references in Figma spec | Token var name or value changed | No longer referenced | Matching |
| **Token Values** | — | Hex value in CSS differs from Figma resolved value | — | Matching |
| **Visual** (CSS only) | New rules needed | `var()` references changed | Rules for dropped variants | Matching |
| **Children** | New child components in Figma | — | Child no longer in Figma *(flag only)* | Matching |

**Additional delta categories for wrapper components** (when `wrapper.library !== "none"`):

| Category | Description | Pull behavior |
|----------|-------------|---------------|
| **Wrapper-custom props** | Props in the explicit interface (`appearance`, `size`, `error`), not HTML pass-throughs | Add/modify like regular props. Props inherited from `React.XHTMLAttributes` are pass-through via `{...rest}` — never part of the delta. |
| **State selectors** | `data-*` attribute selectors (`data-[disabled]`, `data-[error]`, `data-[highlighted]`) | Add new selectors; update class values. NEVER convert `data-*` selectors to CSS pseudo-classes. |
| **Compound structure** | Sub-component additions/changes in compound wrappers (`Select.Item`, `Dialog.Content`) | See compound component update rules in Step 2f. |

#### Token Value Comparison (required)

Token *references* (which variable is bound) can be unchanged while the *values* behind those variables have diverged. This check catches that.

1. Identify all Figma variable IDs bound to the component's fills, strokes, and effects (from `figma_get_component_for_development` `boundVariables` fields).
2. Call `figma_get_variables(format: "filtered", namePattern: "<component-name-lowercase>", resolveAliases: true)` to get current resolved hex values per mode.
3. Read `<paths.tokensCSS>` and extract the hex values for the corresponding CSS custom properties in both `:root` (light) and `[data-theme="dark"]` blocks.
4. Compare each pair. If any hex value differs, add to the delta as a **Token Values** change:
   ```
   TOKEN VALUES: ~N changed
     ~ --color-component-button-primary-bg: #0A0A0A (CSS) → #2563EB (Figma light)
   ```

**Token Value Disambiguation** — when variables API and render data disagree:

1. **Variables API and render data AGREE** → use that value (high confidence).
2. **Variables API and render data DISAGREE:**
   a. Check `registry[name].lastPushedAt` vs `lastSyncedAt`.
   b. If a push is more recent → render data may be contaminated by our push. Default to variables API value. Flag at Step 2e gate:
      `"⚠ Conflict: render shows <hex> but variable resolves to <hex>. A push occurred at <timestamp> — render may reflect pushed values."`
   c. If no recent push → default to variables API (fresh read via `figma_execute` is authoritative).
3. **Variables API returns `cached: true` AND no recent push:**
   → Use fresh `figma_execute` read (from `_shared/variable-freshness.md`).
   → If `figma_execute` also disagrees with render data, present both values at Step 2e gate for user decision.

**Important:** Props, variants, and children that exist in code but not in Figma are **flagged, never auto-removed**. They may be intentional developer additions.

If the delta is empty (no additions, no changes), print:
> `<Name>` is already in sync with Figma. No changes needed.

Then skip to Step 2i (update `lastSyncedAt` timestamp only).

---

### Step 2e — GATE: Present Change Summary

<!-- shared: _shared/recency-check.md -->

Before presenting the change summary, run the pull-direction recency check. If `registry.components[name].lastPushedAt` is more recent than `registry.components[name].lastSyncedAt`, include the recency warning prominently above the changeset.

Display structured summary:

```
Pull Component: <Name>
══════════════════════════════════════
PROPS: +N new, ~N changed, ?N flagged (code-only), =N unchanged
  + size ('sm' | 'md' | 'lg')
  ~ appearance: added 'ghost' to union
  ? onCustomClick: in code but not in Figma (preserved)

VARIANTS: +N new, ~N changed, =N unchanged
  + ghost → needs new className branch
  ~ primary → bg token changed

TOKENS: ~N changed
  ~ --color-component-button-primary-bg → --color-brand-primary-bg

STRUCTURE: @base-ui/react/button (preserved), tailwind-v4
CUSTOM CODE: N blocks preserved

Proceed? (approve / cancel)
```

**If `autoAccept: true` (subagent mode):** skip this gate, proceed directly to Step 2f.

<!-- shared: _shared/approval-gate.md -->

---

### Step 2f — Apply Delta to TSX (+ CSS)

**Core rule: Edit, don't rewrite.** Use the Edit tool on specific sections. Never regenerate the entire file.

#### Wrapper Preservation Contract — NEVER touch:
- Library import lines (`import { X } from '@base-ui/react/...'` or `import { X } from '<shadcnSourceDir>/...'`)
- Root element tag (`<BaseButton ...>`, `<ShadcnButton ...>`, etc.)
- `{...rest}` spreading
- Children rendering (`{children}`)
- Custom code blocks (hooks, refs, handlers, computed values identified in Step 2a)
- `cn()` calls and `cn` import (shadcn-ui pattern — the merge utility is structural)
- **NEVER modify files in `<componentLibrary.shadcnSourceDir>`** during pull — only modify the DS wrapper

#### DO update:
1. **Props interface** — add new props, extend union types with new variant values
2. **Function signature** — add new destructured props with defaults
3. **className expression** — add new variant branches, update class strings where tokens changed
4. **CSS file** (if css-modules or vanilla-css) — add new variant rules, update `var()` references

Follow the authoring rules from the loaded profile (see `<!-- profile: platform+styling -->` in Step 2a above).

#### Concrete example — if Figma adds a `ghost` appearance to Button:

```tsx
// Props interface: add 'ghost' to union
appearance?: 'primary' | 'secondary' | 'ghost';

// className: add new branch after secondary
appearance === 'ghost' && [
  'bg-transparent',
  'text-[var(--color-component-button-ghost-content)]',
  'hover:bg-[var(--color-component-button-ghost-bg-hover)]',
],
```

Everything else in the file stays untouched.

#### Concrete example — adding `error` state to a Base UI Input wrapper:

```tsx
// Props interface: add error prop
interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;  // NEW — wrapper-custom prop
}

// Function body: add data-error attribute
<BaseInput
  data-error={error || undefined}  // NEW — state selector
  className={[
    'border border-[var(--color-component-input-base-border)]',
    'data-[error]:border-[var(--color-component-input-error-border)]',  // NEW
    'data-[error]:ring-1',                                               // NEW
    'data-[error]:ring-[var(--color-component-input-error-ring)]',       // NEW
    className,
  ].filter(Boolean).join(' ')}
  {...rest}
/>
```

**WARNING:** NEVER convert `data-*` selectors to CSS pseudo-classes (e.g., do NOT replace `data-[disabled]:opacity-50` with `:disabled:opacity-50`). Base UI components use `data-*` attributes for state — pseudo-class selectors will not work.

#### Native component delta rules

**If `wrapper.platform === "native"` or `wrapper.platform === "dual"`:**

When applying delta to the native file (`.native.tsx` for `DUAL_PLATFORM`, `.tsx` for `NATIVE_ONLY`):
- **New variant values:** Add entries to the variant lookup table (the `getAppearanceStyles` or `sizeStyles` Record) and extend the variant union type
- **Token changes:** Update `useTheme()` color paths (e.g. `t.component.button.primary.bg`) or `sizes`/`typography` references
- **New props:** Add to the props interface (extending the RN primitive props type)
- **Removed variants:** Remove from lookup table Record and union type
- **Wrapper Preservation Contract applies equally:** never touch custom hooks, refs, handlers, `useMemo` patterns
- **No CSS file delta** — native components have no CSS

When `wrapper.platform === "dual"`:
1. Apply delta to `.tsx` (web) using web authoring rules
2. Apply delta to `.native.tsx` using RN authoring rules
3. If variant types changed, update `.types.ts` (the shared type file)

#### Compound component update rules

When the delta includes **Compound structure** changes (new/changed sub-components in a compound wrapper like Select, Dialog, Popover):

- **New sub-component:** Add in the correct position within the JSX tree, following the existing nesting pattern. Apply the same authoring rules (className composition, token usage, `{...rest}` on the sub-component's own props if it accepts them).
- **Sub-component className change:** Edit only that sub-component's className expression. Do not touch other sub-components.
- **Sub-component removal:** Flag only — never auto-remove. Sub-components may have custom code or developer additions.
- **Wrapper Preservation Contract applies to ALL sub-components individually** — each sub-component's import, tag, `{...rest}`, and custom code blocks are protected.

#### Token value updates

If Step 2d flagged **Token Values** changes, update `<paths.tokensCSS>`:
- In the `:root` block, find each CSS custom property and replace its hex value with the Figma light-mode resolved value.
- In the `[data-theme="dark"]` block, replace with the Figma dark-mode resolved value.
- Use the Edit tool — surgical replacement of hex values only. Do not rewrite the file.

#### Token coverage check

After applying the delta, verify token coverage using the same approach as `add-component` Step 3:

- **tailwind-v4:** Check every new token against `<paths.tokensCSS>` `@theme` set. If missing, update `<paths.tokensBuildScript>` and run `<commands.tokensBuild>`.
- **css-modules / vanilla-css:** Check every new `var(--token)` reference against `:root` in `<paths.tokensCSS>`.

---

### Step 2g — Update Stories File

Apply targeted edits to `<Name>.stories.tsx`:

1. Update `parityReport.figmaNodeId` if it changed
2. Add stories for new variants (e.g., `Ghost` story if `ghost` was added)
3. Update `AllVariants` story to include new variant combinations
4. Update `argTypes` to reflect new prop options (new union values, new props)
5. **Preserve all custom developer stories** — never remove stories that don't correspond to a Figma variant
6. Leave `parityReport.score` at old value — Step 2h will update it

**TypeScript validation gate** — run before proceeding:
```bash
npx tsc --noEmit 2>&1 | grep -E "\.stories\."
```
- Empty output → proceed
- Errors present → fix import paths or type errors; errors are blocking

---

### Step 2h — Parity + Lint Loop

Run lint: `<commands.lint> -- <paths.components>/<Name>/`

Then run the parity loop:

<!-- shared: _shared/parity-loop.md -->

The parity-loop fragment already handles library-behavior noise and adjusted scoring.

---

### Step 2i — Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Update `<registry.path>` for this component:
```json
{
  "lastSyncedAt": "<current ISO timestamp>",
  "parityScore": "<new score from Step 2h>",
  "syncedBy": "pull-components"
}
```

Preserve all other existing registry fields (`figmaComponentName`, `codePath`, `figmaNodeId`, `libraryBase`, `status`, `children`, `parent`, etc.). Only update the three fields above.

Stage and commit all modified files:
- `<paths.components>/<Name>/<Name>.tsx`
- `<paths.components>/<Name>/<Name>.stories.tsx`
- CSS file if applicable (`.module.css` or `.css`)
- `<paths.tokensCSS>` and `<paths.tokensBuildScript>` if token coverage required additions
- `<registry.path>`

Commit message: `feat: pull <Name> component updates from Figma`

---

## Step 3 — [LLM] Summary Report

Print a consolidated report:

```
Pull Components Summary
═══════════════════════════════════════

                    Previous    New     Delta
Button                  85      91      +6
Card                    88      92      +4
Tag                     78      83      +5
───────────────────────────────────────
Average                 84      89      +5

Commits: 3 (one per component)
Total files modified: 9
```

If any components were skipped (paradigm shift, already in sync), list them with the reason.
If any components failed, list them with error details.

---

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Component directory not found | Skip with warning; continue with others |
| `--all` but registry is empty | Stop: "No components registered. Use /design add-component first." |
| Paradigm shift detected (Step 2b) | Skip with warning; recommend `/design add-component` |
| Delta is empty (Step 2d) | Update `lastSyncedAt` only; report "already in sync" |
| Subagent fails for one component | Log error, continue with remaining components |
| All subagents fail | Report all errors; no summary |
