# Workflow: generate-docs

Generates a `.stories.tsx` file for a component that already has a `.tsx` implementation but no stories.

## Subagent Mode

This workflow can be invoked as a subagent for bulk documentation generation.

When invoked as a subagent, the prompt context will include:
```json
{
  "componentName": "Button",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- `autoAccept: true` → skip Step 10 (the approval gate) and go directly to Step 11.
- `autoAccept: false` or absent → normal interactive mode; stop at Step 10 as usual.

**Return payload** when running as a subagent:
```json
{
  "componentName": "<ComponentName>",
  "parityScore": 88,
  "fileWritten": "<paths.components>/ComponentName/ComponentName.stories.tsx",
  "commitHash": "<sha>"
}
```

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0  — Verify Figma Console MCP + connection
[ ] Step 1  — Verify component .tsx exists
[ ] Step 2  — Locate component in Figma (fresh nodeId)
[ ] Step 3  — Gather full context (4 parallel calls)
[ ] Step 4  — Read ComponentName.tsx → extract props interface
[ ] Step 5  — Build propsComparison (Figma ↔ code)
[ ] Step 6  — Build tokenAudit (Tailwind class scan)
[ ] Step 6b — Font loading audit
[ ] Step 7  — Run parity check
[ ] Step 8  — Write ComponentName.stories.tsx
[ ] Step 9  — Lint check
[ ] Step 10 — STOP: present to user
[ ] Step 11 — (After approval) Commit stories file + update registry
```

---

## Step 0 — Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design generate-docs <ComponentName>` -->

---

## Step 1 — Verify Component Exists

Check that `<paths.components>/<ComponentName>/<ComponentName>.tsx` exists.

If it does not exist, stop and print:
> `<ComponentName>.tsx` not found at `<paths.components>/<ComponentName>/`. Run `/design add-component <ComponentName>` first to create the implementation.

If a `.stories.tsx` already exists, warn the user:
> `<ComponentName>.stories.tsx` already exists. Use `/design update-docs <ComponentName>` to refresh it instead.

Then stop unless the user explicitly confirms they want to overwrite.

---

## Step 2 — Locate Component in Figma (Session-Fresh NodeId)

<!-- shared: _shared/component-resolution.md -->

```
figma_search_components(query: "<ComponentName>")
```

NodeIds are session-specific — never reuse from previous sessions. Record `nodeId` and `componentKey`.

---

## Step 3 — Gather Full Context

<!-- shared: _shared/tool-routing.md -->

Run ALL FIVE in parallel:

```
mcp__claude_ai_Figma__get_design_context(nodeId, fileKey)
  → structural scaffold: reference code, prop hints (do NOT trust token values)

figma_get_component_for_development(nodeId)
  → AUTHORITATIVE: visual spec, layout, fills, typography, auto-layout, variants

figma_get_component_details(componentKey)
  → AUTHORITATIVE: property schema, variant groups, instance swap targets

<!-- shared: _shared/token-value-fetch.md -->
figma_get_token_values()
  → all token values by collection and mode

figma_take_screenshot(nodeId)
  → Figma reference image for visual comparison
```

Use `get_design_context` for structural understanding; all token/layout values come from figma-console (authoritative). If `get_design_context` is unavailable, proceed without it.

---

## Step 4 — Read Component TSX

Read `<paths.components>/<ComponentName>/<ComponentName>.tsx` and extract:
- The props interface (all custom props and their types)
- All Tailwind classes used in the JSX
- The root HTML element type

---

## Step 5b — Analyze Dependencies

Scan all `import` statements in `<ComponentName>.tsx`. For each import:

- **Skip**: `react`, `react-dom`, `@types/*`
- **Categorize**:
  - Local path (`../` or `./`) importing a capitalized identifier → `component`
  - Local path importing a function starting with `use` → `hook`
  - Local path importing a lowercase identifier → `utility`
  - Any package from `node_modules` (no leading `./` or `../`) → `library`

Build a `dependencies: DependencyItem[]` array. For each entry:
- `name`: the primary imported symbol (or package name for libraries)
- `type`: one of `'component' | 'library' | 'hook' | 'utility'`
- `source`: the raw import path
- `symbols`: comma-separated list of imported names (omit if same as `name`)
- `description`: brief functional description (1 sentence)

---

## Step 5 — Build propsComparison

For each property in `figma_get_component_details` result, map to the code props interface:

| Status | Meaning |
|--------|---------|
| `matched` | Same name, same type mapping |
| `renamed` | Different name, same semantic purpose |
| `mapped-differently` | Figma variant maps to multiple code props or vice versa |
| `figma-only` | No code counterpart (Figma-only presentation detail) |
| `code-only` | Code prop with no Figma equivalent (e.g. `className`, `children`) |

Build the `propsComparison` array with shape:
```ts
{
  figmaProp: string;
  codeProp: string | null;
  figmaType: string;
  codeType?: string;
  status: 'matched' | 'renamed' | 'mapped-differently' | 'figma-only' | 'code-only';
  notes?: string;
}
```

---

## Step 6 — Build tokenAudit

Scan every Tailwind class in `<ComponentName>.tsx`. For each color, spacing, typography, and effect utility, check `<paths.tokensCSS>` (`@theme` block). If `<paths.effectsTokensCSS>` exists, also read it and merge its `@theme` entries into the token lookup — shadow/blur utilities (e.g. `shadow-card`, `blur-background-light`) will only be in that file's `@theme`, not in `design-tokens.css`.

| Status | Meaning |
|--------|---------|
| `token` | Class maps to a known `@theme` token; note the CSS var |
| `hardcoded` | Raw hex, arbitrary `[]` value, or Tailwind scale not in `@theme` |
| `not-applicable` | Layout/structural class (`flex`, `w-full`, etc.) — token tracking not meaningful |

Build the `tokenAudit` array with shape:
```ts
{
  element: string;
  property: string;
  value: string;
  token?: string;
  status: 'token' | 'hardcoded' | 'not-applicable';
  notes?: string;
}
```

---

## Step 6b — Font Loading Audit

Read `<paths.fontsCSS>` (`src/design-system/styles/fonts/fonts.css`).

**If the file does not exist:**
```ts
fontAudit = {
  status: 'missing',
  loadedFamilies: [],
  requiredFamilies: [],
  missingFamilies: [], // populated below
  message: 'fonts.css does not exist. Run /design sync-fonts.'
}
```
Set `missingFamilies` to all font families referenced by `.text-*` classes used by the component (see below).

**If the file exists:**
- Parse the `@import` URL (Google Fonts path) or `@font-face` `font-family` values (self-hosted path) to extract `loadedFamilies[]`.
- Scan `<ComponentName>.tsx` for `.text-*` class usage. Map each class to a font family via `src/design-system/styles/typography/web.css` (look up `font-family` property on each `.text-*` class — resolve the CSS var to a family name using `design-tokens.css`). Build `requiredFamilies[]` (deduplicated).
- `missingFamilies` = `requiredFamilies` minus `loadedFamilies`.
- If `missingFamilies.length === 0`: `status = 'ok'`.
- Else: `status = 'incomplete'`.

```ts
fontAudit = {
  status: 'ok' | 'incomplete' | 'missing',
  loadedFamilies: string[],
  requiredFamilies: string[],
  missingFamilies: string[],
  message: string,
}
```

**If `status !== 'ok'`**, note it as a discrepancy to be included in Step 7:
```ts
{
  property: 'font loading',
  severity: 'warning',
  note: `Font families [${missingFamilies.join(', ')}] used by component but not loaded in fonts.css. Run /design sync-fonts.`
}
```

---

## Step 7 — Run Parity Check

```
figma_check_design_parity(nodeId, codeSpec: <full ComponentName.tsx source>)
```

Record the parity score and discrepancies. Always include the CSS var limitation note:
```json
{
  "property": "color resolution",
  "severity": "info",
  "note": "CSS custom properties cannot be resolved to hex by the parity tool. Actual visual match is higher than reported score. Estimated adjusted score: <N>/100."
}
```

---

## Step 8 — Write ComponentName.stories.tsx

Config: !`cat src/design-system/design-gen.config.json`

Write `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx`:

```tsx
// Auto-generated by /design generate-docs — do not hand-edit the parityReport block.
import type { Meta, StoryObj } from '@storybook/react';
import { ComponentName } from './ComponentName';
import { ComponentDocs } from '<paths.componentDocsImport>';

const parityReport = {
  score: <score from Step 7>,
  checkedAt: '<ISO timestamp>',
  figmaNodeId: '<nodeId>',
  notes: '<summary of token choices, known limitations, accessibility notes>',
  discrepancies: [/* array from Step 7, including any font loading discrepancy from Step 6b */],
  propsComparison: [/* array from Step 5 */],
  tokenAudit: [/* array from Step 6 */],
  fontAudit: {/* object from Step 6b: { status, loadedFamilies, requiredFamilies, missingFamilies, message } */},
  dependencies: [/* array from Step 5b */],
};

const meta: Meta<typeof ComponentName> = {
  title: 'Components/ComponentName',
  component: ComponentName,
  tags: ['autodocs'],
  parameters: {
    parityReport,
    docs: { page: ComponentDocs },
    design: {
      type: 'figma',
      url: '<figma.fileUrl>?node-id=<nodeId>',
    },
  },
};
export default meta;

type Story = StoryObj<typeof ComponentName>;

export const Default: Story = {
  args: { /* default args */ },
};

export const AllVariants: Story = {
  // render all variant combinations
};
```

Include minimum story coverage (`<component.storiesMinimumCoverage>`):
- `Default` — baseline render
- `AllVariants` — grid or args table showing every variant combination
- `Disabled` — disabled state (if applicable)
- Plus notable interactive or edge-case states from the Figma spec

**TypeScript validation gate** — run before proceeding:
```bash
npx tsc --noEmit 2>&1 | grep -E "\.stories\."
```
- Empty output → proceed
- Errors present → fix import paths or type errors; **errors are blocking**

---

## Step 9 — Lint Check

```bash
<commands.lint> -- <paths.components>/ComponentName/ComponentName.stories.tsx
```

Errors are blocking — fix all before proceeding.

---

## Step 10 — STOP: Present to User

**Do not proceed to Step 11 without explicit user approval.**

Present:
1. Parity score and badge (🟢 ≥90 / 🟡 ≥70 / 🔴 <70)
2. Props comparison summary (counts by status)
3. Token audit summary (token vs hardcoded counts)
4. Any `human-intervention` discrepancies
5. File to be committed: `<paths.components>/ComponentName/ComponentName.stories.tsx`

<!-- shared: _shared/approval-gate.md -->

---

## Step 11 — After Approval: Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   Read the current registry (create if absent with `{ "lastUpdated": "", "components": {} }`).

   Write or update the entry for `<ComponentName>`:
   ```json
   {
     "figmaComponentName": "<exact name from figma_search_components>",
     "codePath": "<paths.components>/ComponentName",
     "figmaNodeId": "<nodeId>",
     "lastSyncedAt": "<current ISO timestamp>",
     "parityScore": <score from Step 7>,
     "syncedBy": "generate-docs",
     "status": "docs-only"
   }
   ```

   Update root `lastUpdated` to current ISO timestamp. Write the file back.

2. Stage and commit both files together:
   ```
   <paths.components>/ComponentName/ComponentName.stories.tsx
   src/design-system/design-gen.registry.json
   ```
   Commit message: `docs: add stories for <ComponentName>`

---

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Component `.tsx` not found | Stop: run `/design add-component` first |
| Stories file already exists | Warn; suggest `/design update-docs` instead |
| Figma component not found | Stop with error |
| Parity check fails | Log error; write stories with `score: null` |
