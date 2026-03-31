# Init Phase 2 — Scaffold

Generate the directory tree and tooling files. Reference `.claude/skills/design/references/codegen-prompt.md` §Phase 1 for the canonical directory structure and tooling specs.

### 2.1 Directory tree

Create the full directory structure per `references/codegen-prompt.md` §1.1, rooted at the path from config.

### 2.1.5 Entry CSS imports

**Skip this step if `NATIVE_ONLY`** — native-only projects have no web entry CSS file. See `phase-2-scaffold-rn.md` §2N.6.

After `@import "tailwindcss"` in the project's entry CSS file (e.g. `src/index.css`), add all four design system imports:

```css
@import "tailwindcss";
@import "./design-system/tokens/build/css/design-tokens.css";
@import "./design-system/styles/typography/web.css";
@import "./design-system/styles/effects/web.css";
@import "./design-system/styles/fonts/fonts.css";
```

Derive the exact relative paths from config (`paths.tokensCSS`, `paths.typographyCSS`, `paths.effectsCSS`, `paths.fontsCSS`) relative to where the entry CSS lives. If `typography/web.css`, `effects/web.css`, or `fonts/fonts.css` don't exist yet (they're generated in Phase 4), write the imports now — they'll resolve once Phase 4 runs.

### 2.1.6 Validate existing CSS imports

After writing the DS import lines, scan the **entire** entry CSS file for all `@import` and `@source` directives. For each directive:

1. Extract the path argument (e.g., `"./design-prototypes/env/_base.css"` from `@import "./design-prototypes/env/_base.css";`)
2. **Skip** directives that match any of:
   - URLs (path starts with `http://`, `https://`, or `//`)
   - Package/bare imports (no `./` or `../` prefix — e.g., `@import "tailwindcss"`)
   - The DS imports just written in §2.1.5 (these resolve after later phases)
3. For remaining relative-path directives, resolve the path relative to the entry CSS file's directory and check whether the target file or directory exists on disk.
4. If the target does **not** exist, comment out the line with a note:
   ```css
   /* [disabled — file not found: ./design-prototypes/env/_base.css] @import "./design-prototypes/env/_base.css"; */
   ```
5. Print a warning for each disabled line:
   > ⚠ Disabled unresolvable import in `{entryCSSPath}`: `@import "{path}"` — file not found. Re-enable by running the relevant init (e.g., `/proto init`).

This step is defensive and decoupled — the DS skill does not need to know which skill originally added the import. Each skill is responsible for adding/removing its own lines; this step only prevents Vite/Storybook from crashing on orphaned imports.

### 2.2 Token build pipeline

Generate `<paths.tokensBuildScript>` — the Node.js script that reads `<paths.tokensSource>` and produces `<paths.tokensCSS>`.

Follow the token architecture documented in `references/codegen-prompt.md` §2.2–2.3:
- `:root` block with light mode defaults
- `[data-theme="dark"]` block with dark mode overrides
- `@theme inline` block mapping all vars to Tailwind v4 utilities

If a `figma-aliases.json` file will be needed for alias resolution (see MEMORY.md "Token Architecture"), generate an empty skeleton at `<paths.tokensSource>/../figma-aliases.json`.

### 2.3 Storybook utilities

Generate:
- `<root>/storybook/ComponentDocs.tsx` — shared docs page component (imported by all stories via `<paths.componentDocsImport>`)
- `<root>/storybook/parityBadge.tsx` — parity badge utility (imported via `<paths.parityBadgeImport>`). The badge must handle three states: score ≥ 90 → green, score ≥ 70 → yellow, score < 70 → red, and `score: null` with `skipped: true` → gray label "Skipped".

`ComponentDocs.tsx` **must** import doc block components from the `/blocks` subpath:

```typescript
// ComponentDocs.tsx — always import blocks from the subpath (required in Storybook 10+)
import {
  Title,
  Subtitle,
  Description,
  Primary,
  Controls,
  Stories,
} from '@storybook/addon-docs/blocks';
```

**Do NOT import from `@storybook/addon-docs` directly** — in Storybook 10.x the main entry no longer exports doc block components. Importing from the root entry will cause a runtime error.

### 2.4 Registry skeleton

Write `<registry.path>`:
```json
{
  "components": {},
  "tokens": {},
  "styles": {},
  "lastUpdated": "<current ISO timestamp>"
}
```

### 2.5 Package scripts

Add or merge into `package.json`:
- `"tokens:build"` → `node <paths.tokensBuildScript>`
- `"lint"` → appropriate lint command for detected setup
- `"storybook"` → `storybook dev -p 6006` (if Storybook not already configured)

### 2.6 TypeScript + ESLint config

Per `references/codegen-prompt.md` §1.2–1.3. For ESLint, skip if the project already has an equivalent config — do not overwrite.

For TypeScript (`tsconfig.app.json` or equivalent): **always ensure the `@ds` path alias is present**, even if a tsconfig already exists. If a tsconfig exists but lacks the `@ds` alias, add it — do not skip. Add `"baseUrl": "."` and `"paths": { "@ds/*": ["<root>/*"] }` to `compilerOptions` (replacing `<root>` with the design system root, e.g. `src/design-system`). Also add the matching `resolve.alias` to `vite.config.ts` if present:
```typescript
resolve: {
  alias: {
    '@ds': path.resolve(dirname, '<root>'),
  },
},
```

### 2.7 Storybook app config

**Platform-aware validation:** If `.storybook/main.ts` already exists, do NOT blindly skip — validate that its content matches the current platform config:

1. Read the existing `.storybook/main.ts` content
2. Check for `react-native-web` or `react-native` in alias/resolve config
3. **If `PLATFORM_INCLUDES_NATIVE` is false** (web-only) **and** the file contains RN aliases (`react-native-web`, `@storybook/react-native`, `lucide-react-native`): **rewrite** the file using the web-only template from `phase-2-scaffold-web.md`
4. **If `PLATFORM_INCLUDES_NATIVE` is true** (dual-platform or native) **and** the file does NOT contain the required `react-native` → `react-native-web` alias: **rewrite** using the dual-platform template from `phase-2-scaffold-web.md`
5. If the content already matches the current platform config, skip

Apply the same validation to `.storybook/preview.ts` (or `preview.tsx`):
1. Read the existing preview file
2. **If web-only** and the file imports from `tokens/native/ThemeProvider` or references native-specific decorators: **rewrite** using the web-only preview template from `phase-2-scaffold-web.md`
3. **If `PLATFORM_INCLUDES_NATIVE`** and the file is missing the native ThemeProvider wrapper: **rewrite** using the dual-platform preview template
4. If the content already matches, skip

If no Storybook packages detected in `package.json`, print a warning and skip:
```
No Storybook packages detected in package.json. Storybook config scaffolding skipped.
Install Storybook first: npx storybook@latest init
Then re-run /design init to resume from Phase 2.
```

Record `storybookSkipped: true` in `design-gen.init-state.json`. Phase 5 will hard-gate on Storybook existence — component generation cannot proceed without it.

If Storybook packages are in `package.json` (e.g. `@storybook/react-vite`, `@storybook/react-native`, `storybook`), route to the web variant for Storybook config:

- **Web-only or `DUAL_PLATFORM`:** Read and follow `_init/phase-2-scaffold-web.md`

### 2.8 Native platform scaffold (conditional — only if `platform.targets` includes `"native"`)

Read and follow `_init/phase-2-scaffold-rn.md`. This adds:
- ThemeProvider + `useTheme` hook
- Native package scripts (`tokens:build:native`, `tokens:build:all`)
- UniWind build infrastructure (if `styling.nativeApproach === "uniwind"`)
- `.ondevice/` Storybook setup (if `@storybook/react-native` detected)
- `NATIVE_ONLY` entry CSS skip

---

Write `design-gen.init-state.json` with `phaseComplete: 2`.
