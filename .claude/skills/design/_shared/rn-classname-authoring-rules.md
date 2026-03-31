# Shared Fragment: React Native Component Authoring Rules (UniWind / className-based)

> **DEPRECATED:** Superseded by `_profiles/rn-uniwind.md`. Skills using `<!-- profile: platform+styling -->` load profiles directly. Retained for backward compatibility.

Gate: `<!-- shared-if: NATIVE_USES_CLASSNAMES -->`

**File naming:** Native-only projects (`NATIVE_ONLY`) use `ComponentName.tsx`. Dual-platform projects (`DUAL_PLATFORM`) use `ComponentName.native.tsx`. See `environment-mode-detection.md` for flag definitions.

These rules apply when `styling.nativeApproach === "uniwind"`. Components use Tailwind utility classes via UniWind's `className` prop instead of `StyleSheet.create()` + `useTheme()`.

---

## Props Interface

Extend native RN primitive types and include `className`:

```tsx
interface ButtonProps extends Omit<PressableProps, 'children'> {
  appearance?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  label: string;
  icon?: (props: { size: number; color: string }) => React.ReactNode;
  className?: string;
}
```

Rules:
- Extend the RN primitive that best matches the component's root element (`PressableProps`, `ViewProps`, `TextInputProps`, `TextProps`, etc.)
- Always include `className?: string` as an explicit prop (UniWind provides className on core components, but it must be typed in the interface for merging)
- Only add custom props for presentation decisions not expressible via HTML/RN attributes (`appearance`, `size`, `variant`)
- Never replicate native attrs as explicit props (`disabled`, `onPress`, `accessibilityRole`)
- Use `Omit<PressableProps, 'children'>` when the component controls its own children structure

## Styling with Utility Classes

Use Tailwind utility classes via `className` prop. Never use `StyleSheet.create()` in UniWind components.

```tsx
// ✅ Correct — utility classes via className
<View className="flex-row items-center gap-2 p-4 rounded-lg bg-base-bg-surface-1">

// ❌ Wrong — StyleSheet.create in a UniWind component
const styles = StyleSheet.create({ container: { flexDirection: 'row' } });
```

## Token Access via Classes

Design tokens are consumed as Tailwind utility classes. The class names map to CSS custom properties defined in the generated UniWind theme config (`uniwind-theme.ts`).

| Token type | Class pattern | Example |
|---|---|---|
| Background color | `bg-{token-path}` | `bg-base-bg-surface-1`, `bg-component-button-primary-bg` |
| Text color | `text-{token-path}` | `text-base-content-primary`, `text-status-danger-600` |
| Border color | `border-{token-path}` | `border-base-border-default` |
| Spacing | `p-{n}`, `m-{n}`, `gap-{n}` | `p-4`, `gap-2`, `mx-3` |
| Typography | `text-{size}`, `font-{weight}` | `text-sm`, `font-medium` |
| Border radius | `rounded-{size}` | `rounded-lg`, `rounded-xl` |
| Size | `h-{n}`, `w-{n}` | `h-10`, `w-full` |

For dynamic/runtime values that cannot be expressed as static classes, fall back to TypeScript token objects:
```tsx
import { colors, sizes } from '@ds/tokens/build/native/design-tokens';
```

## Variant Handling with CVA

Use `class-variance-authority` (CVA) for component variants:

```tsx
import { cva, type VariantProps } from 'class-variance-authority';

const buttonVariants = cva('flex-row items-center justify-center rounded-lg', {
  variants: {
    appearance: {
      primary: 'bg-component-button-primary-bg active:bg-component-button-primary-bg-hover',
      secondary: 'bg-component-button-secondary-bg border border-component-button-secondary-border',
      ghost: 'bg-transparent active:bg-base-bg-surface-2',
    },
    size: {
      sm: 'h-8 px-3 gap-1.5',
      md: 'h-10 px-4 gap-2',
      lg: 'h-12 px-5 gap-2.5',
    },
  },
  defaultVariants: { appearance: 'primary', size: 'lg' },
});
```

## Class Merging

Use the project's `cn()` utility for conditional class composition:

```tsx
import { cn } from '@ds/utils/cn';

<Pressable
  className={cn(
    buttonVariants({ appearance, size }),
    disabled && 'opacity-50',
    className  // caller's className always last (overrides)
  )}
/>
```

**Critical:** Always import `cn` using the `@ds` path alias (`@ds/utils/cn`), never a relative path. Relative paths like `../../lib/utils` break because component directories are nested 3+ levels deep.

The `cn()` utility wraps `clsx` + `tailwind-merge` to handle conflicts.

## Dark Mode

Use `dark:` variant prefix. UniWind's built-in light/dark/system theme handles switching automatically:

```tsx
<View className="bg-base-bg-surface-1 dark:bg-base-bg-surface-1">
```

Note: Because our tokens already resolve differently per mode (via CSS custom properties), explicit `dark:` prefixes are often unnecessary — the same class name resolves to different values in light vs dark mode. Use `dark:` only when the light and dark values map to different token paths.

## Pressed / Interactive States

Use `active:` prefix for pressed states (UniWind maps this to Pressable's pressed state):

```tsx
<Pressable className="bg-component-button-primary-bg active:bg-component-button-primary-bg-hover">
```

For focus states, use `focus:` prefix. For disabled, apply `opacity-50` and the `disabled` prop.

## Platform Variants

UniWind supports platform-specific classes:

```tsx
<View className="p-4 ios:p-5 android:p-3">
<Text className="text-base native:text-sm web:text-lg">
```

Use sparingly — prefer consistent cross-platform designs.

## Spreading Props

Always spread `...rest` onto the root element. Destructure `className` explicitly and merge it last:

```tsx
export function Button({ appearance, size, label, className, disabled, ...rest }: ButtonProps) {
  return (
    <Pressable
      className={cn(buttonVariants({ appearance, size }), disabled && 'opacity-50', className)}
      disabled={disabled}
      accessibilityRole="button"
      {...rest}
    >
      <Text className={cn('font-medium', textColorMap[appearance ?? 'primary'])}>
        {label}
      </Text>
    </Pressable>
  );
}
```

## Accessibility

Same rules as StyleSheet path:
- Use `accessibilityRole`, `accessibilityLabel`, `accessibilityState` on interactive elements
- `Pressable` gets `accessibilityRole="button"` by default
- `TextInput` gets `accessibilityLabel` from placeholder or explicit label

## File Structure

Same as StyleSheet path:
- `Component.tsx` — the React Native implementation for native-only projects (uses className)
- `Component.native.tsx` — the React Native implementation for dual-platform projects (uses className)
- `Component.types.ts` — shared types (dual-platform only)
- `Component.stories.tsx` — Storybook stories

## Export Pattern

Named + default export:
```tsx
export function Button(props: ButtonProps) { ... }
export default Button;
```

## UniWind-Specific Gotchas

1. **Inline `style` overrides `className`** — always prefer className. Only use inline style for truly dynamic runtime values.
2. **`useCSSVariable` hook** — use for values that need to be read as JS values (e.g., gradient color arrays, Animated values).
3. **Font family** — font file name must match the family name exactly (without extension).
4. **Metro restart required** after changing global.css theme variables.
5. **Hot reload** — CSS import must be in `App.tsx` or deeper, not in root `index.ts`/`index.js`.
