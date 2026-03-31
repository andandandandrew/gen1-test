# Shared Fragment: Deterministic File Naming

Given a `ComponentName` and platform/styling flags from `EFFECTIVE_CONFIG`, this fragment returns the complete file map for that component. Skills consume this map — they do not re-derive naming rules.

---

## File Map Resolution

Read `EFFECTIVE_CONFIG` platform flags and styling approach, then produce the file map:

### Web-Only (`PLATFORM_INCLUDES_WEB && !PLATFORM_INCLUDES_NATIVE`)

| File | Condition | Purpose |
|------|-----------|---------|
| `ComponentName.tsx` | always | Component implementation |
| `ComponentName.module.css` | `styling.approach === "css-modules"` | CSS Modules stylesheet |
| `ComponentName.css` | `styling.approach === "vanilla-css"` | Global CSS stylesheet |
| _(no CSS file)_ | `styling.approach === "tailwind-v4"` | Tailwind uses className utilities |
| `ComponentName.stories.tsx` | always | Storybook stories (CSF3) |
| `index.ts` | always | Barrel export |

### Native-Only (`NATIVE_ONLY`)

| File | Condition | Purpose |
|------|-----------|---------|
| `ComponentName.tsx` | always | Native component (no `.native` suffix — Metro doesn't need it without a web counterpart) |
| `ComponentName.stories.tsx` | always | Storybook stories |
| `index.ts` | always | Barrel export |

No CSS files — native components use StyleSheet.create() or UniWind className.

### Dual-Platform (`DUAL_PLATFORM`)

| File | Condition | Purpose |
|------|-----------|---------|
| `ComponentName.tsx` | always | Web component implementation |
| `ComponentName.native.tsx` | always | Native component implementation (Metro resolves `.native.tsx` for native bundle) |
| `ComponentName.types.ts` | always | Shared presentational types (variant unions, base prop shapes) |
| `ComponentName.module.css` | `styling.approach === "css-modules"` | CSS Modules stylesheet (web only) |
| `ComponentName.css` | `styling.approach === "vanilla-css"` | Global CSS stylesheet (web only) |
| _(no CSS file)_ | `styling.approach === "tailwind-v4"` | Tailwind uses className utilities |
| `ComponentName.stories.tsx` | always | Storybook stories (shared — imports from barrel, Metro resolves per platform) |
| `index.ts` | always | Barrel export (re-exports types from `.types.ts`) |

---

## Directory Structure

All files live under `<paths.components>/<ComponentName>/`:

```
<paths.components>/
  Button/
    Button.tsx
    Button.native.tsx       # dual-platform only
    Button.types.ts         # dual-platform only
    Button.module.css       # css-modules only
    Button.stories.tsx
    index.ts
```

## Barrel Export Pattern

```ts
// index.ts — web-only or native-only
export { ComponentName } from './ComponentName';
export type { ComponentNameProps } from './ComponentName';

// index.ts — dual-platform
export { ComponentName } from './ComponentName';
export type { ComponentNameProps } from './ComponentName';
export type { ComponentNameAppearance, ComponentNameSize } from './ComponentName.types';
```

## Mutation Operations File List

When renaming, deprecating, or removing a component, enumerate ALL files in the component directory. The file map above is the authoritative list — do not scan the filesystem to discover files.

**Rename:** Rename every file in the map. Update:
- File names (old → new)
- Import paths in each file
- Class names in CSS files (if vanilla-css with component-prefixed classes)
- Component name in function declaration, displayName, default export
- Registry entry key + `codePath`

**Remove:** Delete the entire `<paths.components>/<ComponentName>/` directory. Update:
- Registry (remove entry)
- Any barrel re-exports in parent `index.ts`
- Any sibling component imports that referenced this component

**Deprecate:** Keep all files. Add to each:
- JSDoc `@deprecated` tag on the exported component
- Console warning in a `useEffect` (dev-only)
- Deprecation story in `.stories.tsx`
- For dual-platform: deprecate both `.tsx` and `.native.tsx`
