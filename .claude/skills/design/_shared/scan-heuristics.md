# Shared Fragment: Scan Heuristics

Classification rules for `scan-components`. Use these to distinguish React components from non-components, and to tier extraction candidates.

---

## Is It a Component?

### YES — classify as component
- Exported function or const that returns JSX (contains `<` in the return/body)
- `export const X = React.forwardRef<...>(function X(...)` — DS-convention component
- `export default function X()` returning JSX
- `export function X()` returning JSX

### NO — skip
- `.ts` files (never components — TypeScript only, no JSX)
- Functions returning strings, numbers, booleans, or plain objects (utility functions)
- Type/interface exports (`export interface`, `export type`)
- Hook functions (`use*`) — they return values, not JSX
- Re-exports (`export { X } from './X'`) — barrel files, not components
- Test files (`*.test.tsx`, `*.spec.tsx`, `*.stories.tsx`)
- Files inside `node_modules/`, `dist/`, `.storybook/`

### EDGE CASES — classify but flag
- **Higher-Order Components (HOCs):** Functions that take a component and return a component. Classify as `non-component` — they're wrappers, not extraction candidates.
- **Layout wrappers:** Components like `<PageLayout>`, `<Container>`, `<Grid>` that only arrange children. Classify as `local-component` but note "layout wrapper — low extraction value" in the report.
- **Context providers:** Components whose primary purpose is providing context. Classify as `non-component`.
- **Render props / headless:** Components with no visual output. Classify as `non-component`.

---

## Routing: Replacement vs. Intake

Before assigning tiers, check whether the component has a DS equivalent:

- If `classification === "partial-match"` (script detected `partialMatchTarget`): this is a **Replacement Candidate**. Do NOT assign a tier. Route to Section 1 of the report. Perform prop compatibility analysis.
- If `classification === "local-component"` or `classification === "inline-pattern"`: this is an **Intake Candidate**. Assign a tier using the rules below.

This routing fires first. A component with a DS equivalent is never an intake candidate — it always goes through the replacement path.

---

## Candidate Tiers

After identifying intake candidates, tier them by extraction confidence:

### Tier 1: High confidence — Ready for DS
- Used by 3+ consumer files (high reuse signal)
- Has a clear, singular purpose (button, card, badge, input)
- Uses or could use design tokens (colors, spacing, typography)
- Well-structured: single root element, clear props, no business logic

### Tier 2: Likely relocate
- Used by 2+ consumers
- Already well-structured but lives in a feature directory
- May need minor adaptation (swap hardcoded values for tokens)
- Recommended action: `relocate-component`

### Tier 3: Needs review
- Used by 1-2 consumers OR usage is ambiguous
- May be tightly coupled to business logic
- Requires human judgment: extract, refactor, or leave in place

### Excluded (do not report as candidates)
- One-off components used only by their parent (e.g. a widget inside a dashboard)
- Components with heavy business logic (API calls, state management, routing)
- Components already in the design system directory

---

## Inline Element Candidates

Native HTML elements (`<button>`, `<input>`, `<select>`) inside components that have a DS equivalent. These are **not components** — they are elements inside components that can be swapped to DS components.

### Key distinction from component candidates
- Inline elements appear **even in excluded components**. A component excluded for "heavy business logic" may still contain `<button>` elements that are clean swap candidates. The parent's exclusion reason applies to the *component itself*, not its *elements*.
- They are grouped **per-element-type-per-file**: a file with 2 `<input>` elements → 1 entry (count=2). A file with `<button>` + `<input>` → 2 entries.
- The swap skill handles individual instances at execution time.

### Confidence levels

- **high** — standalone element, not in conditional/iteration, file does not already import the DS equivalent
- **medium** — element appears inside a ternary or conditional (`? <element>` or `&& <element>`)
- **low** — any of:
  - Element inside `.map()` / `.forEach()` (iteration pattern — may need different approach)
  - File already imports the DS equivalent for the same element type (may be intentional mix)
  - Element has a `role` attribute (likely serving a non-standard semantic purpose)
