# Shared Fragment: CSS → Figma Visual Property Map

Canonical mapping from CSS properties to Figma Plugin API calls. Used by `push-components` to sync visual properties from code → Figma.

---

## Layout

| CSS Property | CSS Value | Figma Property | Figma Value | Notes |
|-------------|-----------|----------------|-------------|-------|
| `display: flex` | `flex` | `layoutMode` | `"HORIZONTAL"` | Default direction |
| `display: inline-flex` | `inline-flex` | `layoutMode` | `"HORIZONTAL"` | Same as flex for Figma |
| `flex-direction: column` | `column` | `layoutMode` | `"VERTICAL"` | |
| `flex-direction: row` | `row` | `layoutMode` | `"HORIZONTAL"` | |
| `align-items` | `center` | `counterAxisAlignItems` | `"CENTER"` | |
| `align-items` | `flex-start` | `counterAxisAlignItems` | `"MIN"` | |
| `align-items` | `flex-end` | `counterAxisAlignItems` | `"MAX"` | |
| `align-items` | `stretch` | `counterAxisAlignItems` | `"STRETCH"` | Default if omitted |
| `align-items` | `baseline` | `counterAxisAlignItems` | `"BASELINE"` | |
| `justify-content` | `center` | `primaryAxisAlignItems` | `"CENTER"` | |
| `justify-content` | `flex-start` | `primaryAxisAlignItems` | `"MIN"` | |
| `justify-content` | `flex-end` | `primaryAxisAlignItems` | `"MAX"` | |
| `justify-content` | `space-between` | `primaryAxisAlignItems` | `"SPACE_BETWEEN"` | |
| `flex-wrap` | `wrap` | `layoutWrap` | `"WRAP"` | |
| `flex-wrap` | `nowrap` | `layoutWrap` | `"NO_WRAP"` | Default |
| `gap` | `<px>` | `itemSpacing` | number (px) | Single value = both axes |
| `row-gap` | `<px>` | `itemSpacing` | number (px) | Primary axis spacing |
| `column-gap` | `<px>` | `counterAxisSpacing` | number (px) | Requires `layoutWrap: "WRAP"` |

**Important:** Set `layoutMode` **before** setting sizing or spacing. Auto-layout changes how resize behaves.

---

## Sizing

| CSS Property | Figma API | Notes |
|-------------|-----------|-------|
| `width: <px>` | `node.resize(width, node.height)` | px values only; skip `%`, `auto`, `fit-content` |
| `height: <px>` | `node.resize(node.width, height)` | px values only |
| `min-width` | `node.minWidth` | Only on auto-layout frames |
| `max-width` | `node.maxWidth` | Only on auto-layout frames |
| `min-height` | `node.minHeight` | Only on auto-layout frames |
| `max-height` | `node.maxHeight` | Only on auto-layout frames |

**Resize interaction:** If auto-layout is set, `resize()` may be constrained by child content. Set layout mode and sizing mode first.

---

## Spacing (Padding)

| CSS Pattern | Figma Properties |
|------------|-----------------|
| `padding: 12px` | `paddingTop = paddingRight = paddingBottom = paddingLeft = 12` |
| `padding: 12px 24px` | `paddingTop = paddingBottom = 12`, `paddingRight = paddingLeft = 24` |
| `padding: 12px 24px 16px` | `paddingTop = 12`, `paddingRight = paddingLeft = 24`, `paddingBottom = 16` |
| `padding: 12px 24px 16px 8px` | `paddingTop = 12`, `paddingRight = 24`, `paddingBottom = 16`, `paddingLeft = 8` |
| `padding-top: <px>` | `paddingTop` | Individual overrides |
| `padding-right: <px>` | `paddingRight` | |
| `padding-bottom: <px>` | `paddingBottom` | |
| `padding-left: <px>` | `paddingLeft` | |

---

## Border Radius

| CSS Pattern | Figma Properties |
|------------|-----------------|
| `border-radius: 8px` | `cornerRadius = 8` | Uniform radius |
| `border-radius: 8px 4px` | `topLeftRadius = topRightRadius = 8`, `bottomRightRadius = bottomLeftRadius = 4` |
| `border-radius: 8px 4px 2px` | `topLeftRadius = 8`, `topRightRadius = bottomLeftRadius = 4`, `bottomRightRadius = 2` |
| `border-radius: 8px 4px 2px 0` | `topLeftRadius = 8`, `topRightRadius = 4`, `bottomRightRadius = 2`, `bottomLeftRadius = 0` |
| `border-radius: 50%` | `cornerRadius = min(width, height) / 2` | Requires knowing node dimensions |
| `border-radius: 9999px` | `cornerRadius = min(width, height) / 2` | Pill shape — same as 50% |
| `border-top-left-radius` | `topLeftRadius` | Individual overrides |
| `border-top-right-radius` | `topRightRadius` | |
| `border-bottom-right-radius` | `bottomRightRadius` | |
| `border-bottom-left-radius` | `bottomLeftRadius` | |

**Note:** When setting individual radii, first set `cornerRadius = figma.mixed`, then set each individual radius.

---

## Typography

| CSS Property | Figma Property | Notes |
|-------------|----------------|-------|
| `font-family` | `fontName.family` | Requires `await figma.loadFontAsync({ family, style })` before setting |
| `font-size` | `fontSize` | number (px) |
| `font-weight` | `fontName.style` | See weight → style mapping below |
| `line-height: <px>` | `lineHeight = { value: N, unit: "PIXELS" }` | |
| `line-height: <unitless>` | `lineHeight = { value: N * 100, unit: "PERCENT" }` | e.g. `1.21` → `{ value: 121, unit: "PERCENT" }` |
| `line-height: <percent>` | `lineHeight = { value: N, unit: "PERCENT" }` | e.g. `121%` → `{ value: 121, unit: "PERCENT" }` |
| `line-height: normal` | `lineHeight = { unit: "AUTO" }` | |
| `letter-spacing: <px>` | `letterSpacing = { value: N, unit: "PIXELS" }` | |
| `letter-spacing: <em>` | `letterSpacing = { value: N * 100, unit: "PERCENT" }` | |
| `text-align: left` | `textAlignHorizontal = "LEFT"` | |
| `text-align: center` | `textAlignHorizontal = "CENTER"` | |
| `text-align: right` | `textAlignHorizontal = "RIGHT"` | |
| `text-align: justify` | `textAlignHorizontal = "JUSTIFIED"` | |
| `text-decoration: underline` | `textDecoration = "UNDERLINE"` | |
| `text-decoration: line-through` | `textDecoration = "STRIKETHROUGH"` | |
| `text-transform: uppercase` | `textCase = "UPPER"` | |
| `text-transform: lowercase` | `textCase = "LOWER"` | |
| `text-transform: capitalize` | `textCase = "TITLE"` | |

### Font Weight → Style Name Mapping

| CSS `font-weight` | Figma `fontName.style` |
|-------------------|----------------------|
| `100` | `"Thin"` |
| `200` | `"Extra Light"` |
| `300` | `"Light"` |
| `400` / `normal` | `"Regular"` |
| `500` | `"Medium"` |
| `600` | `"Semi Bold"` |
| `700` / `bold` | `"Bold"` |
| `800` | `"Extra Bold"` |
| `900` | `"Black"` |

**Important:** Font loading is required before setting any typography properties:
```javascript
await figma.loadFontAsync({ family: "Inter", style: "Medium" });
```
Always load the font **before** setting `fontName`, `fontSize`, `lineHeight`, etc. If font loading fails (font not available in Figma), skip all typography writes for that node and warn.

---

## Colors

### CSS `var()` References → Figma Variable Binding

When a color property uses a CSS variable reference:

1. **Resolve the variable name:** `var(--button-bg-default)` → `button-bg-default`
2. **Find matching Figma variable:** Search local variables for a name matching the CSS var name (with path separators normalized: `-` ↔ `/`)
3. **Bind via `setBoundVariable`:**
   ```javascript
   const variable = await figma.variables.getLocalVariablesAsync('COLOR');
   const match = variable.find(v => v.name.replace(/\//g, '-') === cssVarName);
   if (match) {
     const fills = clone(node.fills);
     fills[0] = figma.variables.setBoundVariableForPaint(fills[0], 'color', match);
     node.fills = fills;
   }
   ```

### Raw Hex → Figma RGB

When a color is a raw hex value (not a `var()` ref):

```javascript
// Convert hex to Figma {r, g, b} (0-1 floats)
function hexToFigmaRGB(hex) {
  hex = hex.replace('#', '');
  return {
    r: parseInt(hex.substring(0, 2), 16) / 255,
    g: parseInt(hex.substring(2, 4), 16) / 255,
    b: parseInt(hex.substring(4, 6), 16) / 255
  };
}
```

### Color Property Mapping

| CSS Property | Figma Property | Notes |
|-------------|----------------|-------|
| `background-color` | `fills[0]` | Set as `SolidPaint`: `{ type: "SOLID", color: {r,g,b} }` |
| `color` | Text child `fills[0]` | Apply to text nodes within the component |
| `border-color` | `strokes[0]` | Set as `SolidPaint` |
| `opacity` | `opacity` | 0-1 float |

### CSS Variable Resolution Procedure

1. Parse `var(--name)` or `var(--name, fallback)` from the CSS value
2. Look up `--name` in the component's `:root` or local scope CSS
3. If the resolved value is another `var()`, follow the chain (max 5 levels)
4. Check if a Figma variable exists with a matching name → bind it
5. If no Figma variable match, use the resolved hex value as a raw color

---

## Unsupported Properties (Skip with Note)

These CSS properties have no direct Figma equivalent and should be **skipped** during push, with a note in the changeset:

| CSS Property | Reason |
|-------------|--------|
| `cursor` | No Figma equivalent (interaction behavior) |
| `outline` | Figma has no outline property (use strokes as workaround if needed) |
| `transition` | No Figma equivalent (animation) |
| `animation` | No Figma equivalent |
| `transform` | Partial support via `rotation` only |
| `box-shadow` | Use Figma effects API (not covered in v1) |
| `overflow` | Figma has `clipsContent` but mapping is lossy |
| `z-index` | Figma uses layer order, not z-index |
| `position` | Figma uses auto-layout or absolute positioning (different model) |
| `:hover` | Pseudo-state — no direct Figma equivalent |
| `:focus-visible` | Pseudo-state |
| `:active` | Pseudo-state |
| `:disabled` | Pseudo-state — map to variant if applicable |
| `::before` / `::after` | Pseudo-elements — no Figma equivalent |
| `@media` | Media queries — no Figma equivalent |

---

## Execution Order

When writing visual properties to a Figma node, execute in this order to avoid conflicts:

1. **Layout** — `layoutMode`, alignment, wrap (auto-layout changes sizing behavior)
2. **Sizing** — `resize()`, min/max constraints
3. **Spacing** — `padding*`, `itemSpacing`, `counterAxisSpacing`
4. **Border** — `cornerRadius` or individual radii
5. **Typography** — Load font first, then set all text properties (separate `figma_execute` call)
6. **Colors** — Fill and stroke binding (separate `figma_execute` call)

Group into three `figma_execute` calls:
- **Call 1:** Layout + sizing + spacing + border
- **Call 2:** Typography (after `loadFontAsync`)
- **Call 3:** Color fills and strokes (variable binding)

---

## Tailwind Utility Extraction (for push-components)

When the component uses Tailwind v4 (no CSS file), extract visual properties from JSX utility classes in the `.tsx` file. Parse `className={clsx(...)}` expressions and map utilities to Figma properties.

### Spacing Utilities

| Tailwind | CSS Equivalent | Figma Properties |
|----------|---------------|-----------------|
| `p-{n}` | `padding: {n*4}px` | All four `padding*` = n * 4 |
| `px-{n}` | `padding-left/right: {n*4}px` | `paddingLeft = paddingRight = n * 4` |
| `py-{n}` | `padding-top/bottom: {n*4}px` | `paddingTop = paddingBottom = n * 4` |
| `pt-{n}`, `pr-{n}`, `pb-{n}`, `pl-{n}` | Individual | Individual `padding*` = n * 4 |
| `gap-{n}` | `gap: {n*4}px` | `itemSpacing = n * 4` |

### Sizing Utilities

| Tailwind | Figma Property |
|----------|---------------|
| `h-{n}` | `resize(_, n * 4)` |
| `w-{n}` | `resize(n * 4, _)` |
| `min-w-[{n}px]` | `minWidth = n` |
| `max-w-[{n}px]` | `maxWidth = n` |
| `min-h-[{n}px]` | `minHeight = n` |
| `w-full` | `primaryAxisSizingMode = "FILL"` (in auto-layout parent) |

### Border Radius Utilities

| Tailwind | Figma `cornerRadius` |
|----------|---------------------|
| `rounded-sm` | 2 |
| `rounded` | 4 |
| `rounded-md` | 6 |
| `rounded-lg` | 8 |
| `rounded-xl` | 12 |
| `rounded-2xl` | 16 |
| `rounded-3xl` | 24 |
| `rounded-full` | `min(width, height) / 2` (pill) |
| `rounded-[{n}px]` | n |

### Typography Utilities

| Tailwind | Figma Property | Value |
|----------|---------------|-------|
| `text-xs` | `fontSize` | 12 |
| `text-sm` | `fontSize` | 14 |
| `text-base` | `fontSize` | 16 |
| `text-lg` | `fontSize` | 18 |
| `text-xl` | `fontSize` | 20 |
| `font-normal` | `fontName.style` | `"Regular"` |
| `font-medium` | `fontName.style` | `"Medium"` |
| `font-semibold` | `fontName.style` | `"Semi Bold"` |
| `font-bold` | `fontName.style` | `"Bold"` |
| `leading-none` | `lineHeight` | `{ value: 100, unit: "PERCENT" }` |
| `leading-tight` | `lineHeight` | `{ value: 125, unit: "PERCENT" }` |
| `leading-normal` | `lineHeight` | `{ value: 150, unit: "PERCENT" }` |
| `text-left` | `textAlignHorizontal` | `"LEFT"` |
| `text-center` | `textAlignHorizontal` | `"CENTER"` |
| `text-right` | `textAlignHorizontal` | `"RIGHT"` |

### Color Utilities (token-backed)

| Tailwind Pattern | Figma Action |
|-----------------|-------------|
| `bg-[var(--color-*)]` | `fills[0]` → resolve var → bind Figma variable or set raw hex |
| `text-[var(--color-*)]` | Text child `fills[0]` → resolve var |
| `border-[var(--color-*)]` | `strokes[0]` → resolve var |

### Layout Utilities

| Tailwind | Figma Property | Value |
|----------|---------------|-------|
| `flex` / `inline-flex` | `layoutMode` | `"HORIZONTAL"` |
| `flex-col` | `layoutMode` | `"VERTICAL"` |
| `items-center` | `counterAxisAlignItems` | `"CENTER"` |
| `items-start` | `counterAxisAlignItems` | `"MIN"` |
| `items-end` | `counterAxisAlignItems` | `"MAX"` |
| `items-stretch` | `counterAxisAlignItems` | `"STRETCH"` |
| `justify-center` | `primaryAxisAlignItems` | `"CENTER"` |
| `justify-start` | `primaryAxisAlignItems` | `"MIN"` |
| `justify-end` | `primaryAxisAlignItems` | `"MAX"` |
| `justify-between` | `primaryAxisAlignItems` | `"SPACE_BETWEEN"` |
| `flex-wrap` | `layoutWrap` | `"WRAP"` |

### Skip List (never extract for push)

These Tailwind utilities have no Figma equivalent — skip silently:
- `cursor-*`, `transition-*`, `outline-*`, `pointer-events-*`, `select-*`
- `data-[disabled]:*`, `data-[focused]:*` (state modifiers)
- `hover:*`, `focus:*`, `focus-visible:*`, `active:*` (pseudo-state modifiers)

---

## Component-Scoped Token Value Sync

Component CSS files may define `:root {}` variables that correspond to Figma variables. When the hex values diverge, `push-components` syncs them. This supplements `push-variables` (which only handles `design-tokens.css`).

### Resolution Procedure

1. **Parse `:root {}` block** in the component CSS file. Collect all custom property declarations whose values resolve to colors.
2. **Convert CSS var name to Figma variable path:**
   - Strip leading `--`: `--button-bg-default` → `button-bg-default`
   - Replace `-` with `/`: `button-bg-default` → `button/bg/default`
   - Try both slash-separated and dash-separated names to handle naming ambiguity
3. **Match against Figma variables:** Search `getLocalVariablesAsync('COLOR')` for a variable whose `name` matches.
4. **Compare values:** Normalize both to lowercase 6-digit hex. Figma RGB `{r,g,b}` (0-1 floats) → hex via `Math.round(v * 255).toString(16).padStart(2, '0')`.

### Write Procedure

```javascript
// For each variable with a value diff:
variable.setValueForMode(modeId, { r, g, b });
```

Convert hex to Figma RGB:
```javascript
function hexToRGB(hex) {
  hex = hex.replace('#', '');
  return {
    r: parseInt(hex.substring(0, 2), 16) / 255,
    g: parseInt(hex.substring(2, 4), 16) / 255,
    b: parseInt(hex.substring(4, 6), 16) / 255
  };
}
```

### Mode Handling

| CSS Block | Figma Mode Target |
|-----------|-------------------|
| `:root {}` | `collection.defaultModeId` (light/default) |
| `[data-theme="dark"] {}` | Second mode in `collection.modes` (match by name "Dark"/"dark" or positional fallback) |

- If the collection has only one mode, write all values to `defaultModeId`.
- If the collection has >2 modes, only update the modes that have corresponding CSS blocks. Do not touch other modes.
