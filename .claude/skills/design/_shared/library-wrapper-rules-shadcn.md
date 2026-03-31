# Shared Fragment: Library Wrapper Rules (shadcn/ui)

When `config.componentLibrary.base` is `"shadcn-ui"` (or the component's resolved library is `"shadcn-ui"`), components wrap pre-installed shadcn/ui source files. shadcn components are Tailwind-styled, copied into the project via CLI, and use Radix primitives internally.

### Pre-installation Requirement

shadcn source files must already exist at `<componentLibrary.shadcnSourceDir>/<component-name>.tsx` (e.g. `src/components/ui/button.tsx`). If the file is missing, **STOP** and instruct the user:

> shadcn source file not found at `<shadcnSourceDir>/<name>.tsx`. Run `npx shadcn@latest add <name>` first, then re-run this command.

### Token Bridge Requirement

The bridge CSS must exist at `<paths.shadcnBridgeCSS>`. If missing, **STOP** and instruct the user:

> Token bridge not found at `<paths.shadcnBridgeCSS>`. Run `/design validate` to check setup.

### Import Pattern

```tsx
import { Button } from '<componentLibrary.shadcnSourceDir>/button';
```

Import the default export or named export from the shadcn source file. The import path is relative to the project root or uses the configured path alias.

### Props Interface

Extend the shadcn component's own props type (which already extends HTML element props via Radix). If the shadcn component exports a props type, use it:

```tsx
import { Button, type ButtonProps as ShadcnButtonProps } from '<shadcnSourceDir>/button';

export interface ButtonProps extends ShadcnButtonProps {
  // DS-specific presentation props only
  appearance?: 'primary' | 'secondary' | 'ghost';
}
```

If no props type is exported, extend the native HTML element type directly (same as scratch components).

### Root Element

Render the shadcn component as the root element. Use `cn()` for class merging (required — Tailwind Merge resolves class conflicts):

```tsx
import { cn } from '<path-to-utils>/cn';

export function Button({ appearance = 'primary', className, children, ...rest }: ButtonProps) {
  return (
    <ShadcnButton
      {...rest}
      className={cn(
        // DS token overrides — these take precedence over shadcn defaults
        'bg-[var(--primary)] text-[var(--primary-foreground)]',
        // variant-specific overrides
        appearance === 'secondary' && 'bg-[var(--secondary)] text-[var(--secondary-foreground)]',
        appearance === 'ghost' && 'bg-transparent hover:bg-[var(--accent)]',
        className
      )}
    >
      {children}
    </ShadcnButton>
  );
}
```

**Key difference from Base UI:** Use `cn()` (clsx + tailwind-merge) instead of `clsx`. `tailwind-merge` resolves conflicts between shadcn's default classes and our overrides so the last class wins.

### State Styling

shadcn components use a mix of:
- **Radix `data-*` attributes** for component state (`data-[state=open]`, `data-[disabled]`)
- **CSS pseudo-classes** for interaction state (`:hover`, `:focus-visible`, `:disabled`)
- **Tailwind state modifiers** for styling (`hover:bg-accent`, `focus-visible:ring-2`)

Use Tailwind state modifiers in the DS wrapper's `cn()` call:
```tsx
cn(
  'data-[state=open]:bg-[var(--accent)]',
  'disabled:opacity-50 disabled:cursor-not-allowed',
  'focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
)
```

### Variant Overrides

The DS wrapper does **NOT** use `cva` (class variance authority). shadcn's source file already handles base layout via `cva`. The DS wrapper passes token-backed overrides via `cn()`:

- shadcn `cva` → handles structural layout, transitions, cursor
- DS `cn()` → handles colors, spacing, and token-backed values

Do not replicate shadcn's variant logic. Map DS appearance values to shadcn variant values when possible:
```tsx
// Map DS appearance to shadcn variant prop
const shadcnVariant = appearance === 'primary' ? 'default' : appearance;
<ShadcnButton variant={shadcnVariant} className={cn(tokenOverrides, className)} {...rest} />
```

### Compound Components (Dialog, Select, etc.)

shadcn exports separate sub-components. Import and compose them in the DS wrapper:

```tsx
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '<shadcnSourceDir>/dialog';

export function DSDialog({ title, description, children, className, ...rest }) {
  return (
    <Dialog {...rest}>
      <DialogContent className={cn('bg-[var(--card)]', className)}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
```

### `cn()` Utility

Requires `tailwind-merge` + `clsx`. If the project doesn't have a `cn` utility, create one:

```ts
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

### Per-Component Library Override

Same resolution chain as Base UI:

```
registry[component].libraryBase → config.componentLibrary.base → "none"
```

When the resolved value is `"none"`, generate scratch HTML (existing behavior).
When the resolved value is `"base-ui"`, use Base UI wrapper rules instead.

### CSS File

**No CSS file is written** when `libraryBase === "shadcn-ui"`. All styling goes through Tailwind utilities in the `cn()` call. The token bridge CSS provides the `var()` mappings.
