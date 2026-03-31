# Workflow: pull-styles

Syncs all Figma styles (text, effects) into CSS files: CSS vars, Tailwind `@theme` mappings, and utility classes.

**Direction:** Figma → Code
**Aliases:** `update-styles` (deprecated)

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Fetch Figma styles
[ ] Step 2 — [SCRIPT] Partition by type
[ ] Step 3 — [SCRIPT] Diff TEXT styles (typography/web.css)
[ ] Step 4a — [SCRIPT] Diff EFFECT styles → effects-tokens.css
[ ] Step 4b — [SCRIPT] Diff EFFECT styles → effects/web.css
[ ] Step 5 — [LLM]   STOP: present combined diff to user
[ ] Step 6 — [SCRIPT] (After approval) Apply diffs
[ ] Step 7 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design pull-styles` -->

---

## Step 1 — [SCRIPT] Fetch Figma Styles

Call:
```
figma_get_styles({
  enrich: true,
  export_formats: ["css"],
  include_usage: true
})
```

If the response returns no styles, proceed to **Step 1b** before aborting.

### Step 1b — Fallback: Local text styles via Plugin API

If Step 1 returned 0 styles, call `figma_execute()` to check for unpublished local styles:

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

Normalize Figma Plugin API types to CSS values:
- `lineHeight`: `{ unit: "PIXELS", value: N }` → `Npx`, `{ unit: "PERCENT", value: N }` → `N%`, `{ unit: "AUTO" }` → `normal`
- `letterSpacing`: `{ unit: "PIXELS", value: N }` → `Npx`, `{ unit: "PERCENT", value: N }` → `Nem` (value/100)
- `textCase`: `ORIGINAL` → `none`, `UPPER` → `uppercase`, `LOWER` → `lowercase`, `TITLE` → `capitalize`
- `textDecoration`: `NONE` → `none`, `UNDERLINE` → `underline`, `STRIKETHROUGH` → `line-through`

If fallback returns styles, print:
> `figma_get_styles` returned 0 published styles. Extracted [n] local text styles via Plugin API fallback: [list names].

Treat the normalized fallback data as `textStyles` and continue to Step 2. If fallback also returns 0, abort:
> No published or local styles found. Nothing to sync.

---

## Step 2 — [SCRIPT] Partition by Type

Split the returned styles into:
- `textStyles` — `styleType === "TEXT"`
- `effectStyles` — `styleType === "EFFECT"`
- `fillStyles` — `styleType === "FILL"`
- `gridStyles` — `styleType === "GRID"`

If `fillStyles` or `gridStyles` are non-empty, note their counts but skip processing them:
> N fill styles and M grid styles were found and skipped — fills are managed via tokens; grids are not CSS utilities.

---

## Step 3 — [SCRIPT] Diff TEXT Styles

Read the existing `styles/typography/web.css` (path from `design-gen.registry.json` `styles.Typography.cssFile`, resolved relative to `src/design-system/`).

Compare CSS classes in the file against the `textStyles` from MCP. Identify:

- **Added styles** — present in Figma, no corresponding CSS class in `web.css`
- **Removed styles** — CSS class exists, no corresponding Figma style
- **Changed styles** — one or more CSS property values differ

Produce the diff summary (used in Step 5). If no text styles exist in Figma, skip this diff.

---

## Step 4a — [SCRIPT] Diff `styles/effects/effects-tokens.css`

Read the config for paths: `<paths.effectsTokensCSS>` (e.g. `src/design-system/styles/effects/effects-tokens.css`).

If the file doesn't exist, treat as empty (all styles are "added").

If `effectStyles` is empty, skip this step and report "0 effect styles found."

### Naming convention

Convert Figma style name to a CSS var slug:
- Replace ` / ` (space-slash-space) with `-`
- Lowercase all
- Replace remaining spaces with `-`
- Examples:
  - `"Shadow / Card Elevated"` → `--shadow-card-elevated`
  - `"Blur / Background Light"` → `--blur-background-light`

For shadows, use the prefix `--shadow-`. For blurs, use the prefix `--blur-`.

### CSS variable values by effect type

| Figma effect type | CSS var value |
|---|---|
| `DROP_SHADOW` | `<x>px <y>px <blur>px <spread>px <color>` |
| `INNER_SHADOW` | `inset <x>px <y>px <blur>px <spread>px <color>` |
| `LAYER_BLUR` | `blur(<radius>px)` |
| `BACKGROUND_BLUR` | `blur(<radius>px)` |

Multiple shadows on one style → comma-separated in the CSS var value.
LAYER_BLUR and BACKGROUND_BLUR store only the function, not the CSS property name.

### Output structure for `effects-tokens.css`

```css
/* Auto-generated from Figma. Do not hand-edit. Last synced: <ISO 8601> */

/* ─────────────────────────────────────────────────────
   EFFECT TOKENS — CSS custom properties + Tailwind @theme
   ───────────────────────────────────────────────────── */

:root {
  /* ── Shadows ── */
  --shadow-card: 0 4px 8px 0 rgba(0, 0, 0, 0.12);
  --shadow-card-elevated: 0 8px 16px 0 rgba(0, 0, 0, 0.16), 0 2px 4px 0 rgba(0, 0, 0, 0.08);

  /* ── Blurs ── */
  --blur-background-light: blur(8px);
  --blur-background-heavy: blur(16px);
}

@theme {
  /* Tailwind shadow utilities: shadow-card, shadow-card-elevated */
  --shadow-card: var(--shadow-card);
  --shadow-card-elevated: var(--shadow-card-elevated);

  /* Tailwind backdrop/filter utilities */
  /* Note: LAYER_BLUR maps to filter:, BACKGROUND_BLUR maps to backdrop-filter: */
  --blur-background-light: var(--blur-background-light);
  --blur-background-heavy: var(--blur-background-heavy);
}
```

Compute the diff (added / changed / removed) between the generated output and the existing file content.

---

## Step 4b — [SCRIPT] Diff `styles/effects/web.css`

Read `<paths.effectsCSS>` (e.g. `src/design-system/styles/effects/web.css`).

If the file doesn't exist, treat as empty.

Generate utility classes referencing the CSS vars from `effects-tokens.css`.

### Property mapping

| Effect type | CSS property |
|---|---|
| `DROP_SHADOW` | `box-shadow` |
| `INNER_SHADOW` | `box-shadow` |
| `BACKGROUND_BLUR` | `backdrop-filter` |
| `LAYER_BLUR` | `filter` |

### Output structure for `effects/web.css`

```css
/* Auto-generated from Figma. Do not hand-edit. Last synced: <ISO 8601> */

/* ─────────────────────────────────────────────────────
   SHADOWS
   ───────────────────────────────────────────────────── */

/* Figma: "Shadow / Card" */
.shadow-card {
  box-shadow: var(--shadow-card);
}

/* Figma: "Shadow / Card Elevated" */
.shadow-card-elevated {
  box-shadow: var(--shadow-card-elevated);
}

/* ─────────────────────────────────────────────────────
   BLURS — Background
   ───────────────────────────────────────────────────── */

/* Figma: "Blur / Background Light" */
.blur-background-light {
  backdrop-filter: var(--blur-background-light);
}

/* ─────────────────────────────────────────────────────
   BLURS — Layer
   ───────────────────────────────────────────────────── */

/* Figma: "Blur / Layer Light" */
.blur-layer-light {
  filter: var(--blur-layer-light);
}
```

If a style has multiple effect types on a single entry, generate a single CSS class that sets both properties.

Compute the diff between the generated output and the existing file content.

---

## Step 5 — [LLM] STOP: Combined Summary

**Do not proceed to Step 6 without explicit user approval.**

Present all three diffs before touching any files:

```
Typography diff (styles/typography/web.css):
  + 0 added  ~ 1 changed  - 0 removed

Effects token diff (styles/effects/effects-tokens.css):
  + 4 added  ~ 0 changed  - 0 removed   [NEW FILE]

Effects utility diff (styles/effects/web.css):
  + 4 added  ~ 0 changed  - 0 removed   [NEW FILE]

N fill styles skipped (managed via tokens).
```

Also include:
- Any unsupported effect types found
- Any removed styles requiring developer review

<!-- shared: _shared/approval-gate.md -->

---

## Step 6 — [SCRIPT] Apply Diffs (After Approval)

Apply only changed/new files:

### TEXT styles → `styles/typography/web.css`

- **Added** — insert new classes sorted by scale: display → heading → body → caption → label
- **Changed** — update differing property values in-place
- **Removed** — comment out with:
  ```css
  /* REMOVED from Figma — verify no usages before deleting */
  ```
  Do **not** delete removed classes automatically.

Rules for all text classes:
- Reference only CSS variable values — no hardcoded hex, px, or raw values
- Preserve the Figma style name comment above each class
- If a style references a token not in `design-tokens.css`, insert with warning comment:
  ```css
  /* WARNING: token --font-xxx not found in design-tokens.css */
  ```

**Shorthand aliases:** After applying diffs, preserve the `/* ─── Shorthand aliases ─── */` section at the bottom of the file. Do **not** modify or remove shorthand aliases during a sync — they are maintained separately from Figma-sourced classes. If the file does not have a shorthand section, generate one for the `body` scale using the pattern from init §4.2 (xl/lg/md/sm/xs → xlarge/large/medium/small/xsmall). Only emit shorthands for sizes that actually exist in the file.

Update the file header timestamp.

### EFFECT styles → `styles/effects/effects-tokens.css` and `styles/effects/web.css`

- Create `styles/effects/` directory if it doesn't exist
- Write `effects-tokens.css` with `:root` vars + `@theme` block
- Write `effects/web.css` with utility classes
- Place unsupported effect types in a `/* --- Unsupported Effect --- */` section with comments
- Update header timestamps on both files

If the user declined approval, do not write any files.

---

## Step 7 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   Upsert in `registry.styles`:

   For Typography (if text styles changed):
   ```json
   "Typography": {
     "cssFile": "src/design-system/styles/typography/web.css",
     "lastSyncedAt": "<ISO timestamp>",
     "syncedBy": "pull-styles",
     "status": "active"
   }
   ```

   For Effects (if effect styles were present):
   ```json
   "Effects": {
     "tokensFile": "src/design-system/styles/effects/effects-tokens.css",
     "cssFile": "src/design-system/styles/effects/web.css",
     "lastSyncedAt": "<ISO timestamp>",
     "syncedBy": "pull-styles",
     "status": "active"
   }
   ```

   Update the top-level `lastUpdated` field. Write the file back.

2. Stage and commit all changed files together. Commit message names only the types that actually changed:
   - Both changed: `chore: sync styles from Figma (typography, effects)`
   - Only typography: `chore: sync typography styles from Figma`
   - Only effects: `chore: sync effect styles from Figma`

---

## Error Handling

| Condition | Action |
|---|---|
| `figma_get_styles` returns no styles | Do not modify any files. Print error and stop. |
| `effects/` dir doesn't exist | Create it before writing files |
| Style references an unknown token | Insert the class with a `/* WARNING: token not found */` comment. Do not use a hardcoded value. |
| Style has unsupported effect type | Place in `/* --- Unsupported Effect --- */` section with comment |
| Multiple effects of different types on same style | Generate a single CSS class combining all applicable properties |
| User declines approval | Revert any partially written files; no commit |
| Zero effect styles in Figma | Skip effects entirely; report "0 effect styles found" |
