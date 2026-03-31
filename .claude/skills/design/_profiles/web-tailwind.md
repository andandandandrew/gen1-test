# Profile: Web + Tailwind v4

Platform: web | Styling: tailwind-v4

This profile contains all authoring rules, token access patterns, and file conventions for web components using Tailwind CSS v4. It is loaded via `<!-- profile: platform+styling -->` and replaces multiple conditional fragments.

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

- Utility classes using `@theme` tokens only — no hardcoded hex, px, or `var()` in `className` strings
- Variants and states via Tailwind modifiers — not a `state` prop
- `focus-visible:outline` using `outline-focus` token for keyboard focus
- Use the configured conditional class util (`config.styling.conditionalClassUtil` — e.g. `clsx`, `cn`) for combining classes; fall back to array `.filter(Boolean).join(' ')` if none configured

**className pattern:**
```tsx
className={clsx('base-class variant-classes', variantMap[appearance], className)}
// or without clsx:
className={['base-class', variantMap[appearance], className].filter(Boolean).join(' ')}
```

## Token Access

Design tokens are consumed as Tailwind utility classes. The class names map to CSS custom properties defined in `design-tokens.css` and registered in the Tailwind v4 `@theme` layer.

| Token type | Usage | Example |
|---|---|---|
| Background color | `bg-{token}` | `bg-base-bg-surface-1` |
| Text color | `text-{token}` | `text-base-content-primary` |
| Border color | `border-{token}` | `border-base-border-default` |
| Spacing | `p-{n}`, `m-{n}`, `gap-{n}` | `p-4`, `gap-2` |
| Border radius | `rounded-{size}` | `rounded-lg` |

No `var()` calls in component code — Tailwind utilities handle the indirection.

## File Naming

| File | Purpose |
|------|---------|
| `ComponentName.tsx` | Component implementation |
| `ComponentName.stories.tsx` | Storybook stories (CSF3) |
| `index.ts` | Barrel export |

No CSS file — Tailwind utilities are applied inline via className.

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
