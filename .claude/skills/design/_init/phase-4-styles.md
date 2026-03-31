# Init Phase 4 — Typography, Styles, and Fonts

### 4.1 Extract styles from Figma

Call:
```
figma_get_styles({
  enrich: true,
  export_formats: ["css"],
  include_usage: true
})
```

### 4.1b Fallback: Extract local text styles via Plugin API

If `figma_get_styles()` returned 0 text styles, check `_detection.figma.localTextStyleCount` from `design-gen.init-state.json`. If local text styles were detected (or if detection didn't run this check), call `figma_execute()` to extract them:

```
figma_execute({
  code: `
    const styles = await figma.getLocalTextStylesAsync();
    return styles.map(s => ({
      id: s.id,
      name: s.name,
      fontFamily: s.fontName.family,
      fontStyle: s.fontName.style,
      fontSize: s.fontSize,
      lineHeight: s.lineHeight,
      letterSpacing: s.letterSpacing,
      textCase: s.textCase,
      textDecoration: s.textDecoration
    }));
  `
})
```

If this also returns 0 styles, write the placeholder file and move on (current behavior).

If styles are returned, normalize Figma Plugin API types to CSS values:
- `lineHeight`: `{ unit: "PIXELS", value: N }` → `Npx`, `{ unit: "PERCENT", value: N }` → `N%`, `{ unit: "AUTO" }` → `normal`
- `letterSpacing`: `{ unit: "PIXELS", value: N }` → `Npx`, `{ unit: "PERCENT", value: N }` → `Nem` (value/100)
- `textCase`: `ORIGINAL` → `none`, `UPPER` → `uppercase`, `LOWER` → `lowercase`, `TITLE` → `capitalize`
- `textDecoration`: `NONE` → `none`, `UNDERLINE` → `underline`, `STRIKETHROUGH` → `line-through`

Use the normalized data for Steps 4.2 and 4.4. Print:
> `figma_get_styles` returned 0 published text styles. Extracted [n] local text styles via Plugin API fallback: [list names].

### 4.2 Generate typography CSS

Write `<paths.typographyCSS>` using either published styles (from 4.1) or local styles (from 4.1b fallback).

For each text style, generate CSS custom properties in a `:root` block and a utility class referencing them:

**Naming:** Convert Figma style name to CSS: `body/default-regular` → vars `--typography-body-default-regular-{property}`, class `.text-body-default-regular`. Replace `/` and spaces with `-`, lowercase.

**Output pattern:**
```css
/* Auto-generated from Figma. Do not hand-edit. */

:root {
  /* ── body/default-regular ── */
  --typography-body-default-regular-font-family: "Inter";
  --typography-body-default-regular-font-weight: 500;
  --typography-body-default-regular-font-size: 16px;
  --typography-body-default-regular-line-height: 121%;
  --typography-body-default-regular-letter-spacing: 0px;
}

/* Figma: "body/default-regular" */
.text-body-default-regular {
  font-family: var(--typography-body-default-regular-font-family);
  font-weight: var(--typography-body-default-regular-font-weight);
  font-size: var(--typography-body-default-regular-font-size);
  line-height: var(--typography-body-default-regular-line-height);
  letter-spacing: var(--typography-body-default-regular-letter-spacing);
}
```

All property values MUST use `var()` references to the generated custom properties. No hardcoded values in utility classes.

After writing all full-name classes, append a shorthand aliases section for the `body` scale. Map xl/lg/md/sm/xs → xlarge/large/medium/small/xsmall (adapt size names based on what the `body` scale sizes are named in Figma — check via `figma_get_styles`). Only emit shorthands for sizes that actually exist.

Pattern:

```css
/* ─── Shorthand aliases ────────────────────────────────────────────────────── */

.text-body-xl { font-family: var(--typography-body-xlarge-font-family); font-size: var(--typography-body-xlarge-font-size); line-height: var(--typography-body-xlarge-line-height); font-weight: var(--typography-body-xlarge-regular-font-weight); }
.text-body-lg { font-family: var(--typography-body-large-font-family);  font-size: var(--typography-body-large-font-size);  line-height: var(--typography-body-large-line-height);  font-weight: var(--typography-body-large-regular-font-weight); }
.text-body-md { font-family: var(--typography-body-medium-font-family); font-size: var(--typography-body-medium-font-size); line-height: var(--typography-body-medium-line-height); font-weight: var(--typography-body-medium-regular-font-weight); }
.text-body-sm { font-family: var(--typography-body-small-font-family);  font-size: var(--typography-body-small-font-size);  line-height: var(--typography-body-small-line-height);  font-weight: var(--typography-body-small-regular-font-weight); }
.text-body-xs { font-family: var(--typography-body-xsmall-font-family); font-size: var(--typography-body-xsmall-font-size); line-height: var(--typography-body-xsmall-line-height); font-weight: var(--typography-body-xsmall-regular-font-weight); }
```

### 4.3 Generate effects CSS

If effect styles exist, write:
- `<paths.effectsTokensCSS>` — effect token variables (shadows, blurs)
- `<paths.effectsCSS>` — utility classes using those tokens

**Native effects:** `build-tokens.mjs` automatically parses `<paths.effectsTokensCSS>` and generates React Native shadow objects (iOS `shadow*` properties + Android `elevation`) in the native token output. No separate extraction step is needed — the CSS file is the source of truth for both web and native.

### 4.4 Font detection + generation

Detect fonts from token values and Figma styles.

Generate `<paths.fontsCSS>`:
- If `<fonts.source>` is `"google"` → `@import` statements for Google Fonts
- If `"local"` → `@font-face` declarations pointing to `<fonts.filesDir>`

**IMPORTANT — external font loading in production builds:**

CSS `@import url('https://fonts.googleapis.com/...')` is stripped by Vite (and most bundlers) during production builds. The `fonts.css` file serves as a dev-server fallback and documentation reference only. To ensure fonts load reliably:

1. **App `index.html`** — Add `<link rel="preconnect">` + `<link rel="stylesheet">` tags for Google Fonts in the `<head>` of the project's `index.html`:
   ```html
   <link rel="preconnect" href="https://fonts.googleapis.com">
   <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
   <link href="https://fonts.googleapis.com/css2?family=..." rel="stylesheet">
   ```
2. **Storybook** — Update `<fonts.storybookPreviewHead>` with the same `<link>` tags.
3. **Entry CSS `:root`** — Update the project's entry CSS (e.g. `src/index.css`) to set `font-family` on `:root` to `var(--typography-root-font-family-body)` with a system fallback:
   ```css
   :root {
     font-family: var(--typography-root-font-family-body), system-ui, sans-serif;
   }
   ```
   This ensures the design system's body font is the global default, not `system-ui`.

### 4.5 Update registry

Update `<registry.path>` → `styles` section:
```json
{
  "typography": {
    "cssFile": "<paths.typographyCSS>",
    "status": "synced"
  },
  "effects": {
    "cssFile": "<paths.effectsCSS>",
    "status": "synced"
  },
  "fonts": {
    "cssFile": "<paths.fontsCSS>",
    "status": "synced"
  }
}
```

Write `design-gen.init-state.json` with `phaseComplete: 4`.
