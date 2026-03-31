# Profile: Web + CSS Modules

Platform: web | Styling: css-modules

This profile contains all authoring rules, token access patterns, and file conventions for web components using CSS Modules. It is loaded via `<!-- profile: platform+styling -->` and replaces multiple conditional fragments.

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

```tsx
export function Foo({ className, appearance = 'primary', ...rest }: FooProps) {
  return (
    <button
      type="button"
      {...rest}
      className={/* see className pattern below */}
    />
  );
}
```

## Styling Rules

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

## Token Access

Design tokens are consumed via CSS custom properties in `.module.css` files:

```css
.root {
  background-color: var(--color-base-bg-surface-1);
  color: var(--color-base-content-primary);
  border: 1px solid var(--color-base-border-default);
  border-radius: var(--size-border-radius-lg);
  padding: var(--size-spacing-4);
}
```

No token imports in `.tsx` — all token access goes through CSS custom properties in the stylesheet.

## File Naming

| File | Purpose |
|------|---------|
| `ComponentName.tsx` | Component implementation |
| `ComponentName.module.css` | Component styles (CSS Modules) |
| `ComponentName.stories.tsx` | Storybook stories (CSF3) |
| `index.ts` | Barrel export |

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
