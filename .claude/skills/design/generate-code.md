# Workflow: generate-code

Creates a new React component from a text prompt. No Figma source required — this is generative, not sync.

**Direction:** Prompt → Code

## Subagent Mode

This workflow can be invoked as a subagent by orchestrators.

When invoked as a subagent, the prompt context will include a JSON block:
```json
{
  "componentName": "Card",
  "prompt": "A card with image, title, description, and action buttons",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- Read `configPath` to populate all `<paths.*>`, `<parity.*>`, and `<commands.*>` values.
- `autoAccept: true` → skip the interpretation confirmation in Step 1 AND the approval gate in Step 7.
- `autoAccept: false` or absent → normal interactive mode; confirm interpretation in Step 1 and stop at Step 7.

**Return payload** — when running as a subagent, print this JSON block at the very end:
```json
{
  "componentName": "<ComponentName>",
  "source": "code",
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
[ ] Step 0 — [SCRIPT] Read config + scan existing assets
[ ] Step 1 — [LLM]    Interpret prompt
[ ] Step 2 — [LLM]    Design component API
[ ] Step 3 — [SCRIPT] Write ComponentName.tsx
[ ] Step 4 — [SCRIPT] Write ComponentName.stories.tsx
[ ] Step 5 — [SCRIPT] Write index.ts barrel
[ ] Step 6 — [LLM]    Validation + iteration loop (max 3)
[ ] Step 7 — [LLM]    STOP: present to user
[ ] Step 8 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Read Config + Scan Existing Assets

1. Read `src/design-system/design-gen.config.json` (or `configPath` if subagent). If missing, use defaults:
   - `styling.approach`: `vanilla-css`
   - `paths.components`: `src/design-system/components`
   - `paths.tokensCSS`: `src/design-system/tokens/build/css/design-tokens.css`
   - `parity.maxIterations`: `3`

2. Read `<paths.tokensCSS>` to know available design tokens.

3. Scan `<paths.components>` for existing components that could be composed:
   ```
   Glob: <paths.components>/*/index.ts
   ```

---

## Step 1 — [LLM] Interpret Prompt

Parse the user's text description into a structured interpretation:

1. **Component name** — PascalCase name derived from the prompt
2. **Root HTML element** — the semantic element for this component (`button`, `div`, `article`, `nav`, `dialog`, etc.)
3. **Sub-elements** — list of child elements with their HTML semantics
4. **Props API sketch** — custom props beyond native HTML attrs:
   - Variant props (string unions): e.g. `appearance: 'primary' | 'secondary'`
   - Boolean props: e.g. `dismissable?: boolean`
   - Content props: e.g. `title: string`, `children: ReactNode`
   - Slot props: e.g. `icon?: ReactNode`
5. **Variants** — enumerable variant combinations (size, appearance, etc.)
6. **States** — interaction states mapped to CSS pseudo-classes (hover, focus-visible, disabled)
7. **Token mapping plan** — which design tokens to use for colors, spacing, typography
8. **Composition plan** — any existing components to import and use

### Interpretation Confirmation

**If `autoAccept: true`:** Skip confirmation, proceed directly to Step 2.

**If interactive mode (default):** Present the interpretation summary and wait for user confirmation:

```
Component: <Name>
Root element: <element>

Sub-elements:
  - <element 1> (<HTML tag>)
  - <element 2> (<HTML tag>)

Props API:
  - <prop>: <type> (default: <value>)
  - ...

Variants:
  - <prop>: <value1> | <value2> | ...

Tokens: <which tokens will be used>
Composing: <existing components or "none">

Proceed? (approve / adjust)
```

Wait for user approval before continuing. If the user provides adjustments, incorporate them and re-present.

---

## Step 2 — [LLM] Design Component API

Finalize the complete component API before writing code:

1. **Props interface** — extending the correct native HTML element attributes:
   ```ts
   export interface <Name>Props extends React.<Element>HTMLAttributes<HTML<Element>Element> {
     // only custom presentation props
   }
   ```

2. **Variant types** — TypeScript union types for each variant prop

3. **Token mapping** — for every visual property, identify the exact token:
   - `tailwind-v4`: Tailwind utility class from `@theme` tokens
   - `css-modules` / `vanilla-css`: CSS custom property `var(--token-name)` from `:root`

4. **Composition imports** — which existing components to import

5. **CSS file plan** (css-modules / vanilla-css only):
   - Class names following naming convention from config
   - Token references for each rule

---

## Step 3 — [SCRIPT] Write ComponentName.tsx

Check for name collision first:
```
Glob: <paths.components>/<ComponentName>/<ComponentName>.tsx
```

If the file exists, stop and ask the user:
> Component `<ComponentName>` already exists in code. Choose: **overwrite**, **rename**, or **abort**.

Wait for response. In `autoAccept` mode, overwrite.

### Write the component file

```tsx
<component.autoGeneratedHeader> (append: "from text prompt.")
```

<!-- profile: platform+styling -->

Follow all component authoring rules from the loaded profile. Key requirements:
- Props interface extends correct native HTML element type
- `React.forwardRef` with `displayName`
- `...rest` spread on root element
- `className` destructured and appended last
- DS defaults before `{...rest}`
- All visual values use design tokens (no hardcoded hex/px)
- Styling approach matches `config.styling.approach`

### Library Branching (generate-code)

Resolve library: `registry[componentName].libraryBase` → `config.componentLibrary.base` → `"none"`.

<!-- shared-if: RESOLVED_LIBRARY === "base-ui" : _shared/library-wrapper-rules-base-ui.md -->
<!-- shared-if: RESOLVED_LIBRARY === "shadcn-ui" : _shared/library-wrapper-rules-shadcn.md -->

**If resolved to `"shadcn-ui"`:**
1. Check shadcn source exists at `<componentLibrary.shadcnSourceDir>/<name>.tsx`. If not → error: "Run `npx shadcn@latest add <name>` first."
2. Verify bridge CSS at `<paths.shadcnBridgeCSS>`. If not → error with instructions.
3. Import from shadcn source dir; use `cn()` for class merging; no CSS file written.

### Native Platform Branching (generate-code)

Token access patterns, element mapping, and styling rules for native are provided by the loaded profile (see `<!-- profile: platform+styling -->` above).

**If `NATIVE_ONLY`:**

1. Write `ComponentName.tsx` using RN primitives (plain `.tsx` — the `.native.tsx` suffix is only needed for dual-platform Metro disambiguation)
2. Follow token access and styling rules from the native profile
3. Map prompt-described elements to RN equivalents using the element mapping from the native profile
4. Skip Step 3b (no CSS file for native)

**If `DUAL_PLATFORM`:**

<!-- shared: _shared/shared-component-types.md -->

1. Write `ComponentName.types.ts` with shared variant types
2. Write `ComponentName.tsx` (web) importing from `./ComponentName.types` — follow the web profile
3. Write `ComponentName.native.tsx` (native) importing from `./ComponentName.types` — follow the native profile

### Step 3b — Write CSS file (css-modules and vanilla-css only)

**If `config.styling.approach === "tailwind-v4"`:** skip this step.

**If `config.styling.approach === "css-modules"`:**
Write `<paths.components>/<ComponentName>/<ComponentName>.module.css`:
- Import in `.tsx` as: `import styles from './<ComponentName>.module.css'`
- Class naming per `config.styling.classNaming` (flat or BEM)
- Nesting per `config.styling.selectorNesting`
- Layer wrapping per `config.styling.layerOrganization`
- All values via `var(--token-name)` — no hardcoded hex/px

**If `config.styling.approach === "vanilla-css"`:**
Write `<paths.components>/<ComponentName>/<ComponentName>.css`:
- Import in `.tsx` as: `import './<ComponentName>.css'`
- All class names prefixed with lowercased component name
- Same token/nesting/layer rules as CSS Modules

---

## Step 4 — [SCRIPT] Write ComponentName.stories.tsx

```tsx
// Auto-generated by /design generate-code — no Figma source.
import type { Meta, StoryObj } from '@storybook/react';
import { ComponentName } from './ComponentName';
import { ComponentDocs } from '<paths.componentDocsImport>';

const parityReport = {
  score: null,
  checkedAt: '<ISO timestamp>',
  figmaNodeId: null,
  notes: 'Generated from text prompt — no Figma source. Run /design push-components <ComponentName> to create Figma component.',
  discrepancies: [],
  propsComparison: [],
  tokenAudit: [],
};

const meta: Meta<typeof ComponentName> = {
  title: 'Components/ComponentName',
  component: ComponentName,
  tags: ['autodocs'],
  parameters: {
    parityReport,
    docs: { page: ComponentDocs },
  },
};
export default meta;

type Story = StoryObj<typeof ComponentName>;

export const Default: Story = {
  args: { /* sensible defaults */ },
};

export const AllVariants: Story = {
  render: () => (
    // Grid or stack showing every variant combination
  ),
};

export const Disabled: Story = {
  args: { disabled: true },
};
```

Requirements:
- `tags: ['autodocs']` in meta — required
- `const parityReport` — plain const, never exported
- `parameters.docs.page: ComponentDocs` — import from config path
- No `decorators` array in meta
- No `parameters.design` block (no Figma source)
- Minimum coverage: `Default`, `AllVariants`, `Disabled` (from `<component.storiesMinimumCoverage>`)
- Plus any notable states implied by the prompt

**If `NATIVE_ONLY` or `DUAL_PLATFORM` — native stories adjustments:**

The Storybook import depends on the review surface:
- **Web review surface (default — RN-web via Vite alias):** use `@storybook/react`
- **Native Storybook runner (only if explicitly configured):** use `@storybook/react-native`

Since the default review surface is web, always use `@storybook/react` unless a native Storybook runner is explicitly configured:
```tsx
import type { Meta, StoryObj } from '@storybook/react';
```

- Skip `ComponentDocs` import (not available for RN Storybook)
- Skip `tags: ['autodocs']` (no autodocs in RN Storybook)
- Skip `parameters.docs` object
- Keep `parameters.parityReport`
- No `parameters.design` block (no Figma source, same as web generate-code)
- Minimum story coverage same as web: Default, AllVariants, Disabled
- Icon stubs use `<View>` with borderRadius instead of lucide SVG

**When `NATIVE_USES_CLASSNAMES` (UniWind):**
- Stories import and render the component identically to StyleSheet path
- Styling verification focuses on `className` prop passing and variant coverage rather than StyleSheet inspection
- Dark mode story uses `Uniwind.setTheme('dark')` to switch themes instead of wrapping with ThemeProvider:
  ```tsx
  import { Uniwind } from 'uniwind';

  export const DarkMode: Story = {
    decorators: [
      (Story) => {
        Uniwind.setTheme('dark');
        return <Story />;
      },
    ],
  };
  ```
- Include a story that passes a custom `className` to verify class merging works

**TypeScript validation gate:**
```bash
npx tsc --noEmit 2>&1 | grep -E "\.stories\."
```
- Empty output → proceed
- Errors → fix; errors are blocking

---

## Step 5 — [SCRIPT] Write index.ts Barrel

```ts
export { ComponentName } from './ComponentName';
export type { ComponentNameProps } from './ComponentName';
```

---

## Step 6 — [LLM] Validation + Iteration Loop

Max `<parity.maxIterations>` iterations (default 3). No parity tool — validate against the prompt interpretation from Step 1 and code quality standards.

### On every iteration, run these checks in sequence:

**1. Lint check** [SCRIPT]:
```bash
<commands.lint> -- <paths.components>/ComponentName/
```
- [ ] No lint errors (warnings acceptable)
- If lint fails: auto-fix, re-run

**2. Token audit** [LLM] — scan all style values in the component file:

**If web target:** Scan `ComponentName.tsx`:
- [ ] Colors use design tokens (CSS vars / Tailwind theme classes), not raw hex
- [ ] Spacing uses token-based values where available
- [ ] Typography uses token-based values where available

**If native target:** Scan the native component file (`ComponentName.native.tsx` for dual-platform, `ComponentName.tsx` for native-only):
- [ ] All color values come from `useTheme()` — no hardcoded hex strings
- [ ] Spacing/size values come from `sizes.*` import — no magic numbers
- [ ] Typography values come from `typography.*` import
- [ ] `StyleSheet.create()` entries with hardcoded color/size values flagged as `hardcoded`

Produce `tokenAudit[]`:
  ```json
  { "element": "<name>", "property": "<style prop>", "value": "<class/var or token path>", "status": "token|hardcoded|not-applicable" }
  ```

**3. Accessibility audit** [LLM] (first iteration only):

**If web target:**
- [ ] Correct semantic HTML element for the interaction model
- [ ] All interactive elements reachable via keyboard (Tab, Enter, Space)
- [ ] `focus-visible:outline` present using `outline-focus` token
- [ ] `aria-*` attributes where interaction model implies them
- [ ] Sufficient color contrast using token values

**If native target:**
- [ ] Correct RN primitive for interaction model (Pressable for buttons, TextInput for inputs)
- [ ] `accessibilityRole` set on interactive elements
- [ ] `accessibilityLabel` for icon-only variants
- [ ] `accessibilityState={{ disabled }}` when disabled
- [ ] `hitSlop` minimum 8px on small touch targets
- [ ] Sufficient color contrast using token values
- [ ] Icon-only variants have `aria-label` or visually-hidden text

**4. Component authoring rules check** [LLM]:
- [ ] Props interface extends correct native HTML element type
- [ ] No replicated native attrs as explicit props
- [ ] `...rest` spread on root element, `className` destructured and appended last
- [ ] Design-system defaults placed before `{...rest}`
- [ ] `React.forwardRef` used with `displayName` set

**5. Prompt fidelity check** [LLM] — compare generated code against original prompt:
- [ ] All requested elements/features are implemented
- [ ] Props API covers the described variants/states
- [ ] Stories demonstrate all requested behaviors
- [ ] No extraneous features were added

### On failure:

Collect all issues into a `validationIssues[]` array:
```json
{
  "check": "lint|token|a11y|authoring|fidelity",
  "issue": "description of what's wrong",
  "fix": "what to change"
}
```

Apply fixes to affected files, then re-run the loop.

### Loop exit:

- **All checks pass** → exit, record `validationReport` with pass status. Update `tokenAudit` in stories file.
- **Issues remain after max iterations** → exit, record remaining issues with `"severity": "human-intervention"`. Present these to the user at the approval gate.

---

## Step 7 — STOP: Present to User

**If `autoAccept: true`:** Skip this step. Proceed directly to Step 8.

**If interactive mode:**

**Do not proceed to Step 8 without explicit user approval.**

Present:
1. Files written:
   - `<paths.components>/ComponentName/ComponentName.tsx`
   - `<paths.components>/ComponentName/ComponentName.stories.tsx` (+ CSS file if applicable)
   - `<paths.components>/ComponentName/index.ts`
2. Component API summary (props interface, variants, defaults)
3. Validation report:
   - Iterations run
   - Token audit summary (token vs hardcoded counts)
   - Accessibility findings
   - Any `human-intervention` issues remaining
4. Suggest follow-up:
   > To create this in Figma, run: `/design push-components <ComponentName>`

<!-- shared: _shared/approval-gate.md -->

---

## Step 8 — After Approval: Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   Read the current registry JSON (create if absent with `{ "lastUpdated": "", "components": {}, "tokens": {}, "styles": {} }`).

   Add entry for `<ComponentName>`:
   ```json
   {
     "figmaComponentName": null,
     "codePath": "<paths.components>/ComponentName",
     "figmaNodeId": null,
     "lastSyncedAt": "<current ISO timestamp>",
     "parityScore": null,
     "syncedBy": "generate-code",
     "status": "generated",
     "source": "code"
   }
   ```

   Update root `lastUpdated` to current ISO timestamp. Write the file back.

2. Stage and commit all files together. File list depends on `config.styling.approach`:

   **tailwind-v4:**
   ```
   <paths.components>/ComponentName/ComponentName.tsx
   <paths.components>/ComponentName/ComponentName.stories.tsx
   <paths.components>/ComponentName/index.ts
   src/design-system/design-gen.registry.json
   ```

   **css-modules:**
   ```
   <paths.components>/ComponentName/ComponentName.tsx
   <paths.components>/ComponentName/ComponentName.module.css
   <paths.components>/ComponentName/ComponentName.stories.tsx
   <paths.components>/ComponentName/index.ts
   src/design-system/design-gen.registry.json
   ```

   **vanilla-css:**
   ```
   <paths.components>/ComponentName/ComponentName.tsx
   <paths.components>/ComponentName/ComponentName.css
   <paths.components>/ComponentName/ComponentName.stories.tsx
   <paths.components>/ComponentName/index.ts
   src/design-system/design-gen.registry.json
   ```

   Commit message: `feat: generate <ComponentName> component from prompt`

---

## Error Handling

| Condition | Action |
|-----------|--------|
| Config not found | Use defaults: vanilla-css styling, standard paths |
| Component name already exists in code | Ask user: overwrite, rename, or abort (Step 3) |
| Lint fails after fix attempt | Present issues to user, continue if non-blocking |
| TypeScript errors in stories | Fix import paths or types; errors are blocking |
| Ambiguous prompt | Ask clarifying questions before Step 2 |
| No design tokens available | Warn; use sensible hardcoded values; note in output |
