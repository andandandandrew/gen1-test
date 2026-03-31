# Init Phase 1 — Questionnaire: Native-Only Platform Questions

This file is read by `phase-1-questionnaire.md` after platform routing determines `targets: ["native"]`. It contains ONLY the native-specific questions. Shared questions (§1.0, §1.1, B1, Section 1, Sections 4/5/6, B5) are in the parent router.

---

## Basic Mode — Native Questions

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

**B2 — Component library base:** Skipped. Silently set `componentLibrary.base: "none"`. (base-ui and shadcn-ui are web-only libraries with no React Native equivalents.)

**B3 — Styling approach:** Skipped. Apply defaults:
- If `nativeApproach: "uniwind"` → set `styling.approach: "tailwind-v4"` (UniWind uses Tailwind v4 class syntax)
- If `nativeApproach: "stylesheet"` → set `styling.approach: "tailwind-v4"` (default; this value is used for web-side token generation even if no web components exist)

**B4 — Icon library:**
```
[Basic mode · Q N of Y]
Icon library (React Native):
  [Mark detected option with ← detected in codebase/Figma as appropriate]
  1) @expo/vector-icons          [← detected in codebase if in package.json]
  2) react-native-vector-icons   [← detected in codebase if in package.json]
  3) lucide-react-native         [← detected in codebase if in package.json] [← detected in Figma if Lucide set found]
  4) none (use ReactNode)
  o) other — enter custom package name

Your choice (required — no default):
```

**Dynamic question count:** Y = 4 (B1, B1.5, B1.6, B5 — B2 and B3 skipped, B4 becomes native icons).

---

## Advanced Mode — Native Questions

### Section 2 — Platform & stack (native-specific portion)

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
[Section 2 of 6 — Platform & Stack · Q 1 of 3]
React version:
  [If detected: "Detected: [reactVersion]"]
  [If not detected: "Not detected — enter your React version (e.g. 19.0.0)"]

React version [[reactVersion or blank]]:
```

Q8 — Icon library (Pattern A + other):
```
[Section 2 of 6 — Platform & Stack · Q 2 of 3]
Icon library (React Native):
  [Mark detected option with ← detected in codebase/Figma as appropriate]
  1) @expo/vector-icons          [← detected in codebase if in package.json]
  2) react-native-vector-icons   [← detected in codebase if in package.json]
  3) lucide-react-native         [← detected in codebase if in package.json] [← detected in Figma if Lucide set found]
  4) none (use ReactNode)
  o) other — enter custom package name

Your choice (required — no default):
```
(If `o` chosen: also ask import path, TypeScript type, docs URL as follow-up free-text questions.)

### Section 3 — Styling (skipped for native-only)

Print:
```
[Section 3 of 6 — Styling · Skipped]
Native styling approach already set to [nativeApproach] in Section 2. Web styling questions do not apply.
```

Silently apply defaults:
- If `nativeApproach: "uniwind"` → set `styling.approach: "tailwind-v4"`
- If `nativeApproach: "stylesheet"` → set `styling.approach: "tailwind-v4"`

Proceed to Section 4.

---

After completing native-specific questions, return to the parent router for shared sections (4/5/6) and final save.
