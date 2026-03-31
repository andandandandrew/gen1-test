# Init Phase 1 — Questionnaire

This file is the questionnaire router. It contains shared questions and delegates platform-specific questions to variant files:
- `_init/phase-1-questionnaire-web.md` — web-only targets
- `_init/phase-1-questionnaire-rn.md` — native-only targets
- `_init/phase-1-questionnaire-dual.md` — dual-platform targets

---

### 1.0 Seed file pre-fill (optional)

Before presenting any questions, ask:

```
Do you have a seed defaults file to pre-fill your configuration?
(Provide the path to a seed-defaults.md file, or type **skip** to continue without one)
```

If the user provides a path:
1. Read the file.
2. Parse key-value pairs from the markdown. The file uses the same format as the seed doc output from Phase 1.2, minus project-specific values. Match section headers and bullet points like `- Approach: tailwind-v4` or `- Init mode: validate-first`.
3. Store the parsed values as `seedDefaults` object in memory.
4. Print: `Seed defaults loaded from [path] — [n] values pre-filled.`

**Priority chain for questionnaire answers:**
1. Detection (Figma MCP + codebase scan) — always takes precedence
2. Explicit user answer during interview
3. Seed defaults from `seed-defaults.md`
4. Hardcoded defaults in this skill

When presenting a question whose answer is in `seedDefaults` (and not overridden by detection):
- For free-text questions: pre-fill the detected/default prompt with the seed value, and annotate it `(seed default)`.
- For fixed-option questions: mark the matching option with `← seed default`.

If the user skips or doesn't provide a seed file, set `seedDefaults = {}` and proceed normally.

---

### 1.1 Setup mode selector

Ask the user which setup mode to use:

```
Setup mode:
  1) basic    — confirm Figma file, choose platform & styling, pick icons & component library, enable Code Connect ← default
  2) advanced — full interview (17–22 questions depending on platform and styling choices)

Your choice [1]:
```

Save the result immediately to `design-gen.init-state.json` as `setupMode: "basic" | "advanced"`.

- If **basic**: proceed to **Step 1.2a** (basic mode branch).
- If **advanced**: proceed to **Step 1.2b** (full questionnaire).

---

### 1.2a Basic mode (5–7 required questions)

**Interaction instructions** — print once before the first question:
```
For all questions: type the option number to select, or type "confirm" to accept the detected/default value. Type "skip" to use defaults on optional questions. Type "b" to go back to the previous question.
```

**B1 — Figma source file:**
```
[Basic mode · Q 1 of Y]
Figma source file:
  Detected: "[fileName]" (key: [fileKey])

Type **confirm** to accept, or enter a different file key:
```

**B1.5 — Platform targets (conditional — only if `reactNativeInstalled`):**

If `reactNativeInstalled` is `false`, silently default to `targets: ["web"]` and skip this question.

If `reactNativeInstalled` is `true`:
```
[Basic mode · Platform targets]
We detected React Native in your project. Platform targets:
  1) web          ← React (web) only
  2) native       ← React Native only
  3) web, native  ← Both (dual-platform)
  [If react-native-web also detected: annotate option 3 with ← detected in codebase]

Your choice (required — no default):
```

Map: 1 → `["web"]`, 2 → `["native"]`, 3 → `["web", "native"]`.
If `targets` includes `"native"`, record `reactNativeVersion` from detection.

### Platform routing (basic mode)

Based on the `targets` answer from B1.5 (or the silent `["web"]` default):

- **`["web"]`** → Read and follow `_init/phase-1-questionnaire-web.md` § Basic Mode
- **`["native"]`** → Read and follow `_init/phase-1-questionnaire-rn.md` § Basic Mode
- **`["web", "native"]`** → Read and follow `_init/phase-1-questionnaire-dual.md` § Basic Mode

After the variant file's questions are answered, continue with **B5** below.

**B5 — Code Connect:**
```
[Basic mode · Q Y of Y]
Enable Figma Code Connect?
  1) no ← default
  2) yes

Your choice [1]:
```
(If yes: follow-up free-text prompt: `Storybook URL for Code Connect [leave blank to set later]:`)

After collecting the required answers, **silently apply all remaining defaults**:

| Answer key | Silent default |
|---|---|
| `dsName` | Derived from Figma file name (`suggestedDSName`) |
| `packageNamespace` | `@ds` |
| `outputDirectory` | `src/design-system/` |
| `repoStructure` | `standalone` (or `monorepo` if detected) |
| `platform.targets` | `["web"]` (or answered in B1.5 if RN detected) |
| `platform.reactNativeVersion` | Detected from `package.json`, else `null` |
| `styling.nativeApproach` | `"stylesheet"` (or answered in B1.6 if native target) |
| `platform.navigation` | Detected from `package.json`, else `null` |
| `reactVersion` | Detected from `package.json`, else `latest` |
| `conditionalClassUtil` | `clsx` (Tailwind only; detected value takes priority) |
| `applyUsage` | `false` |
| `tokenClassUsage` | `token-classes` (Tailwind only) |
| `selectorNesting` | `true` (CSS Modules / vanilla only; detected value takes priority) |
| `localCSSVars` | `false` (CSS Modules only) |
| `classNaming` | `flat` (CSS Modules / vanilla only) |
| `layerOrganization` | `false` (CSS Modules / vanilla only) |
| `tokenSource` | `figma-variables` |
| `darkModeStrategy` | `data-theme` |
| `tokenNamespacePrefix` | `collection-based` |
| `directoryStructure` | `flat` |
| `exportNamespace` | `flat` |
| `propsNaming` | `suffixed` (or detected value) |
| `exportStyle` | `named-only` (or detected value) |
| `initMode` | `validate-first` |
| `referenceComponent` | `null` (first alphabetically at Phase 5) |
| `skipParity` | `false` |
| `dryRun` | `false` |

Set `questionnaireComplete: true` in `design-gen.init-state.json` and proceed directly to **Step 1.3 (Generate seed doc)**.

---

### 1.2b Advanced mode (full questionnaire)

### 1.2 Run questionnaire

Present the interview in six sections. For each section:
- **Detected values**: For fixed-option questions, mark the detected option `← detected`. For free-text questions, pre-fill the value as the prompt default (e.g. `React version [19.0.0]:`).
- **Blocking undetected values**: ask directly; do not continue until answered.
- **Deferrable values**: mark the default inline (`← default`); note "Editable later in `design-gen.config.json`."

Ask **one question per message**. Wait for the user's answer before asking the next. Do not batch or group questions.

Open each question message with a progress indicator:
```
[Section X of 6 — <Section Name> · Q Y of Z]
```
Example: `[Section 2 of 6 — Platform & Stack · Q 2 of 4]`

**Input handling (apply to every question):**

| User types | Meaning |
|---|---|
| `[number]` | Select that numbered option (fixed-option questions) |
| Enter (blank) | Accept the default — option `1` for fixed-option questions, pre-filled value for free-text questions |
| `o` or `other` | Enter a custom free-text value (only for questions that include an `o) other` entry) |
| `s` or `skip` | Accept the hardcoded default for optional questions; for required questions, re-prompt with "This field is required — please enter a value." |
| `b` or `back` | Re-ask the previous question; restore its prior answer as the current pending value |
| Any other text | Use as the explicit answer (free-text questions only) |

**Section 1 — Project identity**

Q1 — Design system name (Pattern B, required):
```
[Section 1 of 6 — Project Identity · Q 1 of 5]
Design system name (Required):
  Suggested: "[suggestedDSName from Figma detection]" (derived from Figma file name)

Design system name:
```
(No default since it's required and user-specific; leave prompt blank)

Q2 — Package namespace (Pattern B):
```
[Section 1 of 6 — Project Identity · Q 2 of 5]
Package namespace / import alias:
  Default: @ds (used in TypeScript path alias, e.g. import from '@ds/Button')
  Editable later in design-gen.config.json

Package namespace [@ds]:
```

Q3 — Output directory (Pattern B):
```
[Section 1 of 6 — Project Identity · Q 3 of 5]
Output directory:
  Default: src/design-system/ — all generated files will live here
  Editable later in design-gen.config.json

Output directory [src/design-system/]:
```

Q4 — Figma source file (Pattern A — yes/change):
```
[Section 1 of 6 — Project Identity · Q 4 of 5]
Figma source file:
  Detected: "[fileName]" (key: [fileKey])
  1) Yes, use this file ← detected · default
  2) Enter a different Figma file key

Your choice [1]:
```
(If 2 selected: free-text prompt for file key)

Q5 — Repo structure (Pattern A):
```
[Section 1 of 6 — Project Identity · Q 5 of 5]
Repo structure:
  [If monorepo detected: show detected option marked ← detected]
  1) standalone ← default   [or ← detected if detected]
  2) monorepo               [or ← detected if detected]

Your choice [1]:
```

**Section 2 — Platform & stack**

Q6.5 — Platform targets (Pattern C — conditional on detection):
```
[Section 2 of 6 — Platform & Stack · Q 1 of 4]
Platform targets:
  1) web          ← React (web) only
  2) native       ← React Native only
  3) web, native  ← Both (dual-platform)
  [If reactNativeInstalled detected: annotate matching option with ← detected in codebase]
  [If react-native-web detected: annotate option 3 with ← detected in codebase]

Your choice:
```

Map answer to `platform.targets`:
- 1 → `["web"]`
- 2 → `["native"]`
- 3 → `["web", "native"]`

If `targets` includes `"native"`, also record `reactNativeVersion` from detection.

### Platform routing (advanced mode)

Based on the `targets` answer from Q6.5:

- **`["web"]`** → Read and follow `_init/phase-1-questionnaire-web.md` § Advanced Mode
- **`["native"]`** → Read and follow `_init/phase-1-questionnaire-rn.md` § Advanced Mode
- **`["web", "native"]`** → Read and follow `_init/phase-1-questionnaire-dual.md` § Advanced Mode

After the variant file's questions are answered, continue with **Section 4** below.

<!-- componentLibraryBase: asked explicitly as B5 in basic mode. In advanced mode, asked as Q8b (after icon library). Valid values: "none", "base-ui", "shadcn-ui" (radix is not standalone — only transitive via shadcn-ui). -->

**Section 4 — Token architecture**

Q11 — Token source (Pattern A):
```
[Section 4 of 6 — Token Architecture · Q 1 of 3]
Token source:
  [If no variable collections detected: add note "No variable collections detected in Figma — figma-styles recommended."]
  1) figma-variables ← default
  2) figma-styles

Your choice [1]:
```

Q12 — Dark mode strategy (Pattern A):
```
[Section 4 of 6 — Token Architecture · Q 2 of 3]
Dark mode strategy:
  [If darkModeExists: mark data-theme ← detected]
  [If not detected: no annotation]
  1) data-theme ← default      (HTML attribute: data-theme="dark")    [or ← detected]
  2) prefers-color-scheme      (CSS media query)
  3) class                     (CSS class on root element)
  4) none                      (no dark mode)

Your choice [1]:
```

Q13 — Token namespace prefix (Pattern A + other):
```
[Section 4 of 6 — Token Architecture · Q 3 of 3]
Token namespace prefix:
  Detected collections: [list variableCollections names]
  1) collection-based ← default   (e.g. --color-base-bg-surface-1)
  o) other — enter custom prefix
  Editable later in design-gen.config.json

Your choice [1]:
```

**Section 5 — Component architecture**

*(Replaces standalone Phase 4.6 Namespacing)*

Q14 — Directory structure (Pattern A):
```
[Section 5 of 6 — Component Architecture · Q 1 of 4]
Directory structure:
  1) flat ← default     (components/Button/Button.tsx)
  2) grouped            (components/atoms/Button/Button.tsx)

Your choice [1]:
```

Q15 — Export namespace (Pattern A):
```
[Section 5 of 6 — Component Architecture · Q 2 of 4]
Export namespace:
  [If barrelIndexes detected: add note "Barrel index.ts files detected in existing components."]
  1) flat ← default     (import { Button } from '@ds/components/Button')
  2) namespaced         (import { Button } from '@ds/components')

Your choice [1]:
```

Q16 — Props interface naming (Pattern A):
```
[Section 5 of 6 — Component Architecture · Q 3 of 4]
Props interface naming:
  [Mark detected style with ← detected if found]
  1) suffixed ← default   (ButtonProps, TextInputProps)    [or ← detected]
  2) local                (Props — only one component per file)    [or ← detected]

Your choice [1]:
```

Q17 — Export style (Pattern A):
```
[Section 5 of 6 — Component Architecture · Q 4 of 4]
Export style:
  [Mark detected style with ← detected if found]
  1) named-only ← default    [or ← detected]
  2) default-only            [or ← detected]
  3) both                    [or ← detected]

Your choice [1]:
```

**Section 6 — Workflow & integrations**

*(Replaces standalone Phase 4.5 Code Connect + the --auto-accept-parity CLI flag)*

Q18 — Init mode (Pattern A):
```
[Section 6 of 6 — Workflow & Integrations · Q 1 of 5]
Init mode:
  1) validate-first ← default   (generate one reference component, review it, then continue)
  2) auto-accept                 (generate all selected components without per-component review gates)

Your choice [1]:
```

Q19 — Reference component (Pattern B, only if validate-first):
```
[Section 6 of 6 — Workflow & Integrations · Q 2 of 5]
Reference component (validate-first only):
  Default: first component alphabetically from your selection

Reference component [first alphabetically]:
```
(Enter a specific component name or blank to use first alphabetically)

Q20 — Run parity checks (Pattern A):
```
[Section 6 of 6 — Workflow & Integrations · Q 3 of 5]
Run parity checks?
  Note: If skipped, stories show score: null.
  1) yes ← default
  2) no

Your choice [1]:
```

Q21 — Dry run (Pattern A):
```
[Section 6 of 6 — Workflow & Integrations · Q 4 of 5]
Dry run?
  Note: If yes — tokens and scaffold are generated, but no component files are written.
  1) no ← default
  2) yes

Your choice [1]:
```

Q22 — Code Connect (Pattern A):
```
[Section 6 of 6 — Workflow & Integrations · Q 5 of 5]
Enable Figma Code Connect?
  1) no ← default
  2) yes

Your choice [1]:
```
(If yes: follow-up Pattern B question: `Storybook URL for Code Connect [leave blank to set later]:`)

**Q count notes:**
- Section 2 Q count depends on platform detection: Q6.5 (platform targets) only appears if RN detected; Q6.6 (native styling) only appears if targets includes "native". Adjust count accordingly.
- Section 3: If `targets: ["native"]`, skip entirely (0 questions). Otherwise, sub-question count (`Z`) depends on styling approach: tailwind has 3 sub-questions, css-modules has 4, vanilla-css has 3.
- Section 6 Q count: Q19 only appears if validate-first is selected. When presenting Q20 with auto-accept, skip Q19 and advance accordingly.
- The "Storybook URL" follow-up to Q22 (if yes) is not a numbered question in the progress indicator — it's a direct follow-up prompt.

**Save cadence:** Buffer answers in memory during each section. Write `currentQuestion` and `partialAnswers` to `design-gen.init-state.json` only at **section boundaries** (after completing Section 1, Section 2, etc.) and on questionnaire completion. This reduces write operations from ~22 to ~7.

Exception: if the user navigates back across a section boundary (e.g., from Section 3 Q1 back to Section 2), ensure the completed section's state was saved before allowing the back navigation.

On questionnaire completion: set `questionnaireComplete: true`, `currentQuestion: null`, copy `partialAnswers` → `questionnaireAnswers`, clear `partialAnswers` to `null`.

**Trade-off:** If the conversation crashes mid-section, the user loses that section's answers on resume (at most 3–5 questions). This is acceptable given the significant latency improvement from fewer file write round-trips.

Collect all answers into a `questionnaireAnswers` object.
