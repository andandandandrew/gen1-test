# Shared Fragment: Replacement Analysis

Two-phase prop compatibility analysis for replacement candidates (source → DS target).

---

## Phase 0 — Element Mode (inline elements only)

When the source is a native HTML element (not a component), skip the compare-props script entirely. Instead:

1. **Extract attributes from JSX usage** — read the target file, find all `<elementTag>` instances, collect the union of all attributes used across instances
2. **Categorize each attribute:**
   - **Native pass-through** — standard HTML attributes (`type`, `id`, `name`, `placeholder`, `value`, `disabled`, `aria-*`, `data-*`) → pass directly to DS component (which extends native element props via `{...rest}`)
   - **CSS class** — `className={styles.foo}` or `className="..."` → check if DS component defaults cover the styling; if yes, remove; if not, preserve as `className` or convert to inline `style`
   - **Adjacent markup** — `<label>` before `<input>` → collapse into `label` prop; error `<span>`/`<p>` → collapse into `errorMessage` prop
   - **Event handlers** — `onChange`, `onClick`, `onSubmit`, etc. → pass through directly
   - **Controlled value** — `value` + `onChange` pair → pass through (DS component supports controlled mode)
3. **Proceed to Phase 2** (LLM enrichment) with this extracted data instead of script output

---

## Phase 1 — Script: Raw Prop Extraction (component mode)

Run the compare-props script:

```bash
node src/design-system/scripts/compare-props.mjs --source <source-path> --target <target-name>
```

<!-- shared: _shared/script-or-inline.md -->

The script returns:
- `source.customProps[]` — each with `name`, `type`, `optional`, `default`
- `target.customProps[]` — same shape
- `comparison.sameElement` — whether both extend the same HTML element
- `comparison.exactMatches` — props with identical names in both
- `comparison.sourceOnly` — props in source but not target
- `comparison.targetOnly` — props in target but not source

## Phase 2 — LLM Enrichment

Using the script output, perform semantic analysis:

### 2a. Semantic Matching

For each `sourceOnly` prop, check if any `targetOnly` prop serves the same purpose (e.g., `variant` → `appearance`, `items` → `options`, `onSelect` → `onChange`). If yes, classify as **Mappable** and generate a per-value mapping.

### 2b. Classify Each Source Custom Prop

- **Supported** — in `exactMatches` from script (same name, check type compatibility)
- **Mappable** — semantic match found by LLM. Include per-value mapping: which values translate cleanly and which are breaking (e.g., `variant="ghost"` has no equivalent in `appearance`)
- **Breaking** — no equivalent in target after semantic matching
- **Native pass-through** — if `sameElement: true`, all native HTML props are shared. Don't count these.

### 2c. Validate the Match

If the components serve fundamentally different purposes despite the name match, reclassify as an intake candidate instead of a replacement candidate.

### 2d. Compute Risk Level

- **LOW:** 0 breaking props, 0 breaking values
- **MEDIUM:** 1-2 breaking props/values, or 3+ mappable props
- **HIGH:** 3+ breaking props, or significant behavioral differences

### 2e. Output Format

Produce a markdown table and risk summary:

```markdown
#### Prop Compatibility

| Source Prop | Target Prop | Status | Notes |
|-------------|------------|--------|-------|
| `label` | `label` | Supported | identical name + type |
| `variant` | `appearance` | Mappable | primary→primary, secondary→secondary, ghost→⚠ BREAKING |
| `size` | — | Breaking | no equivalent |

**Risk:** MEDIUM (1 breaking prop: `size`; 1 breaking value: `variant="ghost"`)
```
