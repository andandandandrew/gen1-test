# Init Phase 1 — Questionnaire: Web-Only Platform Questions

This file is read by `phase-1-questionnaire.md` after platform routing determines `targets: ["web"]`. It contains ONLY the web-specific questions. Shared questions (§1.0, §1.1, B1, Section 1, Sections 4/5/6, B5) are in the parent router.

---

## Basic Mode — Web Questions

**B2 — Component library base:**
```
[Basic mode · Q N of Y]
Component library base:
  [If @base-ui/react in deps: mark option 2 with ← detected in codebase]
  [If shadcn in deps: mark option 3 with ← detected in codebase]
  1) none              (scratch HTML — full control over markup)
  2) base-ui           [← detected in codebase if @base-ui/react in deps]
  3) shadcn-ui         [← detected in codebase if shadcn in deps]

Your choice (required — no default):
```
Note: `radix` is NOT offered as a standalone option. `@radix-ui/*` packages are transitive dependencies of shadcn-ui, not a directly supported library wrapper. Only `base-ui` and `shadcn-ui` have wrapper rules (`_shared/library-wrapper-rules-*.md`).

**B3 — Styling approach:**
```
[Basic mode · Q N of Y]
Styling approach:
  [Mark detected option with ← detected in codebase]
  1) tailwind-v4               [← detected in codebase if tailwind-v4 detected]
  2) css-modules               [← detected in codebase if css-modules detected]
  3) vanilla-css

Your choice (required — no default):
```

**B4 — Icon library:**
```
[Basic mode · Q N of Y]
Icon library:
  [Mark detected option with ← detected in codebase/Figma as appropriate]
  1) lucide-react                [← detected in codebase if in package.json] [← detected in Figma if in Figma]
  2) @heroicons/react            [← detected in codebase/Figma if detected]
  3) @phosphor-icons/react       [← detected in codebase/Figma if detected]
  4) @tabler-icons/react         [← detected in codebase/Figma if detected]
  5) react-icons                 [← detected in codebase/Figma if detected]
  6) none (use ReactNode)
  o) other — enter custom package name

Your choice (required — no default):
```

**Dynamic question count:** Y = 5 (B1, B2, B3, B4, B5).

---

## Advanced Mode — Web Questions

### Section 2 — Platform & stack (web-specific portion)

Q7 — React version (Pattern B):
```
[Section 2 of 6 — Platform & Stack · Q 1 of 2]
React version:
  [If detected: "Detected: [reactVersion]"]
  [If not detected: "Not detected — enter your React version (e.g. 19.0.0)"]

React version [[reactVersion or blank]]:
```

Q8 — Icon library (Pattern A + other):
```
[Section 2 of 6 — Platform & Stack · Q 2 of 2]
Icon library:
  [If detected from Figma: mark with ← detected]
  [If detected from package.json: mark with ← detected (package.json)]
  1) lucide-react                [← detected]
  2) @heroicons/react            [← detected if found]
  3) @phosphor-icons/react       [← detected if found]
  4) @tabler-icons/react         [← detected if found]
  5) react-icons                 [← detected if found]
  6) none (use ReactNode)
  o) other — enter custom package name

Your choice [1]:
```
(If detected package matches one of the options, pre-select it as ← detected and put it at position 1 or mark it in its natural position. If `o` chosen: also ask import path, TypeScript type, docs URL as follow-up free-text questions.)

### Section 3 — Styling

Q10 — Styling approach (Pattern A):
```
[Section 3 of 6 — Styling · Q 1 of 1]
Styling approach:
  [Mark detected option with ← detected in codebase]
  1) tailwind-v4               [← detected in codebase if tailwind-v4 detected]
  2) tailwind-v3               [← detected in codebase if tailwind-v3 detected]
  3) css-modules               [← detected in codebase if css-modules detected]
  4) vanilla-css

Your choice (required — no default):
```
(If tailwind-v3 detected, add a note line: `  Note: Tailwind v4 upgrade is recommended but not required.`)

After the styling answer, ask follow-up sub-questions appropriate to the chosen approach.

*If tailwind-v4 or tailwind-v3:*

Q10a — Conditional class utility (Pattern A):
```
[Section 3 of 6 — Styling · Q 1a of 3]
Conditional class utility:
  [Mark detected util with ← detected if found]
  1) clsx ← default            [or ← detected]
  2) cn (local wrapper)        [or ← detected]
  3) classnames                [or ← detected]
  4) twMerge                   [or ← detected]
  5) none

Your choice [1]:
```

Q10b — @apply usage (Pattern A):
```
[Section 3 of 6 — Styling · Q 2a of 3]
Allow @apply in CSS files?
  [If detected: mark ← detected]
  1) no ← default              [or ← detected]
  2) yes                       [or ← detected]

Your choice [1]:
```

Q10c — Token class usage (Pattern A):
```
[Section 3 of 6 — Styling · Q 3a of 3]
Token class usage style:
  1) token-classes ← default   (use @theme utility names like bg-brand-primary)
  2) arbitrary-values          (use arbitrary CSS var references like bg-[var(--color-brand-primary)])
  Editable later in design-gen.config.json

Your choice [1]:
```

*If css-modules:*

Q10a — Selector nesting (Pattern A):
```
[Section 3 of 6 — Styling · Q 1a of 4]
Selector nesting (& operator in .module.css)?
  [Mark detected value with ← detected]
  1) yes ← default             [or ← detected]
  2) no                        [or ← detected]

Your choice [1]:
```

Q10b — Local CSS variable shadows (Pattern A):
```
[Section 3 of 6 — Styling · Q 2a of 4]
Local CSS variable shadows (scoped --var overrides within module)?
  1) no ← default
  2) yes

Your choice [1]:
```

Q10c — Class naming (Pattern A):
```
[Section 3 of 6 — Styling · Q 3a of 4]
Class naming convention:
  1) flat ← default   (.button-root)
  2) BEM              (.button__root)

Your choice [1]:
```

Q10d — @layer organization (Pattern A):
```
[Section 3 of 6 — Styling · Q 4a of 4]
@layer organization (@layer components { } wrapping)?
  1) no ← default
  2) yes

Your choice [1]:
```

*If vanilla-css:*

Q10a — Selector nesting (Pattern A):
```
[Section 3 of 6 — Styling · Q 1a of 3]
Selector nesting (& operator)?
  [Mark detected value with ← detected]
  1) yes ← default             [or ← detected]
  2) no                        [or ← detected]

Your choice [1]:
```

Q10b — Class naming (Pattern A):
```
[Section 3 of 6 — Styling · Q 2a of 3]
Class naming convention:
  Note: vanilla CSS classes are global — component-name prefix is always applied (e.g. .button-root).
  1) flat ← default   (.button-root)
  2) BEM              (.button__root)

Your choice [1]:
```

Q10c — @layer organization (Pattern A):
```
[Section 3 of 6 — Styling · Q 3a of 3]
@layer organization (@layer components { } wrapping)?
  1) no ← default
  2) yes

Your choice [1]:
```

---

After completing web-specific questions, return to the parent router for shared sections (4/5/6) and final save.
