# Workflow: push-components

Syncs component prop API, **visual CSS properties**, and **component-scoped token values** from code → Figma component. Maps TSX props to Figma component properties (BOOLEAN, TEXT, VARIANT), CSS properties (layout, sizing, spacing, border-radius, typography, colors) to Figma node properties across all variants, and `:root` CSS variable values to Figma variable values.

**Direction:** Code → Figma

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0  — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1  — [SCRIPT] Read component TSX, extract prop interface
[ ] Step 1b — [SCRIPT] Read component CSS: parse :root tokens + root class visual properties
[ ] Step 2  — [SCRIPT] Fetch Figma component + ALL variant visual states + variable values
[ ] Step 3  — [LLM]   Map TSX props → Figma property types
[ ] Step 4  — [LLM]   Compute unified diff (props + visual per-variant + token values)
[ ] Step 5  — [LLM]   GATE: Present unified changeset (3 sections)
[ ] Step 6a — [SCRIPT] Property writes (component-set level)
[ ] Step 6b — [SCRIPT] Visual writes (all variants, 3 batched calls)
[ ] Step 6c — [SCRIPT] Token value writes (variable setValueForMode)
[ ] Step 7  — [SCRIPT] Read-back verification (props + all variants + token values)
[ ] Step 8  — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design push-components <Name>` -->

---

## Step 1 — [SCRIPT] Read Component TSX

Read `<paths.components>/<Name>/<Name>.tsx`.

Extract the props interface:
- Interface name and which HTML element it extends
- All custom props with their TypeScript types
- Default values (from destructuring defaults or defaultProps)

---

## Step 1b — [SCRIPT] Read Component Visual Properties (Multi-Source)

Extract pushable visual properties from the component. The extraction strategy depends on the styling approach and whether the component wraps a library primitive.

### Source Detection

Check sources in this order:
1. **CSS file:** `<paths.components>/<Name>/<Name>.module.css` or `<Name>.css`
2. **TSX file:** `<paths.components>/<Name>/<Name>.tsx` (always exists)

If a CSS file exists, extract from CSS (primary) and supplement with TSX (for any Tailwind utilities mixed in).
If no CSS file exists (Tailwind-only), extract entirely from TSX.
If neither yields visual properties, continue with **prop-only mode** (Steps 3–8 skip visual and token sections).

### Dual-Source Extraction (shadcn-ui)

When `libraryBase === "shadcn-ui"`, the component has two source files:
1. **DS wrapper TSX** — `<paths.components>/<Name>/<Name>.tsx` — contains `cn()` override classes with token-backed values
2. **shadcn source file** — `<componentLibrary.shadcnSourceDir>/<name>.tsx` — contains `cva` base + variant definitions

Extraction strategy:
1. **DS wrapper TSX** — apply the full "Extract from TSX file (Tailwind utilities)" procedure below to the DS wrapper's `cn()` call. This extracts base utilities, conditional variant blocks, and token-backed classes. All parsed visual properties are pushable.
2. **shadcn source file** — extract `cva` base + variant definitions for classification only (not for pushing).
3. **Merge:** DS wrapper values take precedence. Classify each extracted value:
   - `token-backed` (contains `var(--color-*)` or maps to a bridge variable) → **push**
   - `ds-authored` (any utility in DS wrapper — base or variant — that differs from or is absent in shadcn source) → **push**
   - `library-default` (from shadcn source, not overridden by DS wrapper) → **skip** with note
   - `behavioral` (cursor, transition) → **skip**

The DS wrapper's `cn()` classes ARE the component's visual spec — base utilities (sizing, spacing, layout, typography, radius) and token-backed colors alike. All must be parsed, diffed against Figma, and pushed when they differ.

### Extract from CSS file (when present)

#### Component-Scoped Tokens

Parse any `:root {}` block for custom property declarations:

```
componentTokens: {
  "--button-bg-default": "#16A34A",
  "--button-bg-hover": "#15803D",
  "--button-text": "#FFFFFF"
}
```

If the value is a `var()` reference, resolve it to the final hex value by following the chain (max 5 levels). Only collect properties whose values resolve to colors (hex, rgb, hsl).

If no `:root {}` block exists, set `componentTokens` to empty — this is normal.

#### Visual Properties — All Rules (not just root class)

Parse **all CSS rules** in the file. For each property, record:

```
{
  cssProperty: "background-color",
  rawValue: "var(--color-component-button-primary-bg)",
  resolvedValue: null,
  isVarRef: true,
  varName: "--color-component-button-primary-bg",
  selector: ".primary",
  variantMapping: "appearance=primary"
}
```

**Classification by selector:**
- **Root class** (`.root`, `.ds-button`, first class): base properties → apply to all Figma variants
- **Variant sub-classes** (`.primary`, `.secondary`, `.size-sm`): variant-specific properties → map to matching Figma variant child
- **Pseudo-state selectors** (`:hover`, `:focus-visible`, `:disabled`): skip (no Figma equivalent)
- **Behavioral properties** (`cursor`, `transition`, `outline`, `pointer-events`): skip

#### Variant Mapping

Map CSS variant selectors to Figma variant children:
- `.primary` or `.variant-primary` or `.ds-button-primary` → Figma variant with `appearance=primary` (or matching axis)
- `.secondary` → `appearance=secondary`
- `.size-sm` → `size=sm`

The mapping uses the prop name from the TSX interface (read in Step 1) and the variant value from the class name.

### Extract from TSX file (Tailwind utilities)

When no CSS file exists, or to supplement CSS extraction. **Applies to all library modes** (none, base-ui, shadcn-ui) when `styling.approach` is `tailwind-v4`.

Parse `className={cn(...)}` or `className={clsx(...)}` expressions in the TSX. Extract **all** Tailwind utilities using the mapping table in `_shared/css-to-figma-visual-map.md` (Tailwind Utility Extraction section). Build a structured visual property set:

**1. Base utility classes** (outside conditional blocks) → apply to all Figma variants. Parse each utility into its Figma property equivalent:
- **Sizing:** `h-16` → height: 64, `w-24` → width: 96, `h-[48px]` → height: 48
- **Spacing:** `px-4` → paddingLeft/Right: 16, `py-2` → paddingTop/Bottom: 8, `p-3` → all padding: 12
- **Border:** `rounded-lg` → cornerRadius: 8, `rounded-[12px]` → cornerRadius: 12
- **Layout:** `items-center` → counterAxisAlignItems: CENTER, `justify-center` → primaryAxisAlignItems: CENTER
- **Typography:** `font-medium` → fontStyle: Medium, `text-base` → fontSize: 16, `leading-[121%]` → lineHeight: 121%

These base utilities ARE the component's visual spec. They MUST be diffed against Figma's current values in Step 4 and pushed when they differ.

**2. Conditional blocks → variant mapping:**
```tsx
appearance === 'primary' && [
  'bg-[var(--color-component-button-primary-bg)]',
  'text-[var(--color-component-button-primary-content)]',
]
```
Properties inside conditional blocks map to the corresponding Figma variant child.

**3. Token extraction from arbitrary values:**
Scan for `var(--color-*)` inside Tailwind arbitrary value brackets (`bg-[var(--...)]`, `text-[var(--...)]`, `border-[var(--...)]`). These are token-backed color values — always pushable.

**4. State modifiers** (`hover:*`, `disabled:*`, `focus-visible:*`, `data-[*]:*`) → **skip** (pseudo-states, no Figma equivalent).

### Skip List (all approaches)

Never extract for push:
- `cursor`, `transition`, `outline`, `pointer-events`, `user-select` (behavioral)
- `display`, `opacity` when in disabled/state context
- `:hover`, `:focus-visible`, `:disabled`, `:active` pseudo-state rules
- `::before`, `::after` pseudo-elements
- `@media` queries
- Tailwind state modifiers: `hover:*`, `focus:*`, `data-[disabled]:*`

Refer to the full mapping:
<!-- shared: _shared/css-to-figma-visual-map.md -->

---

## Step 2 — [SCRIPT] Fetch Figma Component + All Variants + Variable Values

```
figma_search_components(query: "<Name>")
```

Record the nodeId. Then fetch current properties, **all variant visual states**, and variable values:

### Variant Visual State

Property definitions (VARIANT, BOOLEAN, TEXT) live on the COMPONENT_SET. Visual properties (fills, padding, cornerRadius, typography) live on each variant child independently. The same root-class CSS values apply to all variants.

```javascript
// via figma_execute
const node = await figma.getNodeByIdAsync('<nodeId>');

// For COMPONENT_SET: iterate children. For plain COMPONENT: single-element array.
const targets = node.type === 'COMPONENT_SET' ? node.children : [node];

const result = {
  type: node.type,
  componentPropertyDefinitions: node.componentPropertyDefinitions,
  variants: []
};

for (const child of targets) {
  const entry = {
    nodeId: child.id,
    variantName: child.name, // e.g. "State=Default"
    width: child.width,
    height: child.height,
    layoutMode: child.layoutMode,
    primaryAxisAlignItems: child.primaryAxisAlignItems,
    counterAxisAlignItems: child.counterAxisAlignItems,
    layoutWrap: child.layoutWrap,
    itemSpacing: child.itemSpacing,
    counterAxisSpacing: child.counterAxisSpacing,
    paddingTop: child.paddingTop,
    paddingRight: child.paddingRight,
    paddingBottom: child.paddingBottom,
    paddingLeft: child.paddingLeft,
    cornerRadius: child.cornerRadius,
    topLeftRadius: child.topLeftRadius,
    topRightRadius: child.topRightRadius,
    bottomRightRadius: child.bottomRightRadius,
    bottomLeftRadius: child.bottomLeftRadius,
    fills: child.fills,
    strokes: child.strokes,
    fillBindings: child.fills.map(f => f.boundVariables?.color || null),
    strokeBindings: child.strokes.map(s => s.boundVariables?.color || null),
    opacity: child.opacity,
    minWidth: child.minWidth,
    maxWidth: child.maxWidth,
    minHeight: child.minHeight,
    maxHeight: child.maxHeight,
  };

  // Text child typography per variant
  const textNodes = child.findAll(n => n.type === 'TEXT');
  if (textNodes.length > 0) {
    const t = textNodes[0];
    await figma.loadFontAsync(t.fontName);
    entry.textChild = {
      fontFamily: t.fontName.family,
      fontStyle: t.fontName.style,
      fontSize: t.fontSize,
      lineHeight: t.lineHeight,
      letterSpacing: t.letterSpacing,
      textAlignHorizontal: t.textAlignHorizontal,
      textDecoration: t.textDecoration,
      textCase: t.textCase,
      fills: t.fills,
      fillBindings: t.fills.map(f => f.boundVariables?.color || null),
    };
  }

  result.variants.push(entry);
}

return result;
```

### Variable Values (for token sync)

If `componentTokens` is non-empty (from Step 1b), also fetch all COLOR variables and their current values:

```javascript
// via figma_execute (can be combined with the variant read above)
const colorVars = await figma.variables.getLocalVariablesAsync('COLOR');
const collections = await figma.variables.getLocalVariableCollectionsAsync();

const varMap = {};
for (const v of colorVars) {
  const col = collections.find(c => c.variableIds.includes(v.id));
  if (!col) continue;
  varMap[v.name] = {
    id: v.id,
    collectionId: col.id,
    defaultModeId: col.defaultModeId,
    modes: col.modes,
    valuesByMode: v.valuesByMode
  };
}

return varMap;
```

Build a lookup: `figmaVarName → { id, collectionId, defaultModeId, modes, currentValue (hex) }`.

If `componentTokens` is empty, skip this fetch entirely.

---

## Step 3 — [LLM] Map TSX Props → Figma Property Types

Apply the type mapping:

| TSX Type | Figma Property Type | Notes |
|----------|-------------------|-------|
| `boolean` | `BOOLEAN` | Direct mapping |
| String union (`'primary' \| 'secondary'`) | `VARIANT` | Each union member becomes a variant value |
| `string` | `TEXT` | General text content |
| Icon/component ref (`LucideIcon`, `ReactNode`) | `INSTANCE_SWAP` | Component swap |
| `number` | Skip | No Figma equivalent |
| Complex objects | Skip | No Figma equivalent |

Skip props inherited from HTML element interface (they're not custom component properties).

---

## Step 4 — [LLM] Compute Unified Diff

Compare mapped code props, visual properties **per variant**, and component-scoped token values against Figma state.

### Property Diff (same as v1)
- **Additions** — code props with no matching Figma property
- **Updates** — props where type or default value differs
- **Deletions** — Figma properties with no matching code prop (flagged, not auto-deleted)
- **Unchanged** — matching on both sides

### Visual Diff — Per Variant

Diff CSS values against **each variant** from Step 2. The same root-class CSS values apply to all variants (root class = default/base state).

Compare each parsed CSS property against the corresponding Figma node property using the mapping from `_shared/css-to-figma-visual-map.md`.

Categorize visual changes by type:
- **Layout** — `layoutMode`, alignment, wrap, gap
- **Sizing** — width, height, min/max constraints
- **Spacing** — padding values
- **Border** — corner radius
- **Typography** — font family, size, weight, line-height, etc.
- **Color** — fills, strokes, opacity

For each visual property:
- **Match** — CSS value maps to current Figma value → unchanged
- **Diff** — CSS value maps to a different Figma value → update
- **New** — CSS specifies a value, Figma has default/none → addition
- **Variable-bound** — fill/stroke has a `boundVariables` binding (from Step 2 `fillBindings`/`strokeBindings`). Check if the bound variable resolves to the same value as the CSS token:
  - **Same value:** classify as unchanged (already in sync)
  - **Different value:** classify as `action: skip-variable-bound`. Do NOT update the fill/stroke — log: `"Skipping: bound to variable '<name>'. Use /design push-variables to update variable values instead."`
  - **`--force-overwrite-bindings` flag:** override — proceed with write but log explicit warning
- **Unsupported** — CSS property has no Figma equivalent → `action: skip`

If all variants need identical changes, collapse to "All variants:" to reduce noise. Only expand per-variant when diffs diverge (e.g. one variant already has the correct value).

### Token Value Diff

For each entry in `componentTokens` (from Step 1b):

1. **Convert CSS var name to Figma path:** `--button-bg-default` → `button/bg/default` (strip leading `--`, replace `-` with `/`)
2. **Find matching Figma variable** in the variable map from Step 2. Try both `button/bg/default` (slash-separated) and `button-bg-default` (dash-separated) to handle naming ambiguity.
3. **Compare hex values** (normalize both to lowercase 6-digit hex)
4. **Classify:** `match` (values identical), `value-diff` (values differ → update), or `no-figma-variable` (no matching variable in Figma → skip with warning)

If `componentTokens` is empty, skip this section entirely.

---

## Step 5 — [LLM] GATE: Present Unified Changeset

<!-- shared: _shared/figma-write-preflight.md -->
<!-- shared: _shared/recency-check.md -->

Before presenting the changeset, run the push-direction recency check:
1. Compare `registry.components[name].lastSyncedAt` vs `lastPushedAt` — if no push since last sync, include the recency note suggesting a pull first.
2. Run git-based human edit detection against `<paths.components>/<ComponentName>/`. If human commits found, include the code-edits-detected warning with commit subjects.

Include any warnings above the changeset sections.

Present property, visual, and token changes in a single changeset with up to three sections:

```
Push Component: <Name>

═══ PROPERTY CHANGES ═══
  + 2 properties to add
    "showIcon" (BOOLEAN, default: true)
    "label" (TEXT, default: "Button")
  ~ 1 property to update
    "variant" default: "primary" → "secondary"
  - 1 Figma property not in code (will NOT be deleted)
    "deprecated_flag" (BOOLEAN)
  = 3 unchanged

═══ VISUAL CHANGES (2 variants) ═══
  All variants:
    Layout:
      ~ layoutMode: NONE → HORIZONTAL (from display: inline-flex)
      ~ counterAxisAlignItems: MIN → CENTER (from align-items: center)
      ~ primaryAxisAlignItems: MIN → CENTER (from justify-content: center)
    Sizing:
      ~ height: 100 → 48 (from height: 48px)
    Spacing:
      ~ paddingTop: 8 → 12 (from padding: 12px 24px)
      ~ paddingRight: 16 → 24
      ~ paddingBottom: 8 → 12
      ~ paddingLeft: 16 → 24
    Border:
      ~ cornerRadius: 8 → 50 (from border-radius: 50px)
    Typography:
      = fontFamily: Inter (unchanged)
      ~ fontStyle: Regular → Medium (from font-weight: 500)
      = fontSize: 16 (unchanged)
      ~ lineHeight: AUTO → 121% (from line-height: 1.21)
    Color:
      ~ fills[0]: bind to var "button-bg-default" (from background-color: var(--button-bg-default))
      ~ text fills[0]: bind to var "button-text" (from color: var(--button-text))

═══ TOKEN VALUE CHANGES ═══
  ~ button/bg/default: #7C3AED → #16A34A
  ~ button/bg/hover: #6D28D9 → #15803D
  = button/text: #FFFFFF (unchanged)

═══ SKIPPED (variable-bound) ═══
  fills[0] on State=Default, appearance=primary: bound to "button/primary-bg"
  fills[0] on State=Hover, appearance=primary: bound to "button/primary-bg-hover"
  text fills[0] on State=Default: bound to "button/text"
  → Use /design push-variables to update these values

═══ SKIPPED (unsupported) ═══
  cursor: pointer — no Figma equivalent
  border: none — skip (no visual border to set)
  :hover, :focus-visible, :disabled — pseudo-states not supported

Proceed? (approve / cancel)
```

**Collapsed vs expanded variants:** When all variants need identical changes (the common case — root-class CSS applies uniformly), use "All variants:" as shown above. When diffs diverge per variant, expand:

```
═══ VISUAL CHANGES (2 variants) ═══
  State=Default:
    ~ height: 100 → 48
  State=Hover:
    ~ height: 100 → 48
    ~ fills[0]: different base color (override will be applied)
```

**Section visibility:**
- If there are no property changes AND no visual changes AND no token changes, report "No changes to push" and stop.
- If there are only property changes (no CSS file), show only the PROPERTY CHANGES section.
- If there are only visual changes (no prop diff, no tokens), show only the VISUAL CHANGES section.
- Show TOKEN VALUE CHANGES only when `componentTokens` is non-empty and at least one value differs.

---

## Step 6a — [SCRIPT] Property Writes

Property definitions live on the COMPONENT_SET node (or the COMPONENT node for non-variant components). These are written once, not per-variant.

**For additions:**
Use `figma_add_component_property` or `figma_execute` fallback:
```javascript
const node = await figma.getNodeByIdAsync('<nodeId>');
node.addComponentProperty('showIcon', 'BOOLEAN', true);
```

**For updates:**
Use `figma_edit_component_property` or `figma_execute`:
```javascript
const node = await figma.getNodeByIdAsync('<nodeId>');
node.editComponentProperty('variant#<suffix>', { defaultValue: 'secondary' });
```

**For deletions (only with `--delete` flag):**
Use `figma_delete_component_property` or `figma_execute`:
```javascript
node.deleteComponentProperty('deprecated_flag#<suffix>');
```

Note: Property names in Figma include `#nodeId` suffixes. Always read current property definitions to get the full suffixed names before edit/delete.

---

## Step 6b — [SCRIPT] Visual Writes (All Variants)

Execute visual changes via `figma_execute` in three batched calls, following the execution order from the mapping fragment. **Each call processes ALL variant nodeIds** — the same root-class CSS values apply to every variant.

<!-- shared: _shared/css-to-figma-visual-map.md -->

**Call 1 — Layout + Sizing + Spacing + Border:**
```javascript
const nodeIds = ['1:33', '1:35']; // all variant children from Step 2
for (const id of nodeIds) {
  const node = await figma.getNodeByIdAsync(id);

  // 1. Layout (set FIRST — affects sizing behavior)
  node.layoutMode = "HORIZONTAL";
  node.counterAxisAlignItems = "CENTER";
  node.primaryAxisAlignItems = "CENTER";
  node.itemSpacing = 0;

  // 2. Sizing (after layout mode is set)
  node.resize(width, height);

  // 3. Spacing
  node.paddingTop = 12;
  node.paddingRight = 24;
  node.paddingBottom = 12;
  node.paddingLeft = 24;

  // 4. Border radius
  node.cornerRadius = 50;
}
return { success: true, updated: nodeIds.length };
```

**Call 2 — Typography (requires font loading):**
```javascript
const nodeIds = ['1:33', '1:35'];
await figma.loadFontAsync({ family: "Inter", style: "Medium" });
for (const id of nodeIds) {
  const node = await figma.getNodeByIdAsync(id);
  const textNodes = node.findAll(n => n.type === 'TEXT');
  if (textNodes.length > 0) {
    const t = textNodes[0];
    await figma.loadFontAsync(t.fontName); // load current font before changing
    t.fontName = { family: "Inter", style: "Medium" };
    t.fontSize = 16;
    t.lineHeight = { value: 121, unit: "PERCENT" };
  }
}
return { success: true, updated: nodeIds.length };
```

**Call 3 — Colors (variable binding or raw fills, with boundVariables guard):**

Before writing any fill or stroke, check for existing variable bindings:
1. Read `node.fills[0].boundVariables?.color` (or equivalent for strokes/text fills)
2. **If a binding exists:** skip the fill write. Log: `"Skipping fill on <variantName>: bound to variable '<boundVarName>'. Use /design push-variables to update variable values instead."`
3. **If `--force-overwrite-bindings` flag is set:** proceed with write but log explicit warning
4. **If no binding exists:** push normally (existing behavior below)

```javascript
const nodeIds = ['1:33', '1:35'];
const colorVars = await figma.variables.getLocalVariablesAsync('COLOR');
const skipped = [];
const updated = [];

for (const id of nodeIds) {
  const node = await figma.getNodeByIdAsync(id);

  // Background fill — check for existing variable binding first
  const existingBgBinding = node.fills?.[0]?.boundVariables?.color;
  if (existingBgBinding && !forceOverwriteBindings) {
    skipped.push({ node: node.name, property: 'fills[0]', boundTo: existingBgBinding.id });
  } else {
    const bgVar = colorVars.find(v => v.name.replace(/\//g, '-') === 'button-bg-default');
    if (bgVar) {
      const fills = JSON.parse(JSON.stringify(node.fills));
      fills[0] = figma.variables.setBoundVariableForPaint(fills[0], 'color', bgVar);
      node.fills = fills;
      updated.push({ node: node.name, property: 'fills[0]' });
    }
  }

  // Text fill — check for existing variable binding first
  const textNodes = node.findAll(n => n.type === 'TEXT');
  if (textNodes.length > 0) {
    const t = textNodes[0];
    const existingTextBinding = t.fills?.[0]?.boundVariables?.color;
    if (existingTextBinding && !forceOverwriteBindings) {
      skipped.push({ node: node.name, property: 'text fills[0]', boundTo: existingTextBinding.id });
    } else {
      const textVar = colorVars.find(v => v.name.replace(/\//g, '-') === 'button-text');
      if (textVar) {
        await figma.loadFontAsync(t.fontName);
        const textFills = JSON.parse(JSON.stringify(t.fills));
        textFills[0] = figma.variables.setBoundVariableForPaint(textFills[0], 'color', textVar);
        t.fills = textFills;
        updated.push({ node: node.name, property: 'text fills[0]' });
      }
    }
  }
}
return { success: true, updated, skipped };
```

If font loading fails in Call 2, log a warning and continue — don't block Call 3.
If variable binding fails in Call 3 (no matching Figma variable), fall back to raw hex color.

**Large component sets (>10 variants):** Batch variants into groups of 10 per `figma_execute` call to avoid timeouts. Each group is a separate call with the same logic.

---

## Step 6c — [SCRIPT] Token Value Writes

If the token value diff (Step 4) found any `value-diff` entries, update the Figma variable values:

```javascript
// via figma_execute
const colorVars = await figma.variables.getLocalVariablesAsync('COLOR');
const collections = await figma.variables.getLocalVariableCollectionsAsync();

// Updates from the diff — CSS var name converted to Figma path
const updates = {
  'button/bg/default': { r: 0.086, g: 0.639, b: 0.290 },  // #16A34A
  'button/bg/hover':   { r: 0.082, g: 0.502, b: 0.239 },   // #15803D
};

const results = [];
for (const v of colorVars) {
  if (updates[v.name]) {
    const col = collections.find(c => c.variableIds.includes(v.id));
    if (col) {
      v.setValueForMode(col.defaultModeId, updates[v.name]);
      results.push({ name: v.name, status: 'updated' });
    }
  }
}
return results;
```

**Mode handling:**
- `:root` CSS block → write to the collection's `defaultModeId` (light/default mode)
- `[data-theme="dark"]` CSS block → write to the second mode (if the collection has 2+ modes). Match the mode by checking `collection.modes` for a mode named "Dark", "dark", or the second entry.
- If a component CSS file has both `:root` and `[data-theme="dark"]` blocks, write values for both modes in the same `figma_execute` call.
- If the collection has only one mode, write to `defaultModeId` regardless of which CSS block the value came from.

**Hex to Figma RGB conversion:**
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

If `componentTokens` is empty or no values differ, skip this step entirely.

---

## Step 7 — [SCRIPT] Read-Back Verification

Read back component properties, visual state of **every variant child**, and token values:

```javascript
// via figma_execute
const node = await figma.getNodeByIdAsync('<nodeId>');
const targets = node.type === 'COMPONENT_SET' ? node.children : [node];

const result = {
  componentPropertyDefinitions: node.componentPropertyDefinitions,
  variants: []
};

for (const child of targets) {
  const entry = {
    nodeId: child.id,
    variantName: child.name,
    width: child.width,
    height: child.height,
    layoutMode: child.layoutMode,
    primaryAxisAlignItems: child.primaryAxisAlignItems,
    counterAxisAlignItems: child.counterAxisAlignItems,
    paddingTop: child.paddingTop,
    paddingRight: child.paddingRight,
    paddingBottom: child.paddingBottom,
    paddingLeft: child.paddingLeft,
    cornerRadius: child.cornerRadius,
    fills: child.fills,
    strokes: child.strokes,
  };

  const textChildren = child.findAll(n => n.type === 'TEXT');
  if (textChildren.length > 0) {
    const t = textChildren[0];
    entry.textChild = {
      fontFamily: t.fontName.family,
      fontStyle: t.fontName.style,
      fontSize: t.fontSize,
      lineHeight: t.lineHeight,
      fills: t.fills,
    };
  }

  result.variants.push(entry);
}

return result;
```

If token values were updated in Step 6c, also read back the variable values:

```javascript
// via figma_execute (separate call or combined)
const colorVars = await figma.variables.getLocalVariablesAsync('COLOR');
const collections = await figma.variables.getLocalVariableCollectionsAsync();

const updatedVarNames = ['button/bg/default', 'button/bg/hover']; // from Step 6c
const tokenReadback = {};
for (const v of colorVars) {
  if (updatedVarNames.includes(v.name)) {
    const col = collections.find(c => c.variableIds.includes(v.id));
    tokenReadback[v.name] = {
      value: v.valuesByMode[col.defaultModeId],
      status: 'read'
    };
  }
}
return tokenReadback;
```

Verify all additions and updates are reflected — property changes, visual changes per variant, and token values.

Report:
```
Write verification:
  Properties: ✓ N confirmed, ✗ N mismatched
  Visual (State=Default): ✓ N confirmed, ✗ N mismatched
  Visual (State=Hover):   ✓ N confirmed, ✗ N mismatched
  Token values: ✓ 2 confirmed, ✗ 0 mismatched
```

If any mismatches: retry the failed writes once. If still mismatched after retry, report as warning and continue.

---

## Step 8 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Update component entry:
```json
{
  "lastPushedAt": "<ISO timestamp>",
  "syncedBy": "push-components",
  "pushedProperties": ["props", "visual"]
}
```

The `pushedProperties` field records what was actually pushed in this run:
- `["props"]` — prop-only mode (no CSS file found)
- `["visual"]` — visual-only mode (no prop changes, no token changes)
- `["props", "visual"]` — props + visual
- `["props", "visual", "tokens"]` — all three
- `["visual", "tokens"]` — visual + token values (no prop changes)

Commit message format:
- Props only: `chore: push <Name> component properties to Figma`
- Visual only: `chore: push <Name> visual properties to Figma`
- Visual + tokens: `chore: push <Name> visual properties + token values to Figma`
- All: `chore: push <Name> component properties + visual + tokens to Figma`

---

## Error Handling

| Condition | Action |
|---|---|
| Component not found in code | Stop: "No component '<Name>' found" |
| Component not found in Figma | Stop: "No Figma component matching '<Name>'. Create it first in Figma." |
| No CSS file found | Continue in prop-only mode (v1 behavior) |
| CSS file has no root class rule | Warn and continue in prop-only mode |
| Property type not mappable | Skip with warning |
| CSS property unsupported | Skip with note in changeset |
| `figma_add_component_property` denied | Fall back to `figma_execute` |
| Font loading fails | Skip typography writes; warn and continue with other visual writes |
| Variable binding fails | Fall back to raw hex color |
| `resize()` fails (auto-layout constraint) | Warn; try setting sizing mode first |
| Read-back mismatch | Retry once; warn if still mismatched |
| VARIANT prop with too many values | Warn (Figma has variant count limits) |
| No changes to push (props, visual, or tokens) | Report "No changes to push" and stop |
| Large component set (>10 variants) | Batch variants into groups of 10 per `figma_execute` call |
| Token name collision (`-` vs `/` ambiguity) | Try both `button/bg/default` and `button-bg-default` as Figma names |
| No matching Figma variable for component token | Skip with warning in changeset |
| Multi-mode collection (>2 modes) | Only update modes with corresponding CSS blocks (`:root` and `[data-theme="dark"]`) |
