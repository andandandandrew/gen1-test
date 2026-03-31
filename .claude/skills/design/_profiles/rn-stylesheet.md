# Profile: React Native + StyleSheet

Platform: native | Styling: stylesheet

This profile contains all authoring rules, token access patterns, element mapping, and file conventions for React Native components using StyleSheet.create(). It is loaded via `<!-- profile: platform+styling -->` and replaces multiple conditional fragments.

---

## File Naming

- Native-only projects (`NATIVE_ONLY`): `ComponentName.tsx`
- Dual-platform projects (`DUAL_PLATFORM`): `ComponentName.native.tsx` (Metro uses the `.native.tsx` suffix to resolve platform-specific imports)

| File | Purpose |
|------|---------|
| `ComponentName.tsx` or `ComponentName.native.tsx` | Native component implementation |
| `ComponentName.types.ts` | Shared types (dual-platform only) |
| `ComponentName.stories.tsx` | Storybook stories |
| `index.ts` | Barrel export |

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

### No CSS Files

Skip Step 4b (CSS file writing) entirely when generating for native. There is no `.module.css`, `.css`, or any CSS output for native components.

## Token Access

Two import sources — runtime theme colors vs static tokens:

```tsx
// Runtime (theme-dependent colors) — changes with light/dark mode
import { useTheme } from '@ds/tokens/native/ThemeProvider';

// Static (theme-independent) — sizes and typography don't change per theme
import { sizes, typography } from '@ds/tokens/build/native/design-tokens';
```

### useTheme Hook

Every component that needs color tokens calls `useTheme()`:

```tsx
const { colors: t, sizes, typography, theme, setTheme } = useTheme();
```

Typically destructure only `colors` (aliased to `t` for brevity):

```tsx
const { colors: t } = useTheme();
// Access: t.base.contentDefault, t.component.button.primary.bg, t.status.danger[500]
```

### Variant Lookup Table Pattern

For components with appearance variants, build a lookup table from theme colors. Memoize it since it depends on the theme object:

```tsx
type ThemeColors = ReturnType<typeof useTheme>['colors'];

function getAppearanceStyles(t: ThemeColors) {
  return {
    primary: {
      bg: t.component.button.primary.bg,
      bgPressed: t.component.button.primary.bgHover,
      text: t.component.button.primary.content,
    },
    secondary: {
      bg: t.component.button.secondary.bg,
      bgPressed: t.component.button.secondary.bgHover,
      text: t.component.button.secondary.content,
    },
    // ... other appearances
  } satisfies Record<ButtonAppearance, { bg: string; bgPressed: string; text: string }>;
}

// In component body:
const { colors: t } = useTheme();
const appearanceStyles = useMemo(() => getAppearanceStyles(t), [t]);
const app = appearanceStyles[appearance];
```

Use `satisfies Record<VariantType, StyleShape>` to ensure exhaustive coverage without losing inference.

### Static Size Lookup

Size variants typically don't depend on the theme (spacing, element sizes, typography metrics are mode-independent). Define outside the component:

```tsx
const sizeStyles: Record<ButtonSize, {
  height: number;
  paddingHorizontal: number;
  gap: number;
  fontSize: number;
  lineHeight: number;
  fontWeight: string;
  iconSize: number;
}> = {
  sm: {
    height: sizes.elementSize.medium,        // 32
    paddingHorizontal: sizes.spacing[3],     // 12
    gap: sizes.spacing[2],                   // 8
    fontSize: typography.body.small.fontSize,
    lineHeight: typography.body.small.lineHeight,
    fontWeight: String(typography.body.small.medium.fontWeight),
    iconSize: sizes.iconSize.xsmall,         // 12
  },
  md: { /* ... */ },
  lg: { /* ... */ },
};
```

Access in component: `const sz = sizeStyles[size];`

### StyleSheet.create vs Inline Decision Tree

| What | Where | Why |
|------|-------|-----|
| Static layout (flex, alignment) | `StyleSheet.create()` | Optimized by RN bridge, never changes |
| Theme colors (bg, text, border) | Computed in render via `useTheme()` | Changes when theme switches |
| Size tokens (height, padding, gap) | `StyleSheet.create()` or size lookup table | Theme-independent, static |
| State styles (pressed, disabled) | Pressable render prop callback | Changes per interaction |
| Typography (fontFamily, fontSize) | Inline or size lookup table | May combine static + dynamic (color) |

**Rule of thumb:** If the value comes from `useTheme().colors`, it MUST be computed in render. Everything else can be static.

### Typography Access Pattern

Typography tokens are nested objects with fontFamily, fontSize, lineHeight at the category level and fontWeight in a named sub-object:

```tsx
// typography.body.medium = { fontFamily: "Inter", fontSize: 14, lineHeight: 20, bold: { fontWeight: 700 }, ... }

fontFamily: typography.body.medium.fontFamily,   // "Inter"
fontSize: typography.body.medium.fontSize,        // 14
lineHeight: typography.body.medium.lineHeight,    // 20
fontWeight: String(typography.body.medium.semibold.fontWeight),  // "600"
```

Always use `String()` to convert fontWeight numbers — React Native requires fontWeight as a string type.

### Token Path Reference

Quick reference for common token paths:

```
// Colors (via useTheme)
t.base.bgSurface1          // primary background
t.base.contentDefault       // primary text color
t.base.strokeDefault        // primary border color
t.base.bgDisabled           // disabled background
t.base.contentDisabled      // disabled text

// Component-specific colors
t.component.button.primary.bg
t.component.input.base.bg
t.component.tag.contentDefault

// Status colors
t.status.danger[500]
t.status.success[500]

// Sizes (static import)
sizes.spacing[4]            // 16
sizes.elementSize.large     // 40
sizes.borderRadius.roundedLg // 8
sizes.iconSize.medium       // 20

// Typography (static import)
typography.body.medium.fontFamily
typography.heading.small.fontSize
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

### State Handling

RN has no CSS pseudo-classes. State-based styling uses JavaScript:

| Web (CSS Pseudo) | RN Equivalent | Implementation |
|-----------------|---------------|----------------|
| `:hover` | N/A on mobile | Omit; use `pressed` for touch feedback |
| `:active` / `:pressed` | Pressable `pressed` | `style={({ pressed }) => [...]}` |
| `:focus` | `onFocus` / `onBlur` | `const [focused, setFocused] = useState(false)` |
| `:focus-visible` | `onFocus` | Same as `:focus` — no keyboard-only distinction |
| `:disabled` | `disabled` prop | `disabled={true}` + `accessibilityState={{ disabled: true }}` |
| `::placeholder` | `placeholderTextColor` | Prop on `<TextInput>` |
| `transition` / `animation` | `Animated` API or `react-native-reanimated` | Out of scope for token-backed components |

### Style Property Mapping

| Web (CSS / Tailwind) | RN (StyleSheet) | Notes |
|---------------------|-----------------|-------|
| `background-color` / `bg-*` | `backgroundColor` | String hex or rgba |
| `color` / `text-*` | `color` | Only on `<Text>` |
| `padding: 16px` | `padding: 16` | Number, no units |
| `padding: 8px 16px` | `paddingVertical: 8, paddingHorizontal: 16` | Split axes |
| `margin: 0 auto` | `alignSelf: 'center'` | No `auto` margin in RN |
| `gap: 10px` / `gap-2.5` | `gap: 10` | Supported in RN 0.71+ |
| `border-radius` / `rounded-xl` | `borderRadius: 10` | Number |
| `border: 1px solid color` | `borderWidth: 1, borderColor: hex` | Split properties |
| `width: 100%` | `width: '100%'` or `flex: 1` | Percentage as string |
| `height: 48px` / `h-12` | `height: 48` | Number |
| `display: flex` | Default | All RN views are flex |
| `flex-direction: row` | `flexDirection: 'row'` | Default is `'column'` in RN |
| `align-items: center` | `alignItems: 'center'` | Same names |
| `justify-content: center` | `justifyContent: 'center'` | Same names |
| `overflow: hidden` | `overflow: 'hidden'` | Same |
| `opacity: 0.5` | `opacity: 0.5` | Same |
| `box-shadow` | `shadowColor`, `shadowOffset`, `shadowOpacity`, `shadowRadius` | iOS only; use `elevation` for Android |
| `font-family` | `fontFamily` | Must match loaded font name exactly |
| `font-size` | `fontSize` | Number |
| `font-weight` | `fontWeight` | String: `'400'`, `'600'`, `'700'` |
| `line-height` | `lineHeight` | Number |
| `text-align: center` | `textAlign: 'center'` | On `<Text>` style |
| `text-transform: uppercase` | `textTransform: 'uppercase'` | On `<Text>` style |
| `cursor: pointer` | N/A | Omit — touch is implicit |
| `user-select: none` | N/A | Default in RN |
| `outline` | N/A | No outline in RN; use border for focus |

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

For cross-platform, set both. The `elevation` property is ignored on iOS and shadows are ignored on Android.

### Icon Pattern

Icons are passed as render functions, not imported components. This enables library flexibility:

```tsx
// Prop type
icon?: (props: { size: number; color: string }) => React.ReactNode;

// Usage in component
{renderIcon && renderIcon({
  size: sizes.iconSize.medium,  // 20
  color: t.base.contentDefault,
})}

// Consumer
<Button icon={({ size, color }) => <ChevronRight size={size} color={color} />} />
```

This pattern works with `lucide-react-native`, `@expo/vector-icons`, custom SVGs, or any icon system.

### Navigation-Aware Patterns

When `platform.navigation` is detected in config, use these patterns in **story usage examples and documentation** (never in the component implementation itself):

DS components must remain navigation-agnostic. They expose callback props (`onPress`, `onNavigate`, etc.) — the app layer wires navigation.

**Usage example patterns by detected library:**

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
export function Button({ ... }: ButtonProps) { ... }
export default Button;
```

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
