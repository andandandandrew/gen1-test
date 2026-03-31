# Shared Fragment: React Native Element Mapping

> **DEPRECATED:** Element mapping is now included in `_profiles/rn-stylesheet.md` and `_profiles/rn-uniwind.md`. Skills using `<!-- profile: platform+styling -->` load profiles directly. Retained for backward compatibility.

Translation rules from web HTML/CSS concepts to React Native equivalents. Use when converting Figma component specs (which are expressed in web terms by `get_design_context`) into native code.

---

## Element Mapping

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

## State Handling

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

**Pressed state pattern:**

```tsx
<Pressable
  style={({ pressed }) => [
    styles.base,
    { backgroundColor: pressed ? app.bgPressed : app.bg },
    disabled && styles.disabled,
  ]}
>
  {({ pressed }) => (
    <Text style={{ color: pressed ? app.textPressed : app.text }}>
      {label}
    </Text>
  )}
</Pressable>
```

**Disabled pattern:**

```tsx
<Pressable disabled={disabled} accessibilityState={{ disabled }}>
  {/* ... */}
</Pressable>

const styles = StyleSheet.create({
  disabled: { opacity: 0.5 },
});
```

## Style Property Mapping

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

## Shadow / Elevation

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

## Icon Pattern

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

---

## Navigation-Aware Patterns

When `platform.navigation` is detected in config, use these patterns in **story usage examples and documentation** (never in the component implementation itself):

### Link / Navigation Behavior

DS components must remain navigation-agnostic. They expose callback props (`onPress`, `onNavigate`, etc.) — the app layer wires navigation.

**Usage example patterns by detected library:**

If `platform.navigation.library === "expo-router"`:
```tsx
// In stories / usage docs:
import { Link } from 'expo-router';

<Link href="/settings" asChild>
  <Button label="Settings" appearance="ghost" />
</Link>
```

If `platform.navigation.library === "react-navigation"`:
```tsx
// In stories / usage docs:
import { useNavigation } from '@react-navigation/native';

const navigation = useNavigation();
<Button label="Settings" onPress={() => navigation.navigate('Settings')} />
```

If `platform.navigation.library === "wix-rnn"`:
```tsx
// In stories / usage docs:
import { Navigation } from 'react-native-navigation';

<Button label="Settings" onPress={() => Navigation.push(componentId, { component: { name: 'Settings' } })} />
```

If `platform.navigation` is null:
- Omit navigation-specific usage examples
- Show plain `onPress` callback examples only

### Modal Presentation

DS modal/sheet components use RN's built-in `<Modal>` or `@gorhom/bottom-sheet`, controlled via `visible`/`onDismiss` props. Navigation-managed presentation is an app-level concern.

---

## UniWind className Usage Notes

When `NATIVE_USES_CLASSNAMES` is true (UniWind styling):
- All elements receive styling via `className` prop, not `style` prop
- The element mapping above still applies (use `<Pressable>` not `<button>`, etc.)
- State handling changes: use `active:` prefix for pressed states, `focus:` for focus
- Platform variants available: `ios:`, `android:`, `native:`, `web:`
- Layout defaults are the same (RN defaults to `flexDirection: 'column'`)
