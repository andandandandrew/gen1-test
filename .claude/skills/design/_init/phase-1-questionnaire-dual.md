# Init Phase 1 — Questionnaire: Dual-Platform Questions

This file is read by `phase-1-questionnaire.md` after platform routing determines `targets: ["web", "native"]`. It contains ONLY the dual-platform-specific questions. Shared questions (§1.0, §1.1, B1, Section 1, Sections 4/5/6, B5) are in the parent router.

---

## Basic Mode — Dual-Platform Questions

**B1.6 — Native styling approach:**

First, display navigation detection result (informational, not a question):
```
[If navigation detected:]
Navigation: [library] v[version] detected ← will inform usage examples
```

Then ask the native styling question:
```
[Basic mode · Native styling]
Native styling approach:
  [If uniwindInstalled: mark option 2 with ← detected in codebase]
  1) stylesheet       (StyleSheet.create + useTheme hook — maximum control)
  2) uniwind          (Tailwind CSS v4 classes via UniWind — build-time compilation)

Your choice (required — no default):
```

Map: 1 → `"stylesheet"`, 2 → `"uniwind"`.

**B2 — Component library base:**
```
[Basic mode · Q N of Y]
Component library base (web target only — native components use scratch RN primitives):
  [If @base-ui/react in deps: mark option 2 with ← detected in codebase]
  [If shadcn in deps: mark option 3 with ← detected in codebase]
  1) none              (scratch HTML — full control over markup)
  2) base-ui           [← detected in codebase if @base-ui/react in deps]
  3) shadcn-ui         [← detected in codebase if shadcn in deps]

Your choice (required — no default):
```

**B3 — Styling approach:**
```
[Basic mode · Q N of Y]
Web styling approach (native styling already set to [nativeApproach] in B1.6):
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
  Web + Native icons — select a package that supports both platforms, or choose separate packages below.
  [Mark detected option with ← detected in codebase/Figma as appropriate]
  1) lucide-react + lucide-react-native   [← detected if lucide-react in deps]
  2) @expo/vector-icons                    [← detected in codebase if in package.json]
  3) react-native-vector-icons             [← detected in codebase if in package.json]
  4) @phosphor-icons/react                 [← detected in codebase/Figma if detected]
  5) none (use ReactNode)
  o) other — enter custom package name

Your choice (required — no default):
```

**Dynamic question count:** Y = 7 (B1, B1.5, B1.6, B2, B3, B4, B5).

---

## Advanced Mode — Dual-Platform Questions

### Section 2 — Platform & stack (dual-platform portion)

Q6.6 — Native styling approach:

First, display navigation detection result (informational, not a question):
```
[If navigation detected:]
Navigation: [library] v[version] detected ← will inform usage examples
```

Then ask:
```
[Section 2 of 6 — Platform & Stack · Q 6.6]
Native styling approach:
  [If uniwindInstalled: mark option 2 with ← detected in codebase]
  1) stylesheet       (StyleSheet.create + useTheme hook — maximum control)
  2) uniwind          (Tailwind CSS v4 classes via UniWind — build-time compilation)

Your choice (required — no default):
```

Map: 1 → `"stylesheet"`, 2 → `"uniwind"`.

Q7 — React version (Pattern B):
```
[Section 2 of 6 — Platform & Stack · Q 1 of 4]
React version:
  [If detected: "Detected: [reactVersion]"]
  [If not detected: "Not detected — enter your React version (e.g. 19.0.0)"]

React version [[reactVersion or blank]]:
```

Q8 — Icon library (Pattern A + other):
```
[Section 2 of 6 — Platform & Stack · Q 2 of 4]
Icon library:
  Web + Native icons — select a package that supports both platforms, or choose separate packages below.
  [Mark detected option with ← detected in codebase/Figma as appropriate]
  1) lucide-react + lucide-react-native   [← detected if lucide-react in deps]
  2) @expo/vector-icons                    [← detected in codebase if in package.json]
  3) react-native-vector-icons             [← detected in codebase if in package.json]
  4) @phosphor-icons/react                 [← detected in codebase/Figma if detected]
  5) none (use ReactNode)
  o) other — enter custom package name

Your choice (required — no default):
```
(If `o` chosen: also ask import path, TypeScript type, docs URL as follow-up free-text questions.)

### Section 3 — Styling (dual-platform: web styling only)

Q10 — Web styling approach (Pattern A):
```
[Section 3 of 6 — Styling · Q 1 of 1]
Web styling approach (native styling already set to [nativeApproach]):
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

After completing dual-platform questions, return to the parent router for shared sections (4/5/6) and final save.
