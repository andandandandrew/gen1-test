# Workflow: add-component

## Subagent Mode

This workflow can be invoked as a subagent by `init-figma-design-system` or other orchestrators.

When invoked as a subagent, the prompt context will include a JSON block:
```json
{
  "componentName": "Button",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true,
  "figmaNodeId": "<nodeId or null>",
  "componentKey": "<componentKey or null>",
  "tokenValues": "<token values object or null>"
}
```

- Read `configPath` to populate all `<paths.*>`, `<parity.*>`, and `<commands.*>` values.
- If `figmaNodeId` and `componentKey` are provided (non-null), skip `figma_search_components` in Step 1 and use these values directly. See `_shared/component-resolution.md` for details.
- If `tokenValues` is provided (non-null), skip `figma_get_token_values()` in Step 2 and use the provided values. See `_shared/token-value-fetch.md` for details.
- `autoAccept: true` → skip Step 9 (the approval gate) and go directly to Step 10.
- `autoAccept: false` or absent → normal interactive mode; stop at Step 9 as usual.

**Return payload** — when running as a subagent, print this JSON block at the very end:
```json
{
  "componentName": "<ComponentName>",
  "parityScore": 94,
  "filesWritten": [
    "<paths.components>/ComponentName/ComponentName.tsx",
    "<paths.components>/ComponentName/ComponentName.stories.tsx",
    "<paths.components>/ComponentName/index.ts"
  ],
  "registryDiff": { "added": ["ComponentName"] },
  "commitHash": "<sha from git>"
}
```

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — Environment detection + Figma Console MCP + connection
[ ] Step 1 — Locate component (fresh nodeId)
[ ] Step 2 — Gather full component context (+ child detection)
[ ] Step 3 — Verify token coverage
[ ] Step 4 — Write ComponentName.tsx (+ child .tsx files if family)
[ ] Step 5 — Write ComponentName.stories.tsx (+ child .stories.tsx files if family)
[ ] Step 6 — Write index.ts barrel
[ ] Step 7 — Lint check
[ ] Step 8 — Parity + accessibility loop
[ ] Step 9 — STOP: present to user
[ ] Step 10 — (After approval) Update registry + commit
[ ] Step 10b — Code Connect (if enabled)
```

---

## Step 0 — Environment Detection + Figma Preflight

<!-- shared: _shared/environment-mode-detection.md -->
<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design add-component <ComponentName>` -->

After mode detection, the resolved `ENV_MODE`, `EFFECTIVE_CONFIG`, and feature flags (`HAS_REGISTRY`, `HAS_TOKENS`, `HAS_LINT`, `HAS_COMPONENT_DOCS`, `WRITE_REGISTRY`, `WRITE_CODEBASE_JSON`) are available to all subsequent steps.

**All subsequent references to config values (e.g., `config.styling.approach`, `<paths.components>`) resolve through `EFFECTIVE_CONFIG`, not by direct file read.**

---

## Step 1 — Locate Component (Session-Fresh NodeId)

<!-- shared: _shared/component-resolution.md -->

```
figma_search_components(query: "<ComponentName>")
```

**Critical:** NodeIds are session-specific — they become stale across conversations. Never reuse nodeIds from memory, `progress.md`, or previous sessions. Always search fresh.

Record the nodeId and componentKey from the result.

---

## Step 2 — Gather Full Component Context (+ Child Detection)

<!-- shared: _shared/tool-routing.md -->

Run ALL FIVE in parallel before writing any code:

```
mcp__claude_ai_Figma__get_design_context(nodeId, fileKey)
  → structural scaffold: reference code, screenshot, prop hints
  → Use for component shape and JSX hierarchy; do NOT trust its token values or layout measurements

figma_get_component_for_development(nodeId)
  → AUTHORITATIVE: visual spec, layout, fills with boundVariables, typography

figma_get_component_details(componentKey)
  → AUTHORITATIVE: property schema, variant groups, instance swap targets, defaults

<!-- shared: _shared/token-value-fetch.md -->
figma_get_token_values()
  → all token values by collection and mode

figma_take_screenshot(nodeId)
  → Figma reference image — save for visual comparison in Step 8
```

**Screenshot verification:** After the parallel calls complete, verify that `figma_take_screenshot` returned an image. If it did not return a usable image:
1. Call `figma_take_screenshot(nodeId)` again synchronously
2. If it fails a second time, proceed but add a `"screenshot-missing"` entry to the parityReport discrepancies array:
   ```json
   {
     "property": "figma-screenshot",
     "severity": "warning",
     "description": "Figma screenshot could not be captured after 2 attempts. Visual parity comparison may be incomplete.",
     "reason": "figma_take_screenshot returned no image"
   }
   ```

**Synthesize using the hybrid strategy from tool-routing.md:** use `get_design_context` output as the structural starting point (component shape, prop names, sub-component decomposition), then override all token references, layout values, and prop definitions with the authoritative figma-console data.

If `get_design_context` is unavailable or errors, proceed with the figma-console data alone — do not block the workflow.

### Child Detection

After gathering context, inspect `figma_get_component_details` and `figma_get_component_for_development` results for nested sub-components (e.g. a Menu that contains MenuItem instances, or a Select that contains SelectOption).

**If sub-components are detected:**

First, distinguish between **peer dependencies** (separate DS components like Button, Tag) and **child sub-components** (tightly coupled children like MenuItem within Menu that share the parent's folder).

**Peer dependencies** (component exists or should exist as a standalone DS component):
- Check the component registry for existing peers: if a peer exists with `status: "synced"`, import it from the DS (e.g., `import { Button } from '@ds/components/Button'`) — do not generate an inline replacement
- **During init (subagent mode):** If `generatedSiblings` is provided in the subagent context, check the registry for each sibling. If found with `status: "synced"`, import it directly — do NOT prompt the user. This is the expected path during dependency-ordered init.
- **During init (subagent mode):** If a dependency listed in `dependencyMap` is NOT found in the registry (unexpected — indicates a generation failure), log a warning and fall back to inline HTML. Do NOT prompt the user (autoAccept mode).
- **Outside init (interactive mode):** If a peer does not exist in the registry, flag it to the user: "Peer component `<PeerName>` not found in registry. Generate it first with `/design add-component <PeerName>`, or proceed with inline HTML?"

**Child sub-components** (tightly coupled to parent — e.g., MenuItem, SelectOption):
- Search via `figma_search_components(query: "<ChildName>")` and run the same parallel Step 2 gather for each child
- The parent and all children share one `codePath` (same folder: `<paths.components>/<ParentName>/`)
- Note all child names and their nodeIds — they'll need their own `.tsx`, `.stories.tsx`, and registry entries

**If no sub-components exist:** proceed as a solo component.

Synthesize and document before writing code:

- **File path:** `<paths.components>/<ComponentName>/<ComponentName>.tsx`
- **Props interface:** derived from Figma property schema:
  - Boolean properties → optional prop (`?prop: boolean`)
  - Instance swap properties → `<config.icons.iconType> | ReactNode`
    (Read `config.icons.iconType` from `<configPath>`. If blank or absent, use `ReactNode`.)
    If `config.icons.importPath` is set, add the icon type import at the top of the component file.
    Example (lucide-react): `import type { LucideIcon } from 'lucide-react';`
  - Text properties → `string`
  - Variant properties → TypeScript union (`'primary' | 'secondary' | 'ghost'`)
- **Variant matrix:** list all combinations and which CSS classes / CSS rules each drives
- **States:** map to CSS pseudo-classes (`hover:`, `focus-visible:`, `disabled:`) — do NOT create a `state` prop
- **Token mapping:** for every color, radius, spacing, and typography value in the spec:
  - `tailwind-v4`: identify the corresponding Tailwind utility from the Token Class Reference below
  - `css-modules` / `vanilla-css`: identify the CSS custom property from `design-tokens.css` `:root` block (e.g. `var(--color-base-bg-surface-1)`)
- **Children / slots:** note if the component accepts arbitrary children or named slots
- **Styling approach:** Read `config.styling.approach` from `<configPath>` (fallback: `tailwind-v4`). Note:
  - `tailwind-v4`: only `ComponentName.tsx` — utilities in JSX
  - `css-modules`: also write `ComponentName.module.css` in Step 4b
  - `vanilla-css`: also write `ComponentName.css` in Step 4b
- **Conditional class util:** Read `config.styling.conditionalClassUtil` — use this import for class composition in all approaches (e.g. `import clsx from 'clsx'`)
- **Component library:** Resolve library for this component:
  1. Check `registry[componentName].libraryBase` (if registry exists and has an entry)
  2. Fall back to `config.componentLibrary.base`
  3. Fall back to `"none"`
  - If resolved to `"base-ui"`: import from `@base-ui/react/<primitive>`, use Base UI data attributes for state styling, follow wrapper authoring rules in `_shared/component-authoring-rules.md`
  - If resolved to `"none"`: generate scratch HTML (existing behavior)

---

## Step 3 — Verify Token Coverage

**If `HAS_TOKENS` is `false`:** Skip this step. Print: "Token verification skipped (no token system detected). Component will use default Tailwind utilities or hardcoded values from Figma spec." Proceed to Step 4.

**Otherwise:** Read `EFFECTIVE_CONFIG.styling.approach` (fallback: `tailwind-v4`). Verification differs by approach:

**tailwind-v4:**
1. Read `<paths.tokensCSS>` to get the `@theme` token set. If `<paths.effectsTokensCSS>` exists, also read it and merge its `@theme` entries. Together these cover all Tailwind utility tokens.
2. Check every token needed by the component is present in the merged `@theme` set.
3. If a token is missing, update `<paths.tokensBuildScript>` to emit it and run `<commands.tokensBuild>` (or add to `effects-tokens.css` for effect tokens).
4. Prefer short component-scoped aliases (e.g. `bg-btn-primary`) over arbitrary vars (`bg-[var(--color-component-...)]`).

**css-modules / vanilla-css:**
1. Read `<paths.tokensCSS>` to get the `:root` block. These are the available CSS custom properties.
2. Check every color, spacing, radius, and typography value needed by the component has a corresponding `--variable-name` in `:root`.
3. If a custom property is missing, update `<paths.tokensBuildScript>` to emit it and run `<commands.tokensBuild>`.
4. No `@theme` check needed — CSS modules and vanilla CSS consume tokens directly via `var(--token-name)` in the stylesheet, not as Tailwind utilities.

**If `PLATFORM_INCLUDES_NATIVE`:**
1. Check `<paths.tokensNative>` exists (default: `src/design-system/tokens/build/native/design-tokens.ts`). If missing, run `<commands.tokensBuild> --targets=native` (or `npm run tokens:build:native`).
2. Verify `ThemeProvider.tsx` exists at `src/design-system/tokens/native/ThemeProvider.tsx`.
3. If either is missing → **STOP** with error: "Native token output not found. Run `npm run tokens:build:native` first."
4. No CSS token check needed — native components consume tokens via `useTheme()` hook and direct imports from `design-tokens.ts`.

---

## Step 4 — Write `ComponentName.tsx`

```tsx
<component.autoGeneratedHeader> (append: "from Figma node <nodeId>.")
```

Requirements:
- TypeScript interfaces matching Figma property schema (from Step 2)
<!-- profile: platform+styling -->

### Library Branching

<!-- shared-if: RESOLVED_LIBRARY === "base-ui" : _shared/library-wrapper-rules-base-ui.md -->
<!-- shared-if: RESOLVED_LIBRARY === "shadcn-ui" : _shared/library-wrapper-rules-shadcn.md -->

**If `componentLibrary` resolves to `"base-ui"`:**

1. Map Figma component name to Base UI primitive: Button → `button`, Input → `input`, Select → `select`, Dialog → `dialog`, etc.
2. If no Base UI primitive matches, fall back to scratch HTML and log a warning.
3. Follow the wrapper authoring rules from the loaded fragment above.

**If `componentLibrary` resolves to `"shadcn-ui"`:**

1. Check shadcn source exists at `<componentLibrary.shadcnSourceDir>/<name>.tsx` (lowercased). If not → **STOP** with error: "Run `npx shadcn@latest add <name>` first."
2. Verify bridge CSS exists at `<paths.shadcnBridgeCSS>`. If not → **STOP** with error: "Token bridge not found. Run `/design validate` to check setup."
3. Import from shadcn source dir; use `cn()` for class merging; pass DS token overrides via `cn()`.
4. No CSS file written (Tailwind-only). Step 3 token coverage: verify bridge file maps all needed shadcn vars.
5. Follow the wrapper authoring rules from the loaded fragment above.

**If `componentLibrary` resolves to `"none"` (default):**

Generate scratch HTML using the existing behavior — raw HTML element as root, standard CSS pseudo-classes for states.

### Native Platform Branching

Token access patterns, element mapping, and styling rules for native are provided by the loaded profile (see `<!-- profile: platform+styling -->` above).

**If `NATIVE_ONLY`:**

1. Write `ComponentName.tsx` using RN primitives (plain `.tsx` — the `.native.tsx` suffix is only needed for dual-platform Metro disambiguation)
2. Follow token access and styling rules from the native profile
3. Map all HTML elements to RN equivalents using the element mapping from the native profile
4. Skip Step 4b (no CSS file for native)

**If `DUAL_PLATFORM`:**

<!-- shared: _shared/shared-component-types.md -->

1. Write `ComponentName.types.ts` with shared variant types (see shared-component-types fragment)
2. Write `ComponentName.tsx` (web) importing from `./ComponentName.types` — follow the web profile
3. Write `ComponentName.native.tsx` (native) importing from `./ComponentName.types` — follow the native profile
4. Map all HTML elements to RN equivalents using the element mapping from the native profile
5. Skip Step 4b (no CSS file for native)
6. Update barrel `index.ts` to re-export types from `.types.ts`

### Step 4b — Write CSS file (css-modules and vanilla-css only)

**If `config.styling.approach === "tailwind-v4"`:** skip this step.

**If `config.styling.approach === "css-modules"`:**

Write `<paths.components>/<ComponentName>/<ComponentName>.module.css`:

```css
/* Generated from Figma. */

/* @layer components { */   /* ← wrap entire file if config.styling.layerOrganization: true */

.root {
  /* base styles — token references via var(--color-*), var(--spacing-*), etc. */
  background-color: var(--color-base-bg-surface-1);
  color: var(--color-base-content-default);
  /* ... */

  /* pseudo-classes inline with & if config.styling.selectorNesting: true */
  &:hover { background-color: var(--color-base-bg-surface-2); }
  &:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
  &:disabled { background-color: var(--color-component-disabled-bg); color: var(--color-content-disabled); }
}

/* variant classes — one rule per variant value */
.variant-primary { /* ... */ }
.variant-secondary { /* ... */ }

/* size classes if applicable */
.size-sm { /* ... */ }
.size-md { /* ... */ }

/* } */ /* ← close @layer if used */
```

Rules:
- Class names: flat by default (`root`, `label`, `icon`, `variant-primary`); BEM if `config.styling.classNaming === "BEM"` (`button__label`, `button--primary`)
- Nesting: use `&` if `config.styling.selectorNesting: true`, else write separate rules
- Layer: wrap in `@layer components { }` if `config.styling.layerOrganization: true`
- No Tailwind utilities — pure CSS with token `var()` references only

**If `config.styling.approach === "vanilla-css"`:**

Write `<paths.components>/<ComponentName>/<ComponentName>.css`:

Same rules as CSS Modules above, except:
- File name is `ComponentName.css` (not `.module.css`)
- ALL class names must be prefixed with the lowercased component name: `.button-root`, `.button-variant-primary`, `.button-size-md`
- BEM variant: `.button__label`, `.button--primary`
- Import in `.tsx` as: `import './<ComponentName>.css'` (side-effect import, no `styles` object)

---

## Step 5 — Write `ComponentName.stories.tsx`

```
<component.autoGeneratedHeader>
```

**If `HAS_COMPONENT_DOCS` is `true` — import the shared docs page (never inline it):**
```tsx
import { ComponentDocs } from '<paths.componentDocsImport>';
```

**If `HAS_COMPONENT_DOCS` is `false` (standalone/interactive):** Omit the `ComponentDocs` import and the `docs: { page: ComponentDocs }` parameter. The `parityReport` and `design` parameters still apply.

**Required exports:**
```tsx
const parityReport = {
  score: 0,           // ← replace after Step 8
  checkedAt: '',      // ← replace with ISO timestamp after Step 8
  figmaNodeId: '<nodeId>',
  notes: '',          // ← populate after Step 8 with accessibility decisions, token choices, known limitations
  discrepancies: [],  // ← replace with full array after Step 8
  propsComparison: [], // ← populate in Step 8 (Figma props ↔ code props diff)
  tokenAudit: [],      // ← populate in Step 8 (Tailwind class → token coverage)
};

const meta: Meta<typeof ComponentName> = {
  title: 'Components/ComponentName',
  component: ComponentName,
  tags: ['autodocs'],
  parameters: {
    parityReport,
    ...(HAS_COMPONENT_DOCS ? { docs: { page: ComponentDocs } } : {}),
    design: {
      type: 'figma',
      url: '<figma.fileUrl>?node-id=<nodeId>',
    },
  },
};
export default meta;
```

**Minimum story coverage** (`<component.storiesMinimumCoverage>`):
- `Default` — baseline render
- `AllVariants` — grid or args table showing every variant combination
- `Disabled` — disabled state
- Plus any notable interactive or edge-case states from the Figma spec

**If `NATIVE_ONLY` or `DUAL_PLATFORM` — native stories adjustments:**

The Storybook import depends on the review surface:
- **Web review surface (default — RN-web via Vite alias):** use `@storybook/react` (the standard web Storybook package, which is installed and serves RN components through `react-native-web`)
- **Native Storybook runner (only if explicitly configured):** use `@storybook/react-native`

Since the default review surface is web (per project convention), always use `@storybook/react` unless a native Storybook runner is explicitly configured:
```tsx
import type { Meta, StoryObj } from '@storybook/react';
```

- Skip `ComponentDocs` import (not available for RN Storybook)
- Skip `tags: ['autodocs']` (no autodocs in RN Storybook)
- Skip `parameters.docs` object
- Keep `parameters.parityReport` and `parameters.design` (Figma link)
- The `parityReport` structure is identical — `tokenAudit` uses native token paths (see parity-loop.md)
- Minimum story coverage same as web: Default, AllVariants, Disabled
- Icon stubs use `<View style={{ width: size, height: size, borderRadius: size/2, backgroundColor: color }} />` instead of lucide SVG

**When `NATIVE_USES_CLASSNAMES` (UniWind):**
- Native stories follow the same structure as StyleSheet stories (same variant coverage)
- Dark mode story: use `Uniwind.setTheme('dark')` decorator instead of ThemeProvider wrapper
- Add a `CustomClassName` story that passes a custom `className` prop to verify class merging:
  ```tsx
  export const CustomClassName: Story = {
    args: {
      label: 'Custom styled',
      className: 'border-2 border-status-danger-500',
    },
  };
  ```
- Token audit in parity loop should confirm all classes reference theme tokens, not arbitrary values

**Navigation context in stories:**
If `platform.navigation` is set in config, include a usage example comment in native stories showing how the component integrates with the detected navigation library (see `_shared/rn-element-mapping.md` § Navigation-Aware Patterns). This applies only to interactive components (buttons, links, list items) — skip for presentational-only components (badges, avatars, dividers).

**TypeScript validation gate** — run before proceeding:
```bash
npx tsc --noEmit 2>&1 | grep -E "\.stories\."
```
- Empty output → proceed
- Errors present → fix import paths or type errors; **errors are blocking**

---

## Step 6 — Write `index.ts` Barrel

**Solo component:**
```ts
export { ComponentName } from './ComponentName';
export type { ComponentNameProps } from './ComponentName';
```

**Component family (parent + children):**
```ts
export { ParentName } from './ParentName';
export type { ParentNameProps } from './ParentName';
export { ChildName } from './ChildName';
export type { ChildNameProps } from './ChildName';
// ... repeat for each child
```

---

## Step 7 — Lint Check

**If `HAS_LINT` is `false`:** Skip lint. Print: "Lint skipped (no lint command configured). Run your project's linter manually." Proceed to Step 8.

**Otherwise:**
```bash
<commands.lint> -- <paths.components>/ComponentName/
```

- **Errors are blocking** — fix all before proceeding. Re-run lint after fixes to confirm clean.
- Warnings are acceptable and do not block.

---

## Step 8 — Parity + Accessibility Loop

**Skip-parity check:** If the subagent context includes `"skipParity": true`, do NOT run the parity loop. Instead:

1. Update the `parityReport` const in `ComponentName.stories.tsx` with:
```ts
const parityReport = {
  score: null,
  skipped: true,
  skipReason: "Parity checks skipped during init (init.skipParity: true)",
  checkedAt: null,
  figmaNodeId: '<nodeId>',
  notes: 'Parity not checked. Run /design audit-component <ComponentName> to generate a parity report.',
  discrepancies: [],
  propsComparison: [],
  tokenAudit: [],
};
```
2. Set `parityScore: null` in the subagent return payload.
3. Proceed directly to Step 9.

---

**Normal mode (skipParity: false or absent):**

<!-- shared: _shared/parity-loop.md -->

---

## Step 9 — Conditional Approval Gate

**If `autoAccept: true` (subagent mode):** Skip this step. Proceed directly to Step 10.

**If `autoAccept: false` or not set (interactive mode):**

**Do not proceed to Step 10 without explicit user approval.**

Present:
1. Final parity score and badge color (🟢 ≥90 / 🟡 ≥70 / 🔴 <70)
2. Number of parity + accessibility iterations run
3. Any `human-intervention` discrepancies — list each with property, description, and reason
4. Accessibility findings resolved vs. any remaining
5. Files written:
   - `<paths.components>/ComponentName/ComponentName.tsx`
   - `<paths.components>/ComponentName/ComponentName.stories.tsx`
   - `<paths.components>/ComponentName/index.ts`

<!-- shared: _shared/approval-gate.md -->

---

## Step 10 — After Approval: Finalize + Commit

### Standalone / Interactive Mode (`WRITE_REGISTRY` is `false`)

Do NOT update any registry. Stage and commit only the component files:
```
<paths.components>/ComponentName/ComponentName.tsx
<paths.components>/ComponentName/ComponentName.stories.tsx
<paths.components>/ComponentName/index.ts
(+ CSS file if css-modules or vanilla-css)
```

If `WRITE_CODEBASE_JSON` is `true` (first standalone run), also stage `design-gen.codebase.json`.

Commit message: `feat: add <ComponentName> component from Figma`

Print: "Component created without registry tracking. To add full design system management, run `/design init`."

Skip to Step 10b.

### Full / Config-only Mode (`WRITE_REGISTRY` is `true`)

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   Read the current registry JSON (create the file if it doesn't exist with `{ "lastUpdated": "", "components": {} }`).

   **For a solo component:**
   ```json
   {
     "figmaComponentName": "<exact name from figma_search_components>",
     "codePath": "<paths.components>/ComponentName",
     "figmaNodeId": "<nodeId>",
     "lastSyncedAt": "<current ISO timestamp>",
     "parityScore": <final parity score>,
     "syncedBy": "add-component",
     "status": "synced"
   }
   ```

   **For a parent component with children:**
   ```json
   "ParentName": {
     "figmaComponentName": "<exact name>",
     "codePath": "<paths.components>/ParentName",
     "figmaNodeId": "<parentNodeId>",
     "lastSyncedAt": "<current ISO timestamp>",
     "parityScore": <parent final score>,
     "syncedBy": "add-component",
     "status": "synced",
     "children": ["ChildName", ...]
   },
   "ChildName": {
     "figmaComponentName": "<exact name from Figma>",
     "codePath": "<paths.components>/ParentName",
     "figmaNodeId": "<childNodeId>",
     "lastSyncedAt": "<same ISO timestamp as parent>",
     "parityScore": <child final score>,
     "syncedBy": "add-component",
     "status": "synced",
     "parent": "ParentName"
   }
   ```

   Update `lastUpdated` to the current ISO timestamp. Write the file back.

2. Stage and commit all files together. The CSS file (if any) is determined by `config.styling.approach`:

   **tailwind-v4 (solo component):**
   ```
   <paths.components>/ComponentName/ComponentName.tsx
   <paths.components>/ComponentName/ComponentName.stories.tsx
   <paths.components>/ComponentName/index.ts
   src/design-system/design-gen.registry.json
   ```

   **css-modules (solo component):**
   ```
   <paths.components>/ComponentName/ComponentName.tsx
   <paths.components>/ComponentName/ComponentName.module.css
   <paths.components>/ComponentName/ComponentName.stories.tsx
   <paths.components>/ComponentName/index.ts
   src/design-system/design-gen.registry.json
   ```

   **vanilla-css (solo component):**
   ```
   <paths.components>/ComponentName/ComponentName.tsx
   <paths.components>/ComponentName/ComponentName.css
   <paths.components>/ComponentName/ComponentName.stories.tsx
   <paths.components>/ComponentName/index.ts
   src/design-system/design-gen.registry.json
   ```

   For component families, include all parent + child `.tsx`, CSS (if any), `.stories.tsx`, and `index.ts` files in the same commit.

   Commit message: `feat: add <ComponentName> component from Figma`

---

## Step 10b — Code Connect (if enabled)

**If `WRITE_REGISTRY` is `false` (standalone/interactive):** Skip silently — Code Connect requires a full config.

**Otherwise:** Check `design-gen.config.json` for `codeConnect.enabled: true`.

**If enabled:** Read `.claude/skills/design/code-connect.md` and run Steps 2–7 for this component. Use the `nodeId` obtained in Step 1. Skip Step 1 (preference already set in config). Do not re-prompt the user.

**If disabled or key absent:** Skip silently.

---

## Error Handling

<!-- shared: _shared/error-table-common.md -->

---

# Token Class Reference

Quick lookup for writing components without re-fetching tokens:

```
Backgrounds:    bg-surface-1 (white)   bg-surface-2   bg-surface-3 (#F0F0F0)
                bg-input-bg (#F0F0F0)   bg-inverse-surface-1 (#0A0A0A)
Text:           text-content   text-content-subdued   text-content-muted
                text-input-label   text-input-message   text-input-error
                text-inverse-content
Border radius:  rounded-md (6px)   rounded-lg (8px)   rounded-xl (10px)
                rounded-2xl (12px)   rounded-[20px] (20px)   rounded-t-6xl (24px top)
                rounded-full (9999px)
Typography:     text-body-sm (12px)   text-body-md (14px)
                text-heading-sm   text-heading-lg
                font-semibold (600)   font-normal (400)
Spacing:        gap-1 (4px)   gap-2 (8px)   gap-3 (12px)   gap-5 (20px)
                px-3 (12px)   px-4 (16px)   px-6 (24px)
                pt-3 (12px)   pb-2 (8px)   py-2-5 (10px)

Disabled state: bg-disabled   text-content-disabled   border-stroke-disabled
                (design-system-wide: use base disabled palette; suppress hover with disabled:hover:bg-disabled)
```
