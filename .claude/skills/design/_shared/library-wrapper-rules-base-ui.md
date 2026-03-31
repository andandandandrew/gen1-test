# Shared Fragment: Library Wrapper Rules (Base UI)

When `config.componentLibrary.base` is `"base-ui"`, components wrap Base UI primitives instead of raw HTML elements. The package is `@base-ui/react`.

### Import Pattern

```tsx
import { Button } from '@base-ui/react/button';
import { Input } from '@base-ui/react/input';
import { Select } from '@base-ui/react/select';
```

Each primitive is imported from its own subpath — never from the package root.

### Props Interface

Same rule as scratch components: extend native HTML element props. Do **not** extend Base UI's prop types — extend the underlying HTML element type so callers get the full native API:

```tsx
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  appearance?: 'primary' | 'secondary';
}
```

### Root Element

Render the Base UI primitive as the root element. Place DS defaults before `{...rest}`:

```tsx
export function Button({ appearance = 'primary', className, children, ...rest }: ButtonProps) {
  return (
    <BaseButton type="button" {...rest} className={clsx(/* ... */, className)}>
      {children}
    </BaseButton>
  );
}
```

### State Styling

Base UI exposes state via `data-*` attributes (`data-disabled`, `data-focused`, `data-popup-open`, etc.). Use these for state styling instead of creating state props:

- **Tailwind:** `data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed`
- **CSS Modules:** `.root[data-disabled] { opacity: 0.5; }`
- **Vanilla CSS:** `.ds-button[data-disabled] { opacity: 0.5; }`

### Compound Components (Select, Dialog, etc.)

Pre-compose the compound structure inside the wrapper. Expose a simplified API:

```tsx
interface SelectProps {
  options: Array<{ value: string; label: string }>;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}
```

The wrapper internally renders `Root > Trigger > Value > Portal > Positioner > Popup > List > Item[]`. Callers don't interact with Base UI sub-components directly.

### Per-Component Library Override

Check `registry[componentName].libraryBase` first, then fall back to `config.componentLibrary.base`, then `"none"`. Resolution order:

```
registry[component].libraryBase → config.componentLibrary.base → "none"
```

When the resolved value is `"none"`, generate scratch HTML (existing behavior).
