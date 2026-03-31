# Shared Fragment: React Native Component Authoring Rules

> **DEPRECATED:** Superseded by `_profiles/rn-stylesheet.md` and `_profiles/rn-uniwind.md`. Skills using `<!-- profile: platform+styling -->` load profiles directly. Retained for backward compatibility.

<!-- shared-if: NATIVE_USES_CLASSNAMES -->
<!-- shared: _shared/rn-classname-authoring-rules.md -->
<!-- shared-endif -->

The rules below apply when `styling.nativeApproach === "stylesheet"` (the default path).

<!-- shared-if: !NATIVE_USES_CLASSNAMES -->

**File naming:** Native-only projects (`NATIVE_ONLY`) use `ComponentName.tsx`. Dual-platform projects (`DUAL_PLATFORM`) use `ComponentName.native.tsx` for the native variant — Metro uses the `.native.tsx` suffix to resolve platform-specific imports. See `environment-mode-detection.md` for flag definitions.

Rules for writing TypeScript component files targeting React Native. Apply whenever writing or updating a `.native.tsx` component (or `.tsx` in a native-only project).

**Config resolution:** All config references resolve through `EFFECTIVE_CONFIG` set during environment detection, identical to web authoring rules.

---

## Props Interface

**Extend React Native primitive props** — the interface MUST extend the appropriate RN prop type for the root element. Only add custom props for presentation decisions that cannot be expressed via native props (e.g. `appearance`, `size`, `error`).

Choose the correct base type:

| Root Element | Base Props Type |
|-------------|----------------|
| `<Pressable>` | `Omit<PressableProps, 'children'>` (when using render prop children) |
| `<View>` | `ViewProps` |
| `<TextInput>` | `TextInputProps` |
| `<ScrollView>` | `ScrollViewProps` |
| `<Text>` | `TextProps` |

Never replicate native attrs (`disabled`, `onPress`, `style`, `accessibilityRole`, etc.) as explicit props.

Export variant types as string unions:

```ts
export type ButtonAppearance = 'brand-primary' | 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  appearance?: ButtonAppearance;
  size?: ButtonSize;
  label?: string;
  icon?: (props: { size: number; color: string }) => React.ReactNode;
  children?: React.ReactNode;
}
```

## Spreading Props

**Spread `...rest`** onto the root RN element. Destructure `style` explicitly and merge it last in the style array so callers can override. Place design-system defaults before `{...rest}`.

```tsx
export function Button({ appearance = 'primary', size = 'lg', style, ...rest }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [computedBaseStyle, style]}
    />
  );
}
```

## Styling Rules

React Native uses `StyleSheet` and inline style objects — no CSS files, no class names, no Tailwind utilities.

### StyleSheet.create() — Static Layout

Use for non-token, non-theme values that don't change at runtime:

```tsx
const styles = StyleSheet.create({
  disabled: { opacity: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
```

### Computed Styles — Theme-Dependent Values

All color values MUST come from `useTheme()` at runtime, never hardcoded:

```tsx
const { colors: t } = useTheme();
// In render:
backgroundColor: t.component.button.primary.bg,
color: t.base.contentDefault,
```

### Pressable Render Prop — State-Based Styles

For interactive components, use Pressable's render prop for pressed/disabled states:

```tsx
<Pressable
  style={({ pressed }) => {
    const base: ViewStyle = {
      backgroundColor: pressed ? app.bgPressed : app.bg,
      // ...
    };
    return [base, disabled && styles.disabled, extraStyle];
  }}
>
  {({ pressed }) => (
    <Text style={{ color: pressed ? app.textPressed : app.text }}>
      {label}
    </Text>
  )}
</Pressable>
```

### Value Rules

- All layout values are **numbers** (not strings with units): `paddingHorizontal: 16` not `'16px'`
- Exception: percentage strings are allowed for responsive sizing: `width: '100%'`
- Never use `rem`, `em`, `vh`, `vw` — these don't exist in RN
- Border radius is always numeric: `borderRadius: 10`
- Font weight must be a string in RN: `fontWeight: '600'` (use `String()` when reading from token)

### Shadows / Effects

Apply shadows using the `effects` token export with `Platform.select`:

```tsx
import { effects } from '@ds/tokens/build/native/design-tokens';
import { Platform, type ViewStyle } from 'react-native';

const cardShadow: ViewStyle = Platform.select({
  ios: effects['shadow-md']?.ios ?? {},
  android: effects['shadow-md']?.android ?? {},
}) as ViewStyle;

// Use in StyleSheet or inline:
const styles = StyleSheet.create({
  card: { ...cardShadow, backgroundColor: '#fff', borderRadius: 8 },
});
```

- iOS uses `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius`
- Android uses `elevation` (single number, 0–24)
- `shadow-inner` is `null` on native — use border or background color as alternative
- Shadows require a non-transparent `backgroundColor` on both platforms

### No CSS Files

Skip Step 4b (CSS file writing) entirely when generating for native. There is no `.module.css`, `.css`, or any CSS output for native components.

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

## Sibling Component Imports

Same rules as web:

- Check the registry for sibling components before inlining markup
- If sibling exists with `status: "synced"`, import it: `import { Button } from '@ds/components/Button'`
- Metro automatically resolves `.native.tsx` over `.tsx` — barrel exports work identically
- Use `@ds` path alias, not relative paths

## Default Export

Export both named and default:

```tsx
export function Button({ ... }: ButtonProps) { ... }
export default Button;
```

<!-- shared-endif -->
