# Workflow: component-namespacing

Governs two independent decisions for every component with subcomponents: **directory structure** and **export namespace**. These decisions are made once per project (during `init`) and saved to config. Subsequent `add-component` and `update-component` runs read from config automatically.

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 1 — Establish preference (skip if config present)
[ ] Step 2 — Config save prompt
[ ] Step 3 — Apply the convention
```

---

## When This Skill Runs

### During `init-figma-design-system`
This skill runs as **Phase 4.6**, before Phase 5 (component generation). The agent must establish a namespacing preference for the entire project before generating any components.

### During `add-component` or `update-component`
If `design-gen.config.json` has a `namespacing` key, apply it silently — do not prompt. If the key is absent, run the preference prompt below before generating the component, then offer to save.

### Invoked directly
`/design component-namespacing` — view or change the current preference.

---

## Step 1 — Establish Preference

**Skip this step if `design-gen.config.json` already has a `namespacing` key.**

Present the following options to the user. During `init`, frame this as a project-wide setting. During `add-component`, frame it as a per-run choice with an option to save.

### Directory Structure

> How should components with subcomponents be organized on disk?

| Option | Description | Example |
|---|---|---|
| **A — Flat** | Each component gets its own top-level directory | `components/Checkbox/`, `components/CheckboxInput/` |
| **B — Nested** | Child components live inside the parent directory | `components/Checkbox/CheckboxInput/` |
| **C — No preference** | Agent decides per component based on whether the child is independently published in Figma | Flat if Figma publishes it separately; nested otherwise |
| **D — Match codebase** | Agent inspects existing `<paths.components>/` structure and mirrors the dominant pattern | Reads existing dirs, infers flat or nested |

### Export Namespace

> How should child components be referenced in code?

| Option | Description | Import example |
|---|---|---|
| **1 — Flat** | Each component exported under its own name | `import { CheckboxInput } from '@ds/components'` |
| **2 — Dot-notation** | Child accessed via parent as a property | `import { Checkbox } from '@ds/components'` → `<Checkbox.Input />` |
| **3 — No preference** | Agent decides: dot-notation if nested, flat if flat | Follows directory structure decision |

These are independent. A user can choose flat directories with dot-notation exports, or nested directories with flat exports. All four combinations are valid.

---

## Step 2 — Config Save Prompt

After the user selects both options, ask:

> "Would you like to save this as your project default in `design-gen.config.json`? Future `add-component` and `update-component` runs will apply it automatically."

If yes, write to config (see Config Schema below).
If no, apply for this run only.

---

## Step 3 — Apply the Convention

### Option A — Flat directories

```
components/
  Checkbox/
    Checkbox.tsx
    Checkbox.module.css
    Checkbox.stories.tsx
    index.ts
  CheckboxInput/
    CheckboxInput.tsx
    CheckboxInput.module.css
    CheckboxInput.stories.tsx
    index.ts
```

### Option B — Nested directories

```
components/
  Checkbox/
    Checkbox.tsx
    Checkbox.module.css
    Checkbox.stories.tsx
    CheckboxInput/
      CheckboxInput.tsx
      CheckboxInput.module.css
      CheckboxInput.stories.tsx
      index.ts
    index.ts
```

### Export Namespace Option 1 — Flat exports

```ts
// components/Checkbox/index.ts
export { Checkbox } from './Checkbox';
export { CheckboxInput } from './CheckboxInput'; // or from './CheckboxInput/CheckboxInput'

// Usage
import { Checkbox, CheckboxInput } from '@ds/components';
```

### Export Namespace Option 2 — Dot-notation

```ts
// components/Checkbox/index.ts
import { Checkbox as _Checkbox } from './Checkbox';
import { CheckboxInput } from './CheckboxInput';

export const Checkbox = Object.assign(_Checkbox, {
  Input: CheckboxInput,
});

// Usage
import { Checkbox } from '@ds/components';
<Checkbox.Input />
```

---

## Option C — No Preference (Agent-Inferred)

Inspect `figma_get_design_system_kit` response for each component:
- If the child component appears as a **separately published component** in the kit → treat as flat (it has its own Figma identity)
- If the child is **internal structure** within the parent's component set → treat as nested

Apply the corresponding directory and export pattern automatically and note the decision in the generation log.

---

## Option D — Match Codebase

Before prompting, use `Glob` to scan `<paths.components>/` and detect the dominant structure:

```
Glob(pattern: "<paths.components>/**/*.tsx")
```

Analyze the returned paths:
- Paths with depth 3 from root (e.g. `components/Name/Name.tsx`) → **flat pattern** dominant
- Paths with depth 4+ (e.g. `components/Name/Child/Child.tsx`) → **nested pattern** dominant

Count each depth level. If flat paths outnumber nested paths (or are equal), default to A. If nested paths dominate, default to B.

Report finding to user: "Your codebase uses [flat/nested] structure. Applying that convention." Offer override.

---

## Storybook Implications

- **Flat components**: Independent `parityReport` const and Parity Badge per component story.
- **Nested / dot-notation**: Parent story is the primary story. Include a parity breakdown per child in `parityReport.discrepancies` if scores differ. One composite score on the parent badge.

---

## Config Schema

```json
// design-gen.config.json
{
  "namespacing": {
    "directoryStructure": "flat" | "nested" | "inferred" | "match-codebase",
    "exportNamespace": "flat" | "dot-notation" | "inferred"
  }
}
```

If `design-gen.config.json` does not exist yet, create it with only the `namespacing` key. Do not overwrite existing keys.

---

## Error Handling

| Condition | Action |
|---|---|
| `<paths.components>/` dir is empty (init run) | Skip Option D; present A/B/C only |
| User selects D but `<paths.components>/` has no existing components | Fall back to C with a note |
| Figma kit returns no subcomponent data | Default to flat for all components; note in generation log |
| Config file exists but `namespacing` key is malformed | Warn user, re-prompt, overwrite key |
