# Shared Fragment: Component Authoring Rules

> **DEPRECATED:** This fragment and its conditional chain (`rn-component-authoring-rules.md`, `rn-classname-authoring-rules.md`) are superseded by methodology profiles in `_profiles/`. Skills using `<!-- profile: platform+styling -->` load profiles directly and do not need this fragment. This file is retained for backward compatibility with non-migrated consumers.

Rules for writing TypeScript component files in this design system. Apply whenever writing or updating a `.tsx` component.

**Config resolution:** All config references in this fragment (e.g. `config.styling.approach`, `config.styling.conditionalClassUtil`) resolve through `EFFECTIVE_CONFIG` set during environment detection. In standalone/interactive modes, these values are inferred from codebase analysis rather than read from a config file. The rules themselves apply identically regardless of mode.

---

## Platform Gate

<!-- shared-if: PLATFORM_INCLUDES_NATIVE : _shared/rn-component-authoring-rules.md -->

**If `NATIVE_ONLY` or (`DUAL_PLATFORM` and the current emit target is native):** follow the RN authoring rules loaded above and **SKIP** the web-specific rules below (Props Interface through Vanilla CSS sections). Resume at "Sibling Component Imports".

---

## Props Interface

**Extend native React HTML element props** — the interface MUST extend `React.XHTMLAttributes<HTMLXElement>` for the root element. Only add custom props for presentation decisions that cannot be expressed via native HTML attributes (e.g. `appearance`, `size`, `error`). Never replicate native attrs (`disabled`, `onClick`, `className`, `aria-*`, `data-*`, `onChange`, etc.) as explicit props.

```ts
export interface FooProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  // only design-system-specific presentation props here
}
```

## Spreading Props

**Spread `...rest`** onto the root element. Destructure `className` explicitly and append it last in the computed class string. Place design-system defaults (e.g. `type="button"`) before `{...rest}` so callers can override them.

The class-building expression differs by styling approach (see Styling Rules below), but the shape is always:

```tsx
export function Foo({ className, appearance = 'primary', ...rest }: FooProps) {
  return (
    <button
      type="button"
      {...rest}
      className={/* approach-specific — see below */}
    />
  );
}
```

## Styling Rules

Read `config.styling.approach` (fallback: `tailwind-v4` if section absent). Apply the matching rules below.

---

### Tailwind v4

- Utility classes using `@theme` tokens only — no hardcoded hex, px, or `var()` in `className` strings
- Variants and states via Tailwind modifiers — not a `state` prop
- `focus-visible:outline` using `outline-focus` token for keyboard focus
- Use the configured conditional class util (`config.styling.conditionalClassUtil` — e.g. `clsx`, `cn`) for combining classes; fall back to array `.filter(Boolean).join(' ')` if none configured

**@theme namespace → utility class mapping (CRITICAL — do NOT double the namespace prefix):**

Tailwind v4 `@theme inline` already maps CSS vars to namespaced utilities. The utility prefix IS the namespace — do not repeat it in the class name.

| Token type | @theme namespace | Utility prefix | Correct class example | WRONG class |
|---|---|---|---|---|
| Colors | `--color-*` | `bg-` / `text-` / `border-` / `ring-` | `bg-color-base-bg-surface-1` | ~~`bg-color-color-base-bg-surface-1`~~ |
| Spacing | `--spacing-*` | `p-` / `m-` / `gap-` / `w-` | `px-spacing-4` | ~~`px-spacing-spacing-4`~~ |
| Border radius | `--radius-*` | `rounded-` | `rounded-rounded-xl` | ~~`rounded-radius-rounded-xl`~~ |
| Element sizes | `--size-*` | (not in spacing namespace) | `h-[var(--size-large)]` | ~~`h-size-large`~~ |
| Typography | `--font-*` / `--text-*` | `font-` / `text-` | `font-sans` / `text-base` | (use arbitrary if no match) |

**Key rule:** Strip the `@theme` namespace prefix from the token name when building the class. The utility prefix (`bg-`, `rounded-`, `p-`, etc.) replaces the namespace — it does not stack on top of it.

- `--color-component-button-primary-bg` → `bg-component-button-primary-bg` (drop `color-` prefix since `bg-` maps to `--color-*`)
- `--radius-rounded-xl` → `rounded-rounded-xl` (drop `radius-` prefix since `rounded-` maps to `--radius-*`)
- `--spacing-4` → `p-4` or `gap-4` (drop `spacing-` prefix since `p-`/`gap-` maps to `--spacing-*`)
- `--size-large` → use arbitrary value `h-[var(--size-large)]` (element sizes are NOT in the spacing namespace, so `h-size-large` won't resolve)

**className pattern:**
```tsx
className={clsx('base-class variant-classes', variantMap[appearance], className)}
// or without clsx:
className={['base-class', variantMap[appearance], className].filter(Boolean).join(' ')}
```

---

### CSS Modules

- Primary styling file: `ComponentName.module.css` — co-located with the `.tsx` file
- Import at top of `.tsx`: `import styles from './ComponentName.module.css'`
- All style values reference CSS custom properties from `design-tokens.css` via `var(--token-name)` — no hardcoded hex or px
- Do NOT use Tailwind utilities inside `.module.css`

**Class naming:**
- Default (`config.styling.classNaming: "flat"`): plain semantic names — `.root`, `.label`, `.icon`, `.variant-primary`, `.size-md`
- BEM (`config.styling.classNaming: "BEM"`): `.button__label`, `.button--primary`, `.button--disabled`

**Selector nesting** (`config.styling.selectorNesting: true`): use `&` for pseudo-classes and modifiers:
```css
.root {
  background-color: var(--color-base-bg-surface-1);
  &:hover { background-color: var(--color-base-bg-surface-2); }
  &:disabled { background-color: var(--color-component-disabled-bg); }
  &:focus-visible { outline: 2px solid var(--color-focus); }
}
```
If `selectorNesting: false` or null, write nested selectors as separate rules.

**Layer wrapping** (`config.styling.layerOrganization: true`): wrap all rules in `@layer components { }`.

**className pattern:**
```tsx
// single class
className={clsx(styles.root, className)}
// with variants
className={clsx(styles.root, styles[`variant-${appearance}`], styles[`size-${size}`], className)}
```

**Variants** — prefer data attributes for CSS selection when there are many combinations; use composed class names for simpler cases:
```tsx
// data attribute approach (cleaner for many variants)
<button data-appearance={appearance} className={clsx(styles.root, className)} />
// composed class approach (simpler)
<button className={clsx(styles.root, styles[appearance], className)} />
```

---

### Vanilla CSS

- Primary styling file: `ComponentName.css` (not `.module.css`) — co-located with the `.tsx` file
- Import at top of `.tsx`: `import './ComponentName.css'`
- Classes are **global** — every class name MUST be prefixed with the component name to avoid collisions
  - `button-root`, `button-label`, `button-variant-primary`, `button-size-md`
  - BEM variant: `button__label`, `button--primary`
- All style values reference CSS custom properties via `var(--token-name)` — no hardcoded values
- Selector nesting and layer rules: same as CSS Modules above

**className pattern:**
```tsx
// template literal for variant composition
className={[`button-root`, `button-${appearance}`, `button-size-${size}`, className].filter(Boolean).join(' ')}
// with conditional util
className={clsx('button-root', `button-${appearance}`, `button-size-${size}`, className)}
```

---

<!-- shared-if: RESOLVED_LIBRARY === "base-ui" : _shared/library-wrapper-rules-base-ui.md -->
<!-- shared-if: RESOLVED_LIBRARY === "shadcn-ui" : _shared/library-wrapper-rules-shadcn.md -->

---

## Sibling Component Imports

When a component uses another design system component internally (e.g., Empty State renders a Button, Card renders a Tag):

- **Always check the registry** for the sibling component first
- If the sibling exists with `status: "synced"`, import it: `import { Button } from '@ds/components/Button'`
- Never duplicate a sibling component's markup inline when the real component is available in the DS
- During init, the `generatedSiblings` context tells you which components have already been generated in this batch — use this to decide whether to import or fall back to inline HTML
- Peer component imports use the `@ds` path alias (e.g., `@ds/components/Button`) — not relative paths

## Accessibility

- Use the correct semantic HTML element for the interaction model (`<button>`, `<a>`, `<nav>`, etc.)
- All interactive elements must be reachable via keyboard (Tab, Enter, Space)
- Add `aria-*` attributes where Figma annotations or interaction model implies them
- Icon-only variants need `aria-label` or a visually-hidden `<title>`
