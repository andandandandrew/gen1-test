# Init Phase 5 — Component Selection + Generation

### 5.1 Get full component inventory

Call:
```
figma_get_design_system_kit({
  include: ["components", "tokens"],
  includeImages: true,
  format: "full"
})
```

**Fallback:** If the kit returns 0 components, call:
```
figma_search_components({ query: "*" })
```

Print which source was used:
- Kit returned components → `"Found N components via design system kit."`
- Fallback triggered → `"Design system kit returned 0 components (components may not be published). Found N components via search fallback."`

Use whichever result set has components for the rest of Phase 5.

### 5.2 Present component table

Print the full inventory as a table:

```
| # | Component    | Type | Variants | Suggested batch |
|---|--------------|------|----------|-----------------|
| 1 | Button       | atom | 12       | atoms           |
| 2 | TextInput    | form | 6        | forms           |
| 3 | Card         | layout | 3     | layout          |
| ...
```

### 5.2.5 Dependency resolution + generation ordering

After building the component table, determine the generation order so leaf/atom components are generated before their parents.

**Step A — Detect dependencies:**

For each selected component, call `figma_get_component_for_development(nodeId, includeImage: false)` sequentially (figma-console is single-threaded). From each response, recursively walk the `children` array and collect any node where `type === "INSTANCE"`. For each instance node:
- Record its `name` (e.g., "Button")
- Match the name against the selected component set (case-insensitive)
- If matched, this component **depends on** that child

Build a dependency map: `{ ComponentName: [list of dependency names from the selected set] }`. Ignore instances that don't match any selected component (e.g., icons, external components).

**Step A — Logging:** After building the dependency map, print the detection method and results:
- If instance data was found: `"Dependency detection: API path — [N] of [M] components had nested instances detected."`
- If no instance data: `"Dependency detection: Fallback path (type-based ordering) — API returned no useful instance data."`

**Step B — Topological sort:**

Sort the selected components so dependencies are generated before dependents:
1. Components with no in-set dependencies (leaf nodes / atoms) come first
2. Components that only depend on already-sorted components come next
3. If a cycle is detected (A depends on B, B depends on A), break the cycle by placing the component with fewer dependencies first, and log a warning:
   > ⚠ Circular dependency detected between `A` and `B` — generating `A` first (fewer dependencies). `B` may use inline HTML for `A`.

**Step C — Update the component table:**

Re-print the table with "Gen Order" and "Dependencies" columns:

```
| # | Component    | Type   | Variants | Dependencies | Gen Order |
|---|--------------|--------|----------|--------------|-----------|
| 1 | Button       | atom   | 12       | —            | 1         |
| 2 | Tag          | atom   | 4        | —            | 2         |
| 3 | Empty State  | layout | 2        | Button       | 3         |
| ...
```

**Step D — Record in design-gen.init-state.json:**

Write `dependencyMap` and `generationOrder` (ordered array of component names) to `design-gen.init-state.json`.

Also write `detectionMethod: "api" | "fallback"` to `design-gen.init-state.json`.

**Step D.5 — Dependency confirmation gate (soft):**

After recording the dependency map and generation order, present the table to the user with a soft confirmation:

```
Generation order determined. Review the dependency table above.
Type **confirm** to proceed to component selection, or describe any reordering you'd like.
```

This is a soft gate — the user can type "confirm" to proceed immediately. If the user provides reordering instructions, apply them and re-print the table before proceeding.

**Fallback:** If `figma_get_component_for_development` fails or returns no useful instance data, fall back to type-based ordering:
1. Atoms and indicators first (Spinner, Loading Bar, Logo, Avatar)
2. Interactive atoms next (Button, Tag)
3. Feedback/overlay components (Toast, Tooltip, Banner)
4. Composite/layout components last (Empty State, and any others with "Show" boolean props suggesting nested content)

Within each tier, alphabetical order.

### Storybook Prerequisite Check (hard gate)

Before proceeding to component generation, verify that Storybook infrastructure exists:

1. Check for `.storybook/main.ts` (or `.storybook/main.js`) — the app config file
2. Check for `storybook/ComponentDocs.tsx` under the design system root — the shared docs page component

**If both exist:** proceed to GATE 3.

**If `.storybook/main.ts` is missing:** STOP with error:
> Storybook config not found at `.storybook/main.ts`. Phase 2 scaffold must create this file before components can be generated. Re-run `/design init` and ensure Storybook packages are installed (`npx storybook@latest init`).

**If `ComponentDocs.tsx` is missing:** STOP with error:
> Design system Storybook utilities not found. Phase 2 scaffold must create `storybook/ComponentDocs.tsx`. Re-run `/design init` from Phase 2.

This gate ensures Phase 5 never generates stories without a working Storybook setup. Phase 2 is the sole owner of Storybook config scaffolding — Phase 5 validates, never generates.

### GATE 3

Read `initMode` from `design-gen.init-state.json` `questionnaireAnswers.initMode`.

Ask: "Which components should I generate? Options:
- `all` — generate all components
- A batch name (e.g. `atoms`, `forms`)
- Specific names (e.g. `Button, TextInput`)"

**Mode note:** Print the active init mode from questionnaire answers:
- If `initMode: "validate-first"`: "Init mode: **validate-first** — I'll generate the reference component first and pause for your review before continuing."
- If `initMode: "auto-accept"`: "Init mode: **auto-accept** — all components will generate without per-component review gates."

**Do not proceed until the user selects.**

Set `autoAcceptParity` in `design-gen.init-state.json`:
- `validate-first` → `autoAcceptParity: false` (reference component reviewed; remaining run with `autoAccept: true` after approval)
- `auto-accept` → `autoAcceptParity: true`

Also record `selectedComponents` in `design-gen.init-state.json`.

### 5.3 Generate selected components

### 5.3a Bulk-Fetch Optimization

Before spawning any component subagents, fetch shared data once:

1. Call `figma_search_components({ query: "*" })` — extract each component's `nodeId` and `componentKey`
2. Call `figma_get_token_values()` — get all token values

**Note:** The `figma_get_component_for_development` calls were already made in §5.2.5 for dependency detection. Do not repeat them.

Pass these as part of each subagent's context. **Before each spawn**, update `generatedSiblings` to include all components that have been successfully generated so far in this batch:

```
{
  "componentName": "<ComponentName>",
  "configPath": "<configPath>",
  "autoAccept": <autoAccept>,
  "skipParity": <skipParity>,
  "figmaNodeId": "<nodeId from bulk search>",
  "componentKey": "<componentKey from bulk search>",
  "tokenValues": "<serialized token values>",
  "feedbackNotes": "<optional>",
  "generatedSiblings": ["Button", "Tag"],
  "dependencyMap": { "<ComponentName>": ["Button", "Tag"] }
}
```

- `generatedSiblings` — components already generated in this init batch (updated before each spawn)
- `dependencyMap` — the full dependency map from §5.2.5 (passed to every subagent for context)

This eliminates (N-1) redundant `figma_search_components` and (N-1) redundant `figma_get_token_values` calls when generating N components.

---

**First: check dry-run mode**

Read `dryRun` from `questionnaireAnswers.dryRun`.

**If `dryRun: true`:** Do NOT spawn any subagents. Instead, print a generation plan:

```
⚠ DRY RUN — Component generation plan

  #   Component       Output files
  ─── ──────────────  ──────────────────────────────────────────────────────
  1   Button          components/Button/Button.tsx
                      components/Button/Button.stories.tsx
                      components/Button/index.ts
  2   TextInput       components/TextInput/TextInput.tsx
                      ...
  [n] ...

  Estimated parity checks:   [n × parity.maxIterations max]
  Estimated subagent spawns: [n]
  [If codeConnect enabled: "  + [n] Code Connect subagents"]

  No component files were written. Run /design init-figma-design-system
  again (with dryRun: no) to generate.
```

Write `design-gen.init-state.json` with `phaseComplete: 5, dryRunCompleted: true`. Then **skip Phase 6** entirely and proceed to Final Summary.

---

**If `dryRun: false` (normal mode): continue below.**

Read `skipParity` from `questionnaireAnswers.skipParity`.

**If `initMode: "validate-first"`:**

1. Identify the reference component: use `questionnaireAnswers.referenceComponent` if set, otherwise the **first component in the generation order** from §5.2.5 (this will be a leaf/atom component with no dependencies).
2. Spawn one subagent for the reference component only (with `autoAccept: false`, `skipParity` passed through).
3. After the agent returns, print the generated files (TSX + stories + parity score or "Skipped").
4. **Reference component review gate:**
   > "Review the reference component above. **Approve** to continue generating the remaining [n] components with the same patterns. Or provide feedback to adjust patterns before continuing."
   - If approved: spawn remaining components with `autoAccept: true` (sequential, as below).
   - If feedback: re-spawn the reference component subagent with feedback appended to the prompt. Max 2 feedback rounds; if not approved after 2, offer to approve as-is or abort.
5. Generate remaining components sequentially with `autoAccept: true`.

**If `initMode: "auto-accept"`:**

Spawn subagents for all selected components sequentially with `autoAccept: true`.

---

**Subagent prompt template (both modes):**

```
Agent(
  subagent_type: "general-purpose",
  prompt: """
  You are running /design add-component as a subagent.

  Subagent context:
  {
    "componentName": "<ComponentName>",
    "configPath": "<configPath>",
    "autoAccept": <autoAccept>,
    "skipParity": <skipParity>,
    "figmaNodeId": "<nodeId from bulk search>",
    "componentKey": "<componentKey from bulk search>",
    "tokenValues": "<serialized token values>",
    "feedbackNotes": "<optional feedback from validate-first review>",
    "generatedSiblings": <array of component names already generated>,
    "dependencyMap": <full dependency map from §5.2.5>
  }

  Read .claude/skills/design/add-component.md and follow Steps 1–10 completely.
  Skip Step 0 (Figma connection already verified by the parent).
  MANDATORY: Before writing any component code in Step 4, you MUST capture a Figma
  screenshot via figma_take_screenshot(nodeId) in Step 2 and visually analyze the design.
  Do NOT rely on component name assumptions — the actual visual design may differ
  significantly from what the name suggests. If the screenshot call fails, retry once.
  If it fails twice, log a warning and proceed, but add "screenshot-missing" to the
  parityReport discrepancies array with severity "warning".
  In Step 10, commit the component files immediately (do not defer the commit).
  If feedbackNotes is provided, apply that feedback when making styling or structure decisions.
  If figmaNodeId is provided, use it directly instead of calling figma_search_components.
  If tokenValues is provided, use them directly instead of calling figma_get_token_values.
  If generatedSiblings is provided, check the registry for each sibling during
  Child Detection (Step 2). If a sibling exists with status "synced", import it
  from the DS — do not generate inline HTML or prompt the user.
  Return the standard subagent payload JSON at the very end.
  """
)
```

Run agents **sequentially** (not concurrently) — the figma-console MCP does not support concurrent reads across agents. Wait for each agent to return before spawning the next.

Collect the `{ parityScore, commitHash, figmaNodeId }` payload from each agent. When `skipParity: true`, `parityScore` will be `null` — this is expected.

**After each agent completes:**
- Update `design-gen.init-state.json`: set `componentStatus.<Name>` to `"approved"` or `"deferred"` (errored/no score).
- **If `codeConnectEnabled: true`** in `questionnaireAnswers`, spawn a Code Connect subagent:

```
Agent(
  subagent_type: "general-purpose",
  prompt: """
  You are running /design code-connect as a subagent.

  Subagent context:
  {
    "componentName": "<ComponentName>",
    "figmaNodeId": "<nodeId from add-component agent payload>",
    "configPath": "<configPath>",
    "autoAccept": true
  }

  Read .claude/skills/design/code-connect.md and follow Steps 2–7 completely.
  Skip Step 1 (preference already set in config).
  Return the standard subagent payload JSON at the very end.
  """
)
```

Wait for the Code Connect agent to return before spawning the next component agent.

**Important registry note:** Each agent commits its own files and registry entry inline. The final commit in Phase 5 therefore covers only `design-gen.init-state.json` itself.

### GATE 4

After all selected components are done, print a parity summary table:

```
| Component | Score | Badge    | Human-intervention items |
|-----------|-------|----------|--------------------------|
| Button    | 94    | 🟢       | 0                        |
| TextInput | 82    | 🟡       | 2                        |
| Card      | —     | ⬜ Skip  | —                        |  ← when skipParity: true
```

If `skipParity: true`, note: "Parity checks were skipped. Run `/design audit-component <Name>` to check parity at any time."

Ask: "Accept results? You can also select components for manual touch-up, or run another batch."

**Do not proceed until the user confirms.**

Write `design-gen.init-state.json` with `phaseComplete: 5`.
