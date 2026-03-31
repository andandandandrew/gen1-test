# Init Phase 2 — Scaffold: Native Platform

This file is read by `phase-2-scaffold.md` when `platform.targets` includes `"native"`. It runs **after** the shared scaffold steps (§2.1–2.6) and adds native-specific scaffolding.

---

### 2N.1 Native token directory

Create `<root>/tokens/native/` if it doesn't exist. This directory holds the ThemeProvider and will receive the compiled native tokens in Phase 3.

### 2N.2 ThemeProvider

Generate `<root>/tokens/native/ThemeProvider.tsx`:

```typescript
/* Generated from Figma. */
import React, { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react';
import { colors, sizes, typography } from '../build/native/design-tokens';

type ThemeMode = 'light' | 'dark';

type ColorToken = { light: string; dark: string } | string;
type ResolvedColors = Record<string, string>;

function resolveColors(
  rawColors: Record<string, ColorToken>,
  mode: ThemeMode,
): ResolvedColors {
  const resolved: ResolvedColors = {};
  for (const [key, value] of Object.entries(rawColors)) {
    if (typeof value === 'string') {
      resolved[key] = value;
    } else {
      resolved[key] = value[mode];
    }
  }
  return resolved;
}

function parsePx(value: string): number {
  return parseFloat(value.replace('px', ''));
}

type SizesResolved = Record<string, number>;

function resolveSizes(raw: Record<string, string>): SizesResolved {
  const resolved: SizesResolved = {};
  for (const [key, value] of Object.entries(raw)) {
    resolved[key] = parsePx(value);
  }
  return resolved;
}

type TypographyResolved = Record<string, string | number>;

function resolveTypography(raw: Record<string, string>): TypographyResolved {
  const resolved: TypographyResolved = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key.includes('font-family') || key.includes('font-weight')) {
      // Keep font-family as string; strip "px" from font-weight
      resolved[key] = value.endsWith('px') ? value.replace('px', '') : value;
    } else {
      resolved[key] = parsePx(value);
    }
  }
  return resolved;
}

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  colors: ResolvedColors;
  sizes: SizesResolved;
  typography: TypographyResolved;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  initialTheme?: ThemeMode;
  children: ReactNode;
}

export function ThemeProvider({ initialTheme = 'light', children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);

  useEffect(() => {
    setTheme(initialTheme);
  }, [initialTheme]);

  const value = useMemo<ThemeContextValue>(() => ({
    theme,
    setTheme,
    colors: resolveColors(colors as unknown as Record<string, ColorToken>, theme),
    sizes: resolveSizes(sizes as unknown as Record<string, string>),
    typography: resolveTypography(typography as unknown as Record<string, string>),
  }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}

export default ThemeProvider;
```

**Note:** The ThemeProvider imports from `../build/native/design-tokens` which won't exist until Phase 3 runs the token build. This is expected — the file is scaffolded now and becomes functional after Phase 3.

### 2N.3 Native package scripts

Add or merge into `package.json` alongside the shared scripts from §2.5:

- `"tokens:build:native"` → `node <paths.tokensBuildScript> --targets=native`
- `"tokens:build:all"` → `node <paths.tokensBuildScript> --targets=web,native`

If `NATIVE_ONLY`, also override the base `"tokens:build"` script:
- `"tokens:build"` → `node <paths.tokensBuildScript> --targets=native`

### 2N.4 UniWind configuration (conditional — only if `styling.nativeApproach === "uniwind"`)

If UniWind is the native styling approach, generate the UniWind build infrastructure:

**a) Metro config wrapper**

Check if `metro.config.js` or `metro.config.ts` exists. If it does, wrap the existing config with `withUniwindConfig`. If it doesn't, generate a new one:

```javascript
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind');

const config = getDefaultConfig(__dirname);

module.exports = withUniwindConfig(config);
```

For non-Expo projects (no `expo` in dependencies), use `@react-native/metro-config` instead:
```javascript
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withUniwindConfig } = require('uniwind');

const config = mergeConfig(getDefaultConfig(__dirname), {});

module.exports = withUniwindConfig(config);
```

**b) Global CSS entry**

Generate `global.css` in the project root (or confirm it exists if `uniwindConfirmed` from detection):

```css
@import 'uniwind';
```

**c) UniWind theme file**

The `uniwind-theme.ts` file is generated by the token build script (`build-tokens.mjs --nativeFormat=uniwind`) during Phase 3, not during scaffold. Print a note:
```
UniWind theme file (uniwind-theme.ts) will be generated in Phase 3 when tokens are built.
```

### 2N.5 Storybook configuration

**If `@storybook/react-native` is detected in dependencies:**

Generate `.ondevice/` directory with a minimal Storybook configuration:

`.ondevice/index.tsx`:
```typescript
import { view } from './storybook.requires';

const StorybookUIRoot = view.getStorybookUI({});

export default StorybookUIRoot;
```

`.ondevice/storybook.requires.ts`:
```typescript
import { configure } from '@storybook/react-native';

configure(() => {
  require.context('../src', true, /\.stories\.tsx$/);
}, module, false);
```

`.ondevice/preview.tsx`:
```typescript
import { ThemeProvider } from '../src/design-system/tokens/native/ThemeProvider';
import type { Preview } from '@storybook/react';

const preview: Preview = {
  decorators: [
    (Story) => (
      <ThemeProvider>
        <Story />
      </ThemeProvider>
    ),
  ],
};

export default preview;
```

Skip `.storybook/` directory scaffolding (Metro-based Storybook does not use it). Print:
```
Storybook for React Native scaffolded in .ondevice/ (Metro-based).
Stories wrapped with ThemeProvider for token access.
```

**If `@storybook/react-native` is NOT detected but `NATIVE_ONLY`:**

Print a note and skip:
```
No @storybook/react-native detected. Native Storybook scaffolding skipped.
Install it first: npx -p @storybook/cli sb init --type react_native
Then re-run /design init to resume from Phase 3.
```

**If `DUAL_PLATFORM`:**

The web Storybook variant (`phase-2-scaffold-web.md`) handles `.storybook/` setup. If `@storybook/react-native` is also installed, additionally generate the `.ondevice/` directory as described above, so both web and native Storybook can run.

### 2N.6 Entry CSS imports (NATIVE_ONLY override)

If `NATIVE_ONLY`: skip §2.1.5 (entry CSS imports) from the shared scaffold. Native-only projects have no web entry CSS file and no Tailwind `@import`. Print:
```
Entry CSS imports skipped — native-only project has no web entry CSS.
```

If `DUAL_PLATFORM`: §2.1.5 runs as normal from the shared scaffold (the web side still needs entry CSS).
