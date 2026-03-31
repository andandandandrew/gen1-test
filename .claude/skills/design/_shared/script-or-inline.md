# Shared Fragment: Script-or-Inline Fallback

When a step references `node src/design-system/scripts/<script>.mjs`, check if the script exists first.

---

## Fallback Pattern

Run `node <script>`. If the script does not exist (exit code != 0 with MODULE_NOT_FOUND or ENOENT), perform the equivalent operation inline using Read/Glob/Grep tools:

| Script | Inline Equivalent |
|--------|-------------------|
| `status-variables.mjs` | Read `<paths.tokensCSS>`, parse `:root` block for `--` custom properties, count per prefix group. Read `<registry.path>` for metadata. |
| `status-styles.mjs` | Read `<paths.typographyCSS>` + `<paths.effectsCSS>`, parse CSS class names. Read `<registry.path>` for metadata. |
| `status-components.mjs` | Glob `<paths.components>/*/`, read `<registry.path>` for metadata per component. |
| `find-references.mjs` | Grep for the target name across `src/` with appropriate patterns (CSS custom property: `var(--name)` and `--name:`; class: `.name`; component: `import.*Name`). |
| `apply-rename.mjs` | Use Edit tool with `replace_all: true` on each file from find-references output. |
| `validate.mjs` | Read config JSON, check each `paths.*` entry exists via Glob, read registry and validate JSON structure, check `tokensCSS` has `:root` block. |
| `scan-codebase.mjs` | Walk target directory for `.tsx` files. For each, check for exported functions returning JSX (forwardRef, named/default export patterns). Count usages via Grep across `src/`. Classify as `ds-component`, `local-component`, `partial-match`, or `non-component`. |
| `compare-props.mjs` | Read both TSX files (resolve DS names via registry `codePath`). Extract props interface: find `extends React.*Attributes<Element>` for the HTML element, parse custom props from the interface body (name, type, optional, default from destructuring). Compare by exact name match. Return `{ source, target, comparison: { sameElement, exactMatches, sourceOnly, targetOnly } }`. |

The inline approach is slower but produces equivalent results. When the script exists, always prefer it for speed.
