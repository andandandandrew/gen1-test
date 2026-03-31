# UniWind + Storybook Setup Notes for Skill Author

> **Purpose:** Technical reference documenting all issues encountered and their solutions when setting up UniWind v1.6.1 in a React Native (Expo) project during `/design init`. Use this to update the `rn-uniwind` profile, init workflow, and `add-component` skill.
>
> **Project:** React Native 0.81.5 + Expo 54 + UniWind 1.6.1 + Tailwind CSS v4.2.1
>
> **Date:** 2026-03-30

---

## 1. UniWind Scanner Bug & Required Patch

### Problem

UniWind v1.6.1's Metro transformer (`node_modules/uniwind/dist/metro/metro-transformer.cjs`, line 1557) hardcodes `pattern: "**/*"` in its `@tailwindcss/oxide` scanner configuration:

```javascript
// node_modules/uniwind/dist/metro/metro-transformer.cjs:1552-1561
const scanner = new oxide.Scanner({
  sources: [
    ...compiler.sources,
    {
      negated: false,
      pattern: "**/*",          // ← BUG: scans entire project root
      base: path.dirname(cssPath)
    }
  ]
});
```

This scans the **entire project root** — including `.claude/`, `docs/`, markdown files, and any other non-source files. The scanner extracts junk text as class name candidates:
- `var(--...)` from documentation → generates `.bg-\[var\(--\.\.\.\)\]`
- `1.5` from prose → generates `.gap-1\.5`
- `bg-[var(--color-*)]` from examples → generates `.bg-\[var\(--color-\*\)\]`

Tailwind CSS generates CSS rules with **escaped selectors** for these (e.g., `.gap-1\.5 { gap: 6px; }`). UniWind's own `ProcessorBuilder` uses lightningcss to parse this CSS back into RN styles, and lightningcss **crashes** on escaped selectors or unsupported tokens:

```
SyntaxError: Unexpected token Delim('.')    # from escaped dots in candidates like "1.5"
SyntaxError: Unexpected token Delim('*')    # from glob patterns or CSS wildcards in markdown
  at ProcessorBuilder.transform (metro-transformer.cjs:1360:18)
```

**Note:** Restricting the scanner to `{src,app}/**/*` (directories only) is insufficient if non-code files (`.md`, `.json`) exist inside those directories. The scanner must be restricted to **source code file extensions** to fully eliminate junk candidates.

### Fix (v2 — file-extension restriction)

The initial fix patched the scanner pattern from `"**/*"` to `"{src,app}/**/*"`. This helped but was **insufficient** — markdown files inside `src/` (e.g., `src/design-system/docs/uniwind-setup-notes.md`) contain CSS snippets, class name examples, and glob patterns with `*` characters. The scanner extracts these as class candidates, Tailwind generates CSS rules with `*` selectors (e.g., `.\*`), and lightningcss crashes:

```
SyntaxError in global.css: Unexpected token Delim('*')
  at ProcessorBuilder.transform (metro-transformer.cjs:1360:18)
```

The correct fix restricts the scanner to **code files only**: `"{src,app}/**/*.{ts,tsx,js,jsx}"`. This excludes `.md`, `.json`, `.mjs`, and any other non-component files that may contain junk candidates.

**`scripts/patch-uniwind.js`:**
```javascript
#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const file = path.resolve(__dirname, '../node_modules/uniwind/dist/metro/metro-transformer.cjs');

if (!fs.existsSync(file)) {
  console.log('patch-uniwind: skipped (uniwind not installed)');
  process.exit(0);
}

let content = fs.readFileSync(file, 'utf-8');
const original = 'pattern: "**/*"';
const patched = 'pattern: "{src,app}/**/*.{ts,tsx,js,jsx}"';

if (content.includes(patched)) {
  console.log('patch-uniwind: already patched');
  process.exit(0);
}

// Reset previous v1 patch if present
const previousPatch = 'pattern: "{src,app}/**/*"';
if (content.includes(previousPatch)) {
  content = content.replace(previousPatch, original);
}

if (!content.includes(original)) {
  console.warn('patch-uniwind: could not find pattern to patch — UniWind version may have changed');
  process.exit(0);
}

content = content.replace(original, patched);
fs.writeFileSync(file, content, 'utf-8');
console.log('patch-uniwind: patched scanner pattern to "{src,app}/**/*.{ts,tsx,js,jsx}"');
```

**`package.json` script:**
```json
"postinstall": "node scripts/patch-uniwind.js"
```

### Verification

With the v2 patch (`.{ts,tsx,js,jsx}` extension filter): scanner only processes source code files, eliminating junk candidates from `.md`, `.json`, and `.mjs` files. lightningcss parses successfully with no `Delim('*')` or `Delim('.')` errors. App bundles without errors.

### Note on `@source` and `source()`

Neither `@source "./src"` nor `@import 'tailwindcss/utilities' source('./src')` is supported in UniWind's bundled `@tailwindcss/node` v4.2.1. Both produce `SyntaxError: Unexpected token Function("source")`. The scanner restriction **must** be done via the postinstall patch, not via CSS directives.

### Impact on skill

The init workflow (Phase 2 scaffold) must:
1. Generate `scripts/patch-uniwind.js`
2. Add `"postinstall": "node scripts/patch-uniwind.js"` to `package.json` scripts
3. Run `npm install` (or equivalent) to trigger the postinstall
4. Document this as a known UniWind v1.6.1 limitation

---

## 2. `global.css` — Correct Import Chain

### Problem

The skill profile initially suggested `@import 'uniwind';` as the sole import. This fails:

| Attempted `global.css` | Result |
|---|---|
| `@import 'uniwind';` alone | `Error: --spacing theme variable not found` — UniWind's `uniwind.css` uses `--spacing(...)` functions requiring the Tailwind theme |
| `@import 'tailwindcss/theme.css';` + tokens + uniwind | Bundles successfully but **empty stylesheet** — no utility classes generated (theme.css provides variables but not the utility layer) |
| `@import 'tailwindcss';` + tokens + uniwind | `SyntaxError: Unexpected token Delim('.')` — full Tailwind import generates preflight CSS with selectors like `::backdrop`, `*, ::before, ::after` that crash `ProcessorBuilder` |
| `@import 'tailwindcss/theme.css';` + `@import 'tailwindcss/utilities';` + tokens + uniwind | **Works** (with scanner patch) |

### Working configuration

```css
@import 'tailwindcss/theme.css';
@import 'tailwindcss/utilities';
@import './src/design-system/tokens/build/css/design-tokens.css';
@import 'uniwind';
```

**Order matters:**

1. **`tailwindcss/theme.css`** — provides default Tailwind theme variables (`--color-red-500`, `--spacing-*`, `--font-sans`, etc.) that UniWind's custom utilities depend on
2. **`tailwindcss/utilities`** — enables the utility generation layer so `compiler.build(candidates)` produces CSS class rules (`.flex-1 { flex: 1; }`, etc.). Without this, only `:root` variable declarations are emitted and the stylesheet is empty
3. **`design-tokens.css`** — project design tokens with `:root` CSS custom properties AND `@theme inline` block that registers custom tokens as Tailwind theme extensions (see Section 4)
4. **`uniwind`** — custom variants (`ios:`, `android:`, `active:`, `dark:`, `disabled:`, etc.) and safe area utilities (`p-safe`, `h-screen-safe`, etc.)

### Critical constraints

- `@import 'tailwindcss'` (the full meta-import) must **NOT** be used — it includes preflight/reset CSS with complex selectors that crash UniWind's `ProcessorBuilder`
- `@import 'tailwindcss/preflight'` must also **NOT** be used — same issue
- Only `tailwindcss/theme.css` and `tailwindcss/utilities` are safe sub-imports for UniWind native

### Impact on skill

Phase 2 scaffold must generate `global.css` with exactly this 4-line import chain. The `rn-uniwind` profile should document that `@import 'tailwindcss'` is not compatible with UniWind's native CSS parser.

---

## 3. Component Imports — `uniwind/components` Not `react-native`

### Problem

Standard React Native components (`View`, `Text`, `Pressable` from `react-native`) **do not have a `className` prop**. The `className` prop is silently ignored — no error, no styles, just unstyled output.

UniWind provides wrapper components at `uniwind/components` that intercept `className`, run it through a `useStyle()` hook (which looks up the pre-compiled stylesheet), and apply the resolved styles via the `style` prop:

```typescript
// node_modules/uniwind/src/components/native/View.tsx
import { View as RNView, ViewProps } from 'react-native'
import { useStyle } from './useStyle'

export const View = copyComponentProperties(RNView, (props: ViewProps) => {
    const style = useStyle(props.className, props)
    return <RNView {...props} style={[style, props.style]} />
})
```

### Working pattern

```tsx
// Types come from react-native (no runtime import needed)
import { type PressableProps } from 'react-native';

// Runtime components come from uniwind/components
import { Pressable, Text, View } from 'uniwind/components';
```

### Available components at `uniwind/components`

`View`, `Text`, `Pressable`, `ScrollView`, `TextInput`, `Image`, `FlatList`, `SectionList`, `Modal`, `Switch`, `SafeAreaView`, `TouchableOpacity`, `TouchableHighlight`, `KeyboardAvoidingView`, `ImageBackground`, `ActivityIndicator`, `RefreshControl`, `VirtualizedList`, `InputAccessoryView`, `Button`, `TouchableNativeFeedback`, `TouchableWithoutFeedback`.

### No provider required

UniWind does not require an app-level provider for basic className support. `UniwindContext` has a default value, and `UniwindStore` initializes automatically from the Metro transformer output. The `ScopedTheme` wrapper is only needed for subtree theme overrides.

### Impact on skill

The `rn-uniwind` profile must specify that **ALL runtime component imports** come from `uniwind/components`, not `react-native`. Type imports (`PressableProps`, `ViewProps`, etc.) still come from `react-native`. This is a hard requirement — using `react-native` imports produces completely unstyled output with no error message.

---

## 4. Token CSS — `@theme inline` Block Required

### Problem

Tailwind CSS v4 does **not** read `:root` CSS custom properties for utility class generation. A `:root { --color-button-primary-bg: #1F2A34; }` declaration alone does **not** make `bg-button-primary-bg` available as a utility class.

Custom tokens must be registered in a `@theme` or `@theme inline` block for Tailwind to generate utilities from them.

### Working pattern

The `build-tokens.mjs` script generates `design-tokens.css` with three sections:

```css
/* Section 1: CSS custom properties for runtime resolution */
:root {
  --color-button-primary-bg: #1F2A34;
  --sizes-spacing-5: 20px;
  --sizes-border-radius-rounded-lg: 8px;
  /* ... */
}

/* Section 2: Dark mode overrides */
[data-theme="dark"] {
  --color-button-primary-bg: #586E85;
  /* ... */
}

/* Section 3: Tailwind v4 theme registration */
@theme inline {
  --color-button-primary-bg: #1F2A34;
  --spacing-spacing-5: 20px;
  --radius-border-radius-rounded-lg: 8px;
  /* ... */
}
```

The `@theme inline` block uses **Tailwind v4 namespace conventions** that determine which utility prefix maps to which theme namespace:

| Namespace in `@theme` | Utility prefix | Example class | Token reference |
|---|---|---|---|
| `--color-*` | `bg-*`, `text-*`, `border-*` | `bg-button-primary-bg` | `--color-button-primary-bg` |
| `--spacing-*` | `p-*`, `m-*`, `gap-*`, `w-*`, `h-*` | `px-spacing-5` | `--spacing-spacing-5` |
| `--radius-*` | `rounded-*` | `rounded-border-radius-rounded-lg` | `--radius-border-radius-rounded-lg` |

The `inline` keyword means Tailwind will NOT emit these as CSS custom property declarations (they already exist in the `:root` block). It only uses them for utility class generation.

### Namespace aliasing

The token build script aliases collection-prefixed names to Tailwind namespaces:
- `--sizes-spacing-5` (`:root` name) → `--spacing-spacing-5` (`@theme inline` name)
- `--sizes-border-radius-rounded-lg` (`:root` name) → `--radius-border-radius-rounded-lg` (`@theme inline` name)
- `--color-*` names pass through unchanged (already in the `--color-*` namespace)

### `buildCSS()` must always run

The `build-tokens.mjs` script currently gates `buildCSS()` behind `if (targets.includes('web'))`:

```javascript
// build-tokens.mjs line 106-108
if (targets.includes('web')) {
    buildCSS(collectionMap, allVariables);
}
```

The default `tokens:build` script runs with `--targets=native`, which **skips CSS generation**. But the Metro transformer **depends** on `design-tokens.css` (via `global.css` → `@import './src/design-system/tokens/build/css/design-tokens.css'`). If the CSS file is missing or stale, the `@theme inline` block is absent and no custom utility classes are generated.

**Fix:** Move `buildCSS()` outside the conditional — it must always run regardless of target.

### Impact on skill

1. The token build script must always generate CSS output (the `@theme inline` block is required by the Metro transformer even for native-only projects)
2. The `@theme inline` block must use correct Tailwind v4 namespace prefixes (`--color-*`, `--spacing-*`, `--radius-*`)
3. The `tokens:build` npm script should either always include `web` in targets, or `buildCSS()` should be unconditional

---

## 5. Dual-Platform Storybook Architecture

### Problem

React Native components using UniWind `className` **cannot render in web Storybook**:

1. UniWind's Metro transformer converts `className` to RN style objects at **Metro build time**
2. Web Storybook uses **Vite** (not Metro) — UniWind's transformer never runs
3. Aliasing `react-native` to `react-native-web` doesn't help — RNW's components process styles internally and don't pass `className` through to the DOM as CSS classes

### Working architecture

Each component needs **two implementations** sharing the same variant logic:

```
src/design-system/components/Button/
├── Button.tsx              # Native: Pressable/Text/View from uniwind/components
├── Button.web.tsx          # Web: <button>/<span> with same CVA variants + token classes
├── Button.stories.tsx      # Web Storybook stories (imports from ./index → resolves .web.ts)
├── Button.stories.native.tsx  # Native on-device stories (imports from ./Button directly)
├── index.ts                # Native barrel: export from './Button'
└── index.web.ts            # Web barrel: export from './Button.web'
```

**Key differences between native and web implementations:**

| Aspect | `Button.tsx` (native) | `Button.web.tsx` (web) |
|---|---|---|
| Root element | `<Pressable>` from `uniwind/components` | `<button>` |
| Text wrapper | `<Text>` from `uniwind/components` | `<span>` |
| Container | `<View>` from `uniwind/components` | `<span>` |
| Press state | `active:` variant (UniWind maps to Pressable pressed) | `hover:` variant (standard CSS) |
| Props base | `Omit<PressableProps, 'children'>` | Custom interface |
| Accessibility | `accessibilityRole="button"` | Native `<button>` semantics |

**CVA variants and token classes are identical** between the two files — the visual output should match.

### Web Storybook configuration

**`.storybook/main.ts`:**
```typescript
import path from 'path';
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: [
    '../src/design-system/components/**/*.stories.tsx',
    '!../src/design-system/components/**/*.stories.native.tsx'  // exclude native stories
  ],
  addons: ['@storybook/addon-essentials'],
  framework: { name: '@storybook/react-vite', options: {} },
  viteFinal: async (config) => {
    const { mergeConfig } = await import('vite');
    const tailwindcss = (await import('@tailwindcss/vite')).default;
    return mergeConfig(config, {
      plugins: [tailwindcss()],
      resolve: {
        alias: {
          '@ds': path.resolve(__dirname, '../src/design-system'),
        },
        extensions: ['.web.tsx', '.web.ts', '.tsx', '.ts', '.web.js', '.js'],
      },
    });
  },
};
```

Key points:
- `@tailwindcss/vite` plugin processes Tailwind CSS in the Vite build
- `@ds` alias mirrors the `tsconfig.json` path alias
- `.web.tsx`/`.web.ts` extensions are **prioritized** so barrel imports resolve to web versions
- Native stories are **excluded** via negation glob

**`.storybook/storybook.css`:**
```css
@import "tailwindcss";        /* Full import — safe on web (no ProcessorBuilder) */
@import "../src/design-system/tokens/build/css/design-tokens.css";

@theme {                       /* NOT inline — emits CSS custom properties for var() resolution */
  --color-button-primary-bg: #1F2A34;
  --spacing-spacing-5: 20px;
  --radius-border-radius-rounded-lg: 8px;
  /* ... all 328 token entries ... */
}
```

Note: The web Storybook CSS uses `@import "tailwindcss"` (full import) and `@theme` (not `inline`) — both are safe on web where lightningcss is not constrained by UniWind's `ProcessorBuilder`.

### On-device Storybook status

`@storybook/react-native` v10.3.1 is installed alongside `storybook` v8.6.18 (web). These have a **major version conflict** — the `withStorybook` Metro wrapper from `@storybook/react-native` crashes with `(0 , import_common3.optionalEnvToBoolean) is not a function` because it expects Storybook v10 internals.

**Current workaround:** On-device storybook directory is blocked from Metro bundling via `config.resolver.blockList`. Native component preview is done via a direct preview page in `app/(tabs)/index.tsx`.

**`ondevice/main.ts`** exists and is configured, but the `storybook.requires.ts` cannot be used until the version conflict is resolved (either upgrade web Storybook to v10 or downgrade `@storybook/react-native`).

### Impact on skill

The init workflow must:
1. Generate both `.tsx` and `.web.tsx` for each component
2. Generate both `index.ts` and `index.web.ts` barrel exports
3. Generate both `.stories.tsx` (web) and `.stories.native.tsx` (native) story files
4. Configure web Storybook with Vite + Tailwind + `.web.*` extension priority
5. Exclude `.stories.native.tsx` from web Storybook glob
6. Document the on-device Storybook v8/v10 version conflict
7. Generate a `.storybook/storybook.css` with full `@theme` block (can be generated from the same token data as `@theme inline`)

---

## 6. Dependencies Required

### Runtime dependencies

```
uniwind                       # Tailwind CSS for React Native (className → RN styles)
clsx                          # Conditional class name joining
tailwind-merge                # Tailwind-aware class deduplication (handles conflicts)
class-variance-authority      # Component variant management (cva)
```

### Dev dependencies (web Storybook)

```
tailwindcss                   # Tailwind CSS v4 (used by both UniWind metro transformer and web Storybook)
@tailwindcss/vite             # Vite plugin for web Storybook CSS processing
@storybook/react-vite         # Storybook framework for React + Vite
@storybook/addon-essentials   # Standard Storybook addons
storybook                     # Storybook CLI
vite                          # Build tool for web Storybook
```

### Version constraints

| Package | Version | Constraint |
|---|---|---|
| `uniwind` | 1.6.1 | Bundles `@tailwindcss/node` 4.2.1 and `@tailwindcss/oxide` 4.2.1 internally |
| `tailwindcss` | ^4.2.2 | Must be v4 (same major as UniWind's bundled version) |
| `storybook` | ^8.6.18 | Web Storybook — conflicts with `@storybook/react-native` v10 |
| `@storybook/react-native` | ^10.3.1 | On-device — conflicts with `storybook` v8 |
| `react-native` | 0.81.5 | UniWind requires RN 0.81+ for React 19 support |
| `react` | 19.1.0 | UniWind requires React 19+ |

---

## 7. Metro Configuration

### Working `metro.config.js`

```javascript
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');

const config = getDefaultConfig(__dirname);

// Exclude on-device storybook from Metro bundling (v8/v10 conflict)
config.resolver.blockList = [
  /ondevice\/.*/,
  /\.ondevice\/.*/,
];

module.exports = withUniwindConfig(config, {
  cssEntryFile: './global.css',
});
```

### What `withUniwindConfig` does

1. **Sets `transformerPath`** to `node_modules/uniwind/dist/metro/metro-transformer.cjs` — this replaces Metro's default transformer for CSS files
2. **Configures a custom `cacheStores`** with a `FileStore` that skips caching CSS files (forces re-transform on every build)
3. **Passes config to transformer** via `config.transformer.uniwind`:
   - `cssEntryFile: './global.css'` — the CSS entry point
   - `themes: ['light', 'dark']` — theme modes to generate

### How the transformer works

When Metro encounters `import '../global.css'` in `_layout.tsx`:

1. Reads `global.css` content from disk
2. Compiles it via `@tailwindcss/node`'s `compile()` — this processes all `@import` directives, builds the theme, and prepares the utility generator
3. Scans project files via `@tailwindcss/oxide`'s `Scanner` for class name candidates (this is where the scanner pattern matters)
4. Calls `compiler.build(candidates)` to generate CSS utility rules
5. Parses the CSS through lightningcss into RN style objects via `ProcessorBuilder`
6. Serializes the stylesheet and theme variables into a JavaScript module
7. Wraps the output in `Uniwind.__reinit(rt => { stylesheet, vars, scopedVars }, themes)` — this initializes the UniWind runtime store

On native, the output is a JS module that calls `Uniwind.__reinit()`. On web, it's transformed CSS (not used in this project since web Storybook uses Vite).

---

## 8. CSS Import in App Entry

### Requirement

`app/_layout.tsx` must import `global.css` as its **first import**:

```tsx
import '../global.css';  // MUST be first — triggers UniWind Metro transformer
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// ... rest of imports
```

This import is what triggers the Metro transformer to process the CSS entry file and initialize the UniWind runtime. Without it, `useStyle()` in UniWind components returns empty styles.

### Path resolution

The import path `'../global.css'` resolves relative to `app/_layout.tsx`. The Metro transformer matches this against `path.join(process.cwd(), config.uniwind.cssEntryFile)` — both must resolve to the same absolute path for the transformer to activate.

---

## Summary of Skill Updates Needed

| Skill file | What to update |
|---|---|
| `_profiles/rn-uniwind.md` | Component imports from `uniwind/components` not `react-native`; document `@import 'tailwindcss'` incompatibility; add `cn()` utility setup |
| `_init/phase-2-scaffold.md` | Generate `global.css` with 4-line import chain; generate `scripts/patch-uniwind.js`; add `postinstall` script; install correct dependencies; generate `metro.config.js` with `blockList` + `withUniwindConfig`; ensure CSS import in `_layout.tsx` |
| `_init/phase-3-tokens.md` | Make `buildCSS()` unconditional; ensure `@theme inline` block is generated with correct namespace aliasing |
| `_init/phase-5-components.md` | Generate dual `.tsx` + `.web.tsx` files; generate dual `index.ts` + `index.web.ts` barrels; generate dual `.stories.tsx` + `.stories.native.tsx` story files |
| `add-component.md` | Same dual-file generation; import from `uniwind/components`; use `active:` for pressed states |
| `.storybook/` setup | Web Storybook with Vite + `@tailwindcss/vite`; `@ds` alias; `.web.*` extension priority; `storybook.css` with full `@theme` block |
