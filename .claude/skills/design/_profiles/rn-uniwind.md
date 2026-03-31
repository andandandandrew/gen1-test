# Profile: React Native + UniWind

Platform: native | Styling: uniwind

This profile contains all authoring rules, token access patterns, element mapping, and file conventions for React Native components using UniWind (className-based styling). It is loaded via `<!-- profile: platform+styling -->` and replaces multiple conditional fragments.

---

## File Naming

- Native-only projects (`NATIVE_ONLY`): `ComponentName.tsx`
- Dual-platform projects (`DUAL_PLATFORM`): `ComponentName.native.tsx` (Metro uses the `.native.tsx` suffix to resolve platform-specific imports)

| File | Purpose |
|------|---------|
| `ComponentName.tsx` or `ComponentName.native.tsx` | Native component implementation (uses className) |
| `ComponentName.types.ts` | Shared types (dual-platform only) |
| `ComponentName.stories.tsx` | Storybook stories |
| `index.ts` | Barrel export |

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

## Styling Rules

Use Tailwind utility classes via `className` prop. Never use `StyleSheet.create()` in UniWind components.

```tsx
// Correct — utility classes via className
<View className="flex-row items-center gap-2 p-4 rounded-lg bg-base-bg-surface-1">

// Wrong — StyleSheet.create in a UniWind component
const styles = StyleSheet.create({ container: { flexDirection: 'row' } });
```

### Variant Handling with CVA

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

### Class Merging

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

### Dark Mode

Use `dark:` variant prefix. UniWind's built-in light/dark/system theme handles switching automatically:

```tsx
<View className="bg-base-bg-surface-1 dark:bg-base-bg-surface-1">
```

Note: Because our tokens already resolve differently per mode (via CSS custom properties), explicit `dark:` prefixes are often unnecessary — the same class name resolves to different values in light vs dark mode. Use `dark:` only when the light and dark values map to different token paths.

### Pressed / Interactive States

Use `active:` prefix for pressed states (UniWind maps this to Pressable's pressed state):

```tsx
<Pressable className="bg-component-button-primary-bg active:bg-component-button-primary-bg-hover">
```

For focus states, use `focus:` prefix. For disabled, apply `opacity-50` and the `disabled` prop.

### Platform Variants

UniWind supports platform-specific classes:

```tsx
<View className="p-4 ios:p-5 android:p-3">
<Text className="text-base native:text-sm web:text-lg">
```

Use sparingly — prefer consistent cross-platform designs.

### No CSS Files

Skip Step 4b (CSS file writing) entirely when generating for native. There is no `.module.css`, `.css`, or any CSS output for native components.

## Token Access

Design tokens are primarily consumed as Tailwind utility classes. The class names map to CSS custom properties defined in the generated `uniwind-theme.ts`.

| Token type | Class pattern | Example |
|---|---|---|
| Background color | `bg-{token-path}` | `bg-base-bg-surface-1`, `bg-component-button-primary-bg` |
| Text color | `text-{token-path}` | `text-base-content-primary`, `text-status-danger-600` |
| Border color | `border-{token-path}` | `border-base-border-default` |
| Spacing | `p-{n}`, `m-{n}`, `gap-{n}` | `p-4`, `gap-2`, `mx-3` |
| Typography | `text-{size}`, `font-{weight}` | `text-sm`, `font-medium` |
| Border radius | `rounded-{size}` | `rounded-lg`, `rounded-xl` |
| Size | `h-{n}`, `w-{n}` | `h-10`, `w-full` |

**Fallback for dynamic values:**
For values computed at runtime (animations, dynamic spacing, conditional colors that can't be expressed as variant classes), fall back to TypeScript token objects:

```tsx
import { colors, sizes } from '@ds/tokens/build/native/design-tokens';
import { useTheme } from '@ds/tokens/native/ThemeProvider';

// Only use for truly dynamic values
const { colors: t } = useTheme();
const dynamicColor = isActive ? t.status.success[500] : t.status.danger[500];
```

## Element Mapping

Translation rules from web HTML/CSS concepts to React Native equivalents. Use when converting Figma component specs (which are expressed in web terms by `get_design_context`) into native code.

| Web Element | RN Primitive | Import From | Prop Type | Notes |
|------------|-------------|------------|-----------|-------|
| `<button>` | `<Pressable>` | `react-native` | `PressableProps` | Primary interactive element |
| `<div>` | `<View>` | `react-native` | `ViewProps` | Default container |
| `<span>`, `<p>`, `<label>` | `<Text>` | `react-native` | `TextProps` | ALL text must be wrapped in `<Text>` |
| `<input type="text">` | `<TextInput>` | `react-native` | `TextInputProps` | Single-line text input |
| `<textarea>` | `<TextInput multiline>` | `react-native` | `TextInputProps` | Multi-line variant |
| `<img>` | `<Image>` | `react-native` | `ImageProps` | Source is `{ uri: string }` |
| `<svg>` | Library-specific | `react-native-svg` | - | Or icon render function |
| `<a>` | `<Pressable>` + navigation | `react-native` | `PressableProps` | No `<a>` in RN |
| `<ul>`, `<ol>` | `<FlatList>` or `<View>` | `react-native` | - | Use FlatList for long lists |
| Scrollable container | `<ScrollView>` | `react-native` | `ScrollViewProps` | For bounded scrollable areas |
| `<dialog>`, `<Modal>` | `<Modal>` | `react-native` | `ModalProps` | Built-in modal primitive |

**Critical rule:** Bare text outside `<Text>` causes a runtime crash in RN. Every string literal, interpolation, or text node MUST be inside a `<Text>` component.

### State Handling (className-based)

- All elements receive styling via `className` prop, not `style` prop
- Use `active:` prefix for pressed states
- Use `focus:` prefix for focus states
- Platform variants available: `ios:`, `android:`, `native:`, `web:`
- Layout defaults are the same (RN defaults to `flexDirection: 'column'`)

### Style Property Mapping

| Web (CSS / Tailwind) | UniWind className | Notes |
|---------------------|-------------------|-------|
| `background-color` | `bg-{token}` | Token-backed utility class |
| `color` | `text-{token}` | Only on `<Text>` |
| `padding` | `p-{n}`, `px-{n}`, `py-{n}` | Standard Tailwind spacing |
| `margin` | `m-{n}`, `mx-{n}`, `my-{n}` | Standard Tailwind spacing |
| `gap` | `gap-{n}` | Supported in RN 0.71+ |
| `border-radius` | `rounded-{size}` | Standard Tailwind |
| `border` | `border`, `border-{token}` | Border color + width |
| `width` / `height` | `w-{n}`, `h-{n}` | Standard Tailwind |
| `display: flex` | Default | All RN views are flex |
| `flex-direction: row` | `flex-row` | Default is column in RN |
| `align-items: center` | `items-center` | Standard Tailwind |
| `justify-content: center` | `justify-center` | Standard Tailwind |
| `opacity: 0.5` | `opacity-50` | Standard Tailwind |

### Shadow / Elevation

Shadows work differently per platform:

```tsx
// iOS
shadowColor: '#000',
shadowOffset: { width: 0, height: 2 },
shadowOpacity: 0.1,
shadowRadius: 4,

// Android
elevation: 4,
```

For cross-platform, set both. Use inline style for shadows (not well-supported by utility classes).

### Icon Pattern

Icons are passed as render functions, not imported components:

```tsx
icon?: (props: { size: number; color: string }) => React.ReactNode;

// Consumer
<Button icon={({ size, color }) => <ChevronRight size={size} color={color} />} />
```

### Navigation-Aware Patterns

When `platform.navigation` is detected in config, use these patterns in **story usage examples and documentation** (never in the component implementation itself):

DS components must remain navigation-agnostic. They expose callback props (`onPress`, `onNavigate`, etc.) — the app layer wires navigation.

If `platform.navigation.library === "expo-router"`:
```tsx
import { Link } from 'expo-router';
<Link href="/settings" asChild>
  <Button label="Settings" appearance="ghost" />
</Link>
```

If `platform.navigation.library === "react-navigation"`:
```tsx
import { useNavigation } from '@react-navigation/native';
const navigation = useNavigation();
<Button label="Settings" onPress={() => navigation.navigate('Settings')} />
```

If `platform.navigation.library === "wix-rnn"`:
```tsx
import { Navigation } from 'react-native-navigation';
<Button label="Settings" onPress={() => Navigation.push(componentId, { component: { name: 'Settings' } })} />
```

If `platform.navigation` is null: omit navigation-specific usage examples; show plain `onPress` callback examples only.

## Sibling Component Imports

Same rules as web:

- Check the registry for sibling components before inlining markup
- If sibling exists with `status: "synced"`, import it: `import { Button } from '@ds/components/Button'`
- Metro automatically resolves `.native.tsx` over `.tsx` — barrel exports work identically
- Use `@ds` path alias, not relative paths

## Default Export

Export both named and default:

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

## Accessibility

React Native uses its own accessibility API — not HTML semantics or ARIA attributes.

| Concept | RN Implementation |
|---------|------------------|
| Semantic role | `accessibilityRole="button"` / `"link"` / `"header"` / etc. |
| Label | `accessibilityLabel="Close dialog"` for icon-only elements |
| Disabled state | `accessibilityState={{ disabled: true }}` |
| Touch target | `hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}` minimum |
| Live region | `accessibilityLiveRegion="polite"` for dynamic content |
| Heading level | `accessibilityRole="header"` (no level granularity in RN) |

Always set `accessibilityRole` on interactive elements. Always provide `accessibilityLabel` for icon-only actions.
