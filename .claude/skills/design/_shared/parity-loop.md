# Shared Fragment: Parity + Accessibility Loop

**Mode check:** If `HAS_TOKENS` is `false`, the `tokenAudit` section of the parity report should mark all color/spacing utilities as `not-applicable` with a note: "No token system detected — token audit skipped." The visual parity check and accessibility audit still run normally regardless of mode.

This is an iterative refinement loop. Maximum **`<parity.maxIterations>` total iterations** (1 initial + improvement passes). Use `EFFECTIVE_CONFIG.parity.passingScore` and `EFFECTIVE_CONFIG.parity.maxIterations` for thresholds (defaults: 90 and 3).

### On every iteration:

**Screenshot prerequisite:** If no Figma reference image is available at the start of the parity loop (was not captured in Step 2 or was lost), re-fetch it via `figma_take_screenshot(nodeId)` before proceeding. The visual comparison between Figma reference and rendered component is a required part of the parity assessment — do not skip it.

```
figma_check_design_parity(nodeId, codeSpec: <full component source>)
```

For native components, pass the native component source as `codeSpec` (`.native.tsx` for dual-platform, `.tsx` for native-only). The parity tool accepts RN numeric style values natively.

**If web target:**

After `figma_check_design_parity`, visually compare the Figma reference image (captured in the context-gather step) against the current Storybook render or screenshot. Note any visible differences in layout, spacing, color, typography, or proportions that the parity score may not catch.

**CSS var limitation** (`<parity.cssVarLimitationNote>`):
Always document this in the discrepancies array as:
```json
{
  "property": "color resolution",
  "severity": "info",
  "note": "CSS custom properties cannot be resolved to hex by the parity tool. Actual visual match is higher than reported score. Estimated adjusted score: <N>/100."
}
```

**If native target:**

Skip the CSS var limitation note — native tokens are resolved hex values, so the parity score reflects actual color accuracy. No Storybook visual comparison is available during generation. Add this to the discrepancies array:

```json
{
  "property": "visual-parity",
  "severity": "info",
  "note": "Native visual parity requires manual verification on device/simulator. Structural parity verified via figma_check_design_parity."
}
```

#### UniWind (className-based) Parity Notes

When `NATIVE_USES_CLASSNAMES` is true:

- **No CSS var limitation:** UniWind resolves Tailwind classes to concrete StyleSheet values at build time. Unlike web CSS custom properties, the parity tool can compare actual rendered values. Scores should not be deflated for CSS var reasons.
- **Class coverage check:** Verify that all visual properties from the Figma spec are expressible as Tailwind utility classes. Flag any properties that required fallback to inline `style` or TypeScript token imports.
- **Token audit:** Confirm all color, spacing, and typography classes reference tokens from `uniwind-theme.ts` (not hardcoded values like `bg-[#ff0000]`).
- **Variant completeness:** Ensure all CVA variants map 1:1 to Figma component variants/properties.
- **Dark mode:** Verify that tokens resolve correctly in both themes (UniWind's CSS variable theming handles this, but screenshot comparison should confirm).

<!-- shared-if: config.componentLibrary.base !== "none" : _shared/library-parity-rules.md -->

### On the FIRST iteration only — also run an accessibility audit:

**If web target**, check the component against:
- [ ] Correct semantic HTML element for the interaction model
- [ ] All interactive elements reachable via keyboard (Tab, Enter, Space)
- [ ] `focus-visible:outline` present using `outline-focus` token
- [ ] `aria-*` attributes where Figma annotations or interaction model implies them (labels, roles, expanded state, etc.)
- [ ] Sufficient color contrast: text against background using token values
- [ ] Icon-only variants have `aria-label` or a visually-hidden `<title>`

**If native target**, check the component against:
- [ ] Correct RN primitive for the interaction model (Pressable for buttons, TextInput for inputs, View for containers)
- [ ] `accessibilityRole` set on all interactive elements
- [ ] `accessibilityLabel` provided for icon-only variants
- [ ] `accessibilityState={{ disabled }}` set when disabled
- [ ] `hitSlop` minimum 8px on touch targets smaller than 44x44
- [ ] Sufficient color contrast: text against background using token values

Collect all accessibility findings. Apply fixes in the next iteration pass along with parity fixes.

### Loop exit logic:

- Score ≥ `<parity.passingScore>` → exit loop, record final score
- Score < `<parity.passingScore>` and iterations remain → apply parity + accessibility fixes, re-run lint (`<commands.lint>`), then repeat
- Score < `<parity.passingScore>` after all `<parity.maxIterations>` iterations → exit, record final score, and **mark all remaining issues** in `discrepancies` with:

```json
{
  "property": "<specific property>",
  "severity": "human-intervention",
  "description": "<specific description of what needs to change>",
  "reason": "<why this cannot be resolved automatically, e.g. requires new design token, native browser behavior, etc.>"
}
```

### After the loop exits:

Update the `parityReport` const in `ComponentName.stories.tsx`:
- `score`: final score from last iteration
- `checkedAt`: current ISO timestamp
- `discrepancies`: full array including platform-specific notes (CSS var limitation for web, visual-parity note for native) and any human-intervention items
- `notes`: summary of accessibility decisions, manual token choices, or known limitations identified during import
- `propsComparison`: for each property returned by `figma_get_component_details`, map it to its code counterpart in the component props interface. Assign status:
  - `matched` — same name, same type mapping
  - `renamed` — different name, same semantic purpose
  - `mapped-differently` — Figma variant maps to multiple code props or vice versa
  - `figma-only` — no code counterpart (e.g. Figma-only presentation detail)
  - `code-only` — code prop with no Figma equivalent (e.g. `className`/`style`, `children`)

**tokenAudit — web target:** Scan every Tailwind class in `ComponentName.tsx`. For each color, spacing, typography, and effect utility, check whether it corresponds to a token in `design-tokens.css` (`@theme` block). If `<paths.effectsTokensCSS>` exists, also read it and merge its `@theme` entries — shadow/blur utilities will only appear there. Assign status:
  - `token` — class maps to a known `@theme` token (note the CSS var)
  - `hardcoded` — raw hex, arbitrary `[]` value, or hardcoded Tailwind scale not in `@theme`
  - `not-applicable` — layout/structural class (e.g. `flex`, `w-full`) where token tracking is not meaningful

**tokenAudit — native target:** Scan the native component file (`.native.tsx` for dual-platform, `.tsx` for native-only) for token usage. For each color, spacing, typography, and effect value, check whether it comes from the token system. Assign status:
  - `token` — value accessed via `useTheme()` color path or `sizes`/`typography` import (note the token path, e.g. `t.component.button.primary.bg`)
  - `hardcoded` — raw hex string, magic number, or value not from the token system
  - `not-applicable` — structural RN style props (`flexDirection`, `alignItems`, `overflow`) where token tracking is not meaningful
