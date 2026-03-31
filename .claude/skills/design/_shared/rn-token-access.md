# Shared Fragment: React Native Token Access

> **DEPRECATED:** Token access patterns are now included in `_profiles/rn-stylesheet.md` and `_profiles/rn-uniwind.md`. Skills using `<!-- profile: platform+styling -->` load profiles directly. Retained for backward compatibility.

<!-- shared-if: NATIVE_USES_CLASSNAMES -->

## UniWind Token Access (className-based)

When `styling.nativeApproach === "uniwind"`, tokens are primarily consumed as Tailwind utility classes:

| Token type | Class pattern | Example |
|---|---|---|
| Background color | `bg-{token-path}` | `bg-base-bg-surface-1` |
| Text color | `text-{token-path}` | `text-base-content-primary` |
| Border color | `border-{token-path}` | `border-base-border-default` |
| Spacing | `p-{n}`, `m-{n}`, `gap-{n}` | `p-4`, `gap-2` |
| Typography | `text-{size}`, `font-{weight}` | `text-sm`, `font-medium` |
| Border radius | `rounded-{size}` | `rounded-lg` |

Token class names map to CSS custom properties defined in the generated `uniwind-theme.ts`.

**Fallback for dynamic values:**
For values computed at runtime (animations, dynamic spacing, conditional colors that can't be expressed as variant classes), fall back to the TypeScript token objects:

```tsx
import { colors, sizes } from '@ds/tokens/build/native/design-tokens';
import { useTheme } from '@ds/tokens/native/ThemeProvider';

// Only use for truly dynamic values
const { colors: t } = useTheme();
const dynamicColor = isActive ? t.status.success[500] : t.status.danger[500];
```

### Effects / Shadows (UniWind)

Use the `shadow-{name}` utility class from the UniWind theme's `boxShadow` key:

```tsx
<View className="shadow-md bg-base-bg-surface-1 rounded-lg p-4">
  {children}
</View>
```

For dynamic shadow selection, fall back to TypeScript tokens:

```tsx
import { effects } from '@ds/tokens/build/native/design-tokens';
import { Platform } from 'react-native';

const shadow = Platform.select({
  ios: effects['shadow-md']?.ios,
  android: effects['shadow-md']?.android,
});
```

Note: `shadow-inner` is `null` — RN has no inset shadow support. Use a border or background color alternative.

<!-- shared-else -->

How to consume design tokens in React Native components.

---

## Token Imports

Two import sources — runtime theme colors vs static tokens:

```tsx
// Runtime (theme-dependent colors) — changes with light/dark mode
import { useTheme } from '@ds/tokens/native/ThemeProvider';

// Static (theme-independent) — sizes and typography don't change per theme
import { sizes, typography } from '@ds/tokens/build/native/design-tokens';
```

## useTheme Hook

Every component that needs color tokens calls `useTheme()`:

```tsx
const { colors: t, sizes, typography, theme, setTheme } = useTheme();
```

Typically destructure only `colors` (aliased to `t` for brevity):

```tsx
const { colors: t } = useTheme();
// Access: t.base.contentDefault, t.component.button.primary.bg, t.status.danger[500]
```

## Variant Lookup Table Pattern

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

## Static Size Lookup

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

## StyleSheet.create vs Inline Decision Tree

| What | Where | Why |
|------|-------|-----|
| Static layout (flex, alignment) | `StyleSheet.create()` | Optimized by RN bridge, never changes |
| Theme colors (bg, text, border) | Computed in render via `useTheme()` | Changes when theme switches |
| Size tokens (height, padding, gap) | `StyleSheet.create()` or size lookup table | Theme-independent, static |
| State styles (pressed, disabled) | Pressable render prop callback | Changes per interaction |
| Typography (fontFamily, fontSize) | Inline or size lookup table | May combine static + dynamic (color) |

**Rule of thumb:** If the value comes from `useTheme().colors`, it MUST be computed in render. Everything else can be static.

## Typography Access Pattern

Typography tokens are nested objects with fontFamily, fontSize, lineHeight at the category level and fontWeight in a named sub-object:

```tsx
// typography.body.medium = { fontFamily: "Inter", fontSize: 14, lineHeight: 20, bold: { fontWeight: 700 }, semibold: { fontWeight: 600 }, medium: { fontWeight: 500 }, regular: { fontWeight: 400 } }

fontFamily: typography.body.medium.fontFamily,   // "Inter"
fontSize: typography.body.medium.fontSize,        // 14
lineHeight: typography.body.medium.lineHeight,    // 20
fontWeight: String(typography.body.medium.semibold.fontWeight),  // "600"
```

Always use `String()` to convert fontWeight numbers — React Native requires fontWeight as a string type.

## Token Path Reference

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

## Effects / Shadows (StyleSheet)

Import effects tokens for cross-platform shadows:

```tsx
import { effects } from '@ds/tokens/build/native/design-tokens';
import { Platform } from 'react-native';
// or via useTheme():
const { effects } = useTheme();

// Apply shadow with platform-specific properties:
const shadowStyle = Platform.select({
  ios: effects['shadow-md']?.ios,
  android: effects['shadow-md']?.android,
});
// Spread into style: <View style={[styles.card, shadowStyle]} />
```

Available tokens: `shadow-sm`, `shadow`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`, `shadow-mobile-modality`.

Note: `shadow-inner` is `null` — RN has no inset shadow support. Use a border or background color alternative on native.

<!-- shared-endif -->
