# Init Phase 0 — Figma Connection + Detection

### 0.1 Verify connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design init-figma-design-system` -->

If `setup.valid` is false, **stop** and print:

> Open Figma → Plugins → Development → Figma Desktop Bridge, then re-run `/design init-figma-design-system`.

### 0.2 Step 0a — Figma detection

Call **both in parallel**:
- `figma_get_status()`
- `figma_get_design_system_summary()`

Build the following Figma detection object from the combined results:

```
figmaDetection: {
  fileName:            string     — from figma_get_status
  fileKey:             string     — from figma_get_status
  lastModified:        string     — from figma_get_status
  variableCollections: array      — names, mode names, variable counts per collection
  modesDetected:       string[]   — e.g. ["Light", "Dark"] or ["Light", "Dark", "High Contrast"]
  darkModeExists:      boolean    — true if any collection has a mode containing "dark" (case-insensitive)
  componentSets:       number     — total published component sets
  internalComponents:  number     — non-published components
  textStyleCount:      number     — from summary
  textStyleNames:      string[]   — font family names for detection
  effectStyleCount:    number     — shadow/blur styles
  iconSetDetected:     string|null — see icon detection rules below
  suggestedDSName:     string     — derived from fileName (strip "Design System", "DS", file extension)
}
```

**Icon set detection:** Iterate component set names from `figma_get_design_system_summary`. Match against: "Lucide", "Heroicons", "Phosphor", "Material Icons", "Feather", "Tabler". If matched, map to npm package:
- "Lucide" → `lucide-react` / `LucideIcon` / `lucide-react`
- "Heroicons" → `@heroicons/react` / `React.ComponentType<React.SVGProps<SVGSVGElement>>` / `@heroicons/react/24/outline`
- "Phosphor" → `@phosphor-icons/react` / `Icon` / `@phosphor-icons/react`
- "Material Icons" → `@mui/icons-material` / `SvgIconComponent` / `@mui/icons-material`
- "Feather" → `react-feather` / `Icon` / `react-feather`
- "Tabler" → `@tabler-icons/react` / `TablerIcon` / `@tabler-icons/react`

### 0.3 Step 0b — Codebase detection

Run these checks using file reads. All fields default to `null` if undetermined.

**Read `package.json`** (if it exists):
- `reactVersion` — value of `react` in dependencies
- `typescriptVersion` — value of `typescript` in devDependencies
- `tailwindInstalled` — boolean: `tailwindcss` in any dependency group
- `tailwindVersion` — version string if installed
- `existingDeps` — extract: `clsx`, `cn`, `classnames`, `tailwind-merge`, `class-variance-authority`, `@base-ui/react`, `@radix-ui/*`, `shadcn`, `@shadcn/ui`, `lucide-react`, `@heroicons/react`, `@phosphor-icons/react`, `@tabler-icons/react`, `react-feather`
- Icon library: scan dependencies using same lookup table as Phase 1.1b of old skill (check `lucide-react`, `@heroicons/react`, `@phosphor-icons/react`, `phosphor-react`, `react-icons`, `@tabler-icons/react`, `@radix-ui/react-icons`)
- **React Native icon library:** Also scan for RN-specific icon packages: `@expo/vector-icons`, `react-native-vector-icons`, `lucide-react-native`. Record as `nativeIconPackageName` alongside `iconPackageName`.
- `monorepoConfig` — check for `turbo.json` → "turborepo", `nx.json` → "nx", `lerna.json` → "lerna"
- **Pre-init snapshot:** collect all keys from `dependencies` and `devDependencies` combined into a flat `string[]`. This is stored as `_preInitState.deps` and is used by teardown to identify which packages were added by init.

**Check filesystem:**
- `outputDirExists` — does the configured output dir (default: `src/design-system/`) exist with content
- `componentCount` — count of `*.tsx` files in the components subdir if it exists
- `tailwindConfigExists` — `tailwind.config.*` or `tailwind.config.ts` present
- `postcssPresent` — `postcss.config.*` present
- `cssModulesExist` — any `*.module.css` file anywhere in src/
- `tsconfigExists` — `tsconfig.json` or `tsconfig.app.json` present
- `pathAliases` — from `tsconfig.json` compilerOptions.paths if it exists
- **Pre-init snapshot:** check whether `@ds` already appears as a key in `compilerOptions.paths`. Store as `_preInitState.tsConfigAliasPresent: boolean` (true = alias existed before init, false = not present). This is used by teardown to avoid removing a pre-existing alias.

**Infer styling method:**
- If `tailwindInstalled` and version starts with "4" → `stylingMethod: "tailwind-v4"`
- Else if `tailwindInstalled` → `stylingMethod: "tailwind-v3"`
- Else if `cssModulesExist` → `stylingMethod: "css-modules"`
- Else → `stylingMethod: null`

**Infer conditional class util:**
- If `clsx` in existingDeps → `"clsx"`
- Else if `tailwind-merge` or `class-variance-authority` in existingDeps → `"cn"` (assume a local `cn` wrapper)
- Else if `classnames` in existingDeps → `"classnames"`
- Else → `null`

**Infer component library base:**
- If `@base-ui/react` in existingDeps → `"base-ui"`
- If any `@radix-ui/*` in existingDeps → `"radix"`
- If `shadcn` or `@shadcn/ui` in existingDeps → `"shadcn-ui"`
- Else → `"none"`

**Detect React Native:**
- If `react-native` in dependencies or devDependencies → `reactNativeInstalled: true`, record version as `reactNativeVersion`
- If `expo` in dependencies → `expoInstalled: true`
- If `react-native-web` in dependencies → hint for dual-platform project (note in detection summary)
- Else → `reactNativeInstalled: false`, `reactNativeVersion: null`, `expoInstalled: false`

### UniWind Detection

If `reactNativeInstalled` is true:
1. Check `package.json` dependencies/devDependencies for `"uniwind"`:
   - If found: `uniwindInstalled: true`, `uniwindVersion: <version>`
   - If not found: `uniwindInstalled: false`
2. Confirmation checks (if `uniwindInstalled`):
   - Check `metro.config.*` for `withUniwindConfig` import/usage
   - Check for `global.css` containing `@import 'uniwind'`
   - Set `uniwindConfirmed: true` if either confirmation check passes

### Navigation Library Detection

If `reactNativeInstalled` is true:
1. Check `package.json` dependencies in priority order:
   a. `"expo-router"` → `navigation: { library: "expo-router", version: <ver> }`
      - Confirm: check if `app/_layout.tsx` or `app/_layout.js` exists
   b. `"react-native-navigation"` → `navigation: { library: "wix-rnn", version: <ver> }`
   c. `"@react-navigation/native"` → `navigation: { library: "react-navigation", version: <ver> }`
      - Also check for sub-packages: `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `@react-navigation/drawer`
      - Record found sub-packages in `navigation.subPackages` array
   d. None found → `navigation: null`
2. First match wins (stop checking after first detection).

**Scan component TSX files** (up to 5 files in `src/` — skip if no TSX files found):
- `exportStyle` — check for `export default` vs `export { Name }` vs both → `"default-only"` | `"named-only"` | `"both"`
- `propsNaming` — check interfaces for `ComponentNameProps` pattern → `"suffixed"` | `"local"` | `null`
- `barrelIndexes` — whether component dirs have `index.ts` files

Build this object:
```
codetectionDetection: {
  outputDirExists:      boolean
  componentCount:       number|null
  reactVersion:         string|null
  typescriptVersion:    string|null
  tailwindInstalled:    boolean
  tailwindVersion:      string|null
  stylingMethod:        "tailwind-v4"|"tailwind-v3"|"css-modules"|null
  conditionalClassUtil: string|null
  postcssPresent:       boolean
  cssModulesExist:      boolean
  selectorNesting:      boolean|null   (scan .css/.module.css for & operator — up to 10 files)
  applyUsage:           boolean|null   (scan .css files for @apply)
  exportStyle:          "named-only"|"default-only"|"both"|null
  propsNaming:          "suffixed"|"local"|null
  barrelIndexes:        boolean|null
  monorepoConfig:       "turborepo"|"nx"|"lerna"|null
  pathAliases:          object|null
  existingDeps:         string[]
  iconPackageName:      string|null    (from package.json dependency scan — web icon packages)
  iconImportPath:       string|null
  iconType:             string|null
  nativeIconPackageName: string|null   (RN-specific: @expo/vector-icons, react-native-vector-icons, lucide-react-native)
  componentLibraryBase: "base-ui"|"shadcn-ui"|"radix"|"none"
  reactNativeInstalled: boolean
  reactNativeVersion:   string|null
  expoInstalled:        boolean
  uniwindInstalled:     boolean
  uniwindVersion:       string|null
  uniwindConfirmed:     boolean
  navigation:           { library: string, version: string, subPackages?: string[] } | null
}
```

If the output directory doesn't exist, set `outputDirExists: false` and all other fields to `null`.

### 0.3b Library publish check

After the Figma and codebase detection, check for **unpublished local styles** using the Plugin API. This catches text/effect styles that `figma_get_styles()` misses because the file isn't published as a library.

Call:
```
figma_execute({
  code: `
    const textStyles = await figma.getLocalTextStylesAsync();
    const paintStyles = await figma.getLocalPaintStylesAsync();
    const effectStyles = await figma.getLocalEffectStylesAsync();
    return {
      localTextStyleCount: textStyles.length,
      localTextStyleNames: textStyles.map(s => s.name),
      localPaintStyleCount: paintStyles.length,
      localEffectStyleCount: effectStyles.length
    };
  `
})
```

Save the result into `_detection.figma`:
- `localTextStyleCount` — number of local (unpublished) text styles
- `localTextStyleNames` — array of style names (e.g. `["body/default-regular"]`)
- `localPaintStyleCount` — number of local paint styles
- `localEffectStyleCount` — number of local effect styles

**Compare with `figma_get_styles()` result:** If `figma_get_styles()` returned 0 text styles but `localTextStyleCount > 0`, or if `figma_get_design_system_kit()` returned 0 components but category searches found components, the file has unpublished assets.

If unpublished assets are detected, append this notice to the detection summary:

```
⚠ Figma file is not published as a library.
  Found: [n] local text styles, [n] local components (unpublished)

  Publishing as a library enables direct API access to styles and components.
  To publish: Figma → Assets panel (left sidebar) → "Publish library" button

  You can proceed without publishing — the init will use fallback extraction
  for styles and category-based search for components.
```

### 0.4 Print detection summary

Print an informational summary (no gate):

```
Figma source: "[fileName]" (last modified: [lastModified])
  [n] variable collections ([list names]) · [n] variables total
  [Light/Dark/etc] modes detected → dark mode strategy: data-theme="dark"  [or: no dark mode detected]
  [n] published components · [n] internal
  [n] text styles · [n] effect styles
  [Icon set name detected → suggested library: [packageName]]  [or: no icon set detected]

Codebase: [outputDirectory] ([exists: n components] or [not yet created])
  React [version] · TypeScript [version] · [Tailwind vX.X.X detected]  [or relevant subset]
  Styling: [detected method]  [or: not detected]
  [Conditional class util: [util] detected]
  [Exports: [style] · [props naming] naming]
```

Omit lines where data is unavailable. Use reasonable fallback text for undetected values.

Write `design-gen.init-state.json` with `phaseComplete: 0, detectionComplete: true` and the two detection objects saved under `_detection.figma` and `_detection.codebase` (prefix with `_` to indicate internal, non-user-facing state). Also write `_preInitState` at the top level:

```json
"_preInitState": {
  "deps": ["react", "vite", "typescript", ...],
  "tsConfigAliasPresent": false
}
```

`deps` is the flat array of all dep + devDep keys from `package.json` at detection time. `tsConfigAliasPresent` is `true` if `@ds` was already in `compilerOptions.paths`, `false` otherwise. Both fields are required for teardown to give accurate cleanup instructions. If `package.json` does not exist, set `deps: []`. If no tsconfig is found, set `tsConfigAliasPresent: false`.

### Platform routing note

The detection results from this phase (`reactNativeInstalled`, `expoInstalled`, `uniwindInstalled`, `navigation`) feed into Phase 1 questionnaire routing. Based on the user's platform selection, the questionnaire delegates to one of three variant files:
- `_init/phase-1-questionnaire-web.md` — web-only targets
- `_init/phase-1-questionnaire-rn.md` — native-only targets
- `_init/phase-1-questionnaire-dual.md` — dual-platform targets
