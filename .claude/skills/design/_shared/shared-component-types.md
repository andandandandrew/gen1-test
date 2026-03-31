# Shared Fragment: Shared Component Types

For dual-platform projects (`DUAL_PLATFORM`), presentational type definitions are shared across web and native implementations via a co-located `.types.ts` file. Native-only projects (`NATIVE_ONLY`) do not need `.types.ts` -- types live inline in the component `.tsx` file.

---

## When to Create

| Condition | Action |
|-----------|--------|
| `DUAL_PLATFORM` | Create `ComponentName.types.ts` |
| Web-only or `NATIVE_ONLY` | Keep types inline in the component `.tsx` file |

## File Structure

```
Button/
  Button.types.ts         # Shared: variant unions, common prop shapes
  Button.tsx              # Web: extends React.ButtonHTMLAttributes + imports types
  Button.native.tsx       # Native: extends PressableProps + imports types
  Button.stories.tsx      # Shared Storybook stories (CSF3)
  index.ts                # Barrel: export * from './Button'
```

## What Goes in `.types.ts`

**Include:** Presentational types that are identical across platforms:

- Variant union types (`ButtonAppearance`, `ButtonSize`)
- Shared prop shapes (excluding platform-specific base props)
- Enum-like constants if needed

```tsx
// Button.types.ts

/** Visual appearance variant */
export type ButtonAppearance =
  | 'brand-primary'
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'destructive';

/** Size variant */
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Props shared across web and native implementations */
export interface ButtonBaseProps {
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  label?: string;
  showIcon?: boolean;
  icon?: (props: { size: number; color: string }) => React.ReactNode;
}
```

**Exclude:** Platform-specific base props, event handlers, and style types stay in the platform file:

```tsx
// Button.tsx (web)
import type { ButtonBaseProps } from './Button.types';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonBaseProps {}

// Button.native.tsx
import type { ButtonBaseProps } from './Button.types';
import type { PressableProps } from 'react-native';

export interface ButtonProps extends Omit<PressableProps, 'children'>, ButtonBaseProps {
  children?: React.ReactNode;
}
```

## Barrel Export

The barrel (`index.ts`) re-exports types from `.types.ts` so consumers get a single import:

```tsx
// index.ts
export { Button } from './Button';
export type { ButtonProps } from './Button';
export type { ButtonAppearance, ButtonSize } from './Button.types';
```

Metro resolves `Button` import to `.native.tsx` on native, `.tsx` on web. Types from `.types.ts` are shared.
