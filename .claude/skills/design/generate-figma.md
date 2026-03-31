# Workflow: generate-figma

Creates a new Figma component from a text prompt. No existing source required — this is generative, not sync.

**Direction:** Prompt → Figma

## Subagent Mode

This workflow can be invoked as a subagent by orchestrators.

When invoked as a subagent, the prompt context will include a JSON block:
```json
{
  "componentName": "Card",
  "prompt": "A card with image, title, description, and action buttons",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- Read `configPath` to populate all `<paths.*>`, `<parity.*>`, and `<commands.*>` values.
- `autoAccept: true` → skip the interpretation confirmation in Step 1 AND the approval gate in Step 5.
- `autoAccept: false` or absent → normal interactive mode; confirm interpretation in Step 1 and stop at Step 5.

**Return payload** — when running as a subagent, print this JSON block at the very end:
```json
{
  "componentName": "<ComponentName>",
  "source": "figma",
  "figmaNodeId": "<nodeId of created component>",
  "registryDiff": { "added": ["ComponentName"] },
  "commitHash": "<sha from git>"
}
```

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [LLM]    Interpret prompt
[ ] Step 2 — [LLM]    Design component structure
[ ] Step 3 — [SCRIPT] Create in Figma
[ ] Step 4 — [LLM]    Validation + iteration loop (max 3)
[ ] Step 5 — [LLM]    STOP: present to user
[ ] Step 6 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design generate-figma <prompt>` -->

After confirming connection, fetch available tokens and components:

```
figma_get_variables()
  → available variable collections and modes

figma_search_components(query: "")
  → existing components for potential composition
```

---

## Step 1 — [LLM] Interpret Prompt

Parse the user's text description into a structured interpretation:

1. **Component name** — PascalCase name derived from the prompt
2. **Sub-elements** — list of child elements (e.g. image, title, description, actions container)
3. **Variants** — enumerable variants (e.g. size=sm/md/lg, style=primary/secondary/ghost)
4. **Boolean toggles** — show/hide flags (e.g. showImage, dismissable)
5. **Text properties** — editable text slots (e.g. title, description, buttonLabel)
6. **Instance swap slots** — slots for swappable child components (e.g. icon, avatar)
7. **States** — interaction states (hover, focus, disabled) implied by the component type
8. **Token mapping plan** — which variable collections to use for fills, text, spacing
9. **Composition plan** — any existing Figma components to use as children (from Step 0 search)

### Interpretation Confirmation

**If `autoAccept: true`:** Skip confirmation, proceed directly to Step 2.

**If interactive mode (default):** Present the interpretation summary and wait for user confirmation:

```
Component: <Name>

Sub-elements:
  - <element 1> (<type>)
  - <element 2> (<type>)

Variants:
  - <prop>: <value1> | <value2> | ...

Boolean toggles: <list>
Text properties: <list>
Instance swap slots: <list>

Token collections: <which collections will be used>
Existing components to compose: <list or "none">

Proceed? (approve / adjust)
```

Wait for user approval before continuing. If the user provides adjustments, incorporate them and re-present.

---

## Step 2 — [LLM] Design Component Structure

Define the complete Figma component structure before writing any code:

1. **Frame hierarchy** — Auto Layout nesting, direction (horizontal/vertical), padding, gaps
2. **Token bindings** — for each visual property:
   - Fills → which color variable (from variables fetched in Step 0)
   - Text → typography styles (font family, size, weight, line height)
   - Spacing → spacing variables for padding and gaps
   - Border radius → radius variables
3. **Component properties** — full list with Figma property types:
   - `VARIANT` — for enumerable variants
   - `BOOLEAN` — for show/hide toggles
   - `TEXT` — for editable text content
   - `INSTANCE_SWAP` — for swappable child components
4. **Variant set plan** — if multiple variants exist, define the ComponentSet structure:
   - Each variant combination gets its own component within the set
   - Naming convention: `Property1=Value1, Property2=Value2`
5. **Sizing strategy** — which frames use "fill container" vs "hug contents" vs fixed size

Document this complete spec — it serves as the reference for both creation (Step 3) and validation (Step 4).

---

## Step 3 — [SCRIPT] Create in Figma

### 3a — Find or Create Section

```javascript
// via figma_execute
let section = figma.currentPage.findOne(n => n.type === 'SECTION' && n.name === 'Generated Components');
if (!section) {
  section = figma.createSection();
  section.name = 'Generated Components';
  section.x = 0;
  section.y = 0;
}
```

### 3b — Check for Name Collision

```
figma_search_components(query: "<ComponentName>")
```

If a component with this exact name already exists, stop and ask the user:
> Component `<ComponentName>` already exists in Figma. Choose: **overwrite**, **rename** (suggest `<ComponentName>V2`), or **abort**.

Wait for response before continuing. In `autoAccept` mode, append a numeric suffix and continue.

### 3c — Build Component

Build the component frame-by-frame following the spec from Step 2.

**For a single-variant component (no variant set):**

1. Create the root component frame via `figma_execute`:
   ```javascript
   const component = figma.createComponent();
   component.name = '<ComponentName>';
   // Set Auto Layout
   component.layoutMode = 'VERTICAL'; // or HORIZONTAL
   component.primaryAxisSizingMode = 'AUTO'; // hug contents
   component.counterAxisSizingMode = 'AUTO';
   component.paddingTop = <N>;
   component.paddingBottom = <N>;
   component.paddingLeft = <N>;
   component.paddingRight = <N>;
   component.itemSpacing = <N>;
   section.appendChild(component);
   ```

2. Add child elements via `figma_create_child` or `figma_execute`:
   - Text nodes: `figma_set_text` for content, set font properties
   - Frames: nested Auto Layout containers
   - Rectangles: decorative elements, backgrounds
   - Existing component instances: `figma_instantiate_component` if composing

3. Bind variables to fills via `figma_execute`:
   ```javascript
   const node = await figma.getNodeByIdAsync('<nodeId>');
   const variable = await figma.variables.getVariableByIdAsync('<variableId>');
   const fills = [figma.variables.setBoundVariableForPaint(
     { type: 'SOLID', color: {r: 0, g: 0, b: 0} },
     'color',
     variable
   )];
   node.fills = fills;
   ```

4. Resize the component via `figma_resize_node` to appropriate dimensions.

**For a variant set (multiple variants):**

1. Create individual variant components (each as `figma.createComponent()`)
2. Name each following Figma variant convention: `Property1=Value1, Property2=Value2`
3. Combine into a ComponentSet via `figma_execute`:
   ```javascript
   const variants = [/* array of component nodes */];
   const componentSet = figma.combineAsVariants(variants, section);
   componentSet.name = '<ComponentName>';
   ```
4. Arrange with `figma_arrange_component_set` if available

### 3d — Add Component Properties

For each property defined in Step 2:

```
figma_add_component_property(nodeId, propertyName, type, defaultValue)
```

Types: `BOOLEAN`, `TEXT`, `INSTANCE_SWAP`, `VARIANT`

---

## Step 4 — [LLM] Validation + Iteration Loop

Max `<parity.maxIterations>` iterations (default 3). No parity tool — validate against the prompt interpretation from Step 1.

### On every iteration, run these checks in sequence:

**1. Visual screenshot:**
```
figma_take_screenshot(nodeId)
```

**2. Structural audit** — `figma_get_component_details(componentKey)` to verify:
- [ ] All expected component properties exist with correct types
- [ ] Auto Layout is applied (not absolute positioning) on all containers
- [ ] Padding, gap, and sizing values match the spec from Step 2
- [ ] Fill container / hug contents behavior is correct

**3. Token binding audit** — `figma_execute` to walk the node tree:
```javascript
const node = await figma.getNodeByIdAsync('<nodeId>');
function auditNode(n) {
  const result = { name: n.name, type: n.type, issues: [] };
  if ('fills' in n && n.fills.length > 0) {
    const fill = n.fills[0];
    if (!fill.boundVariables?.color) {
      result.issues.push('Fill not bound to variable');
    }
  }
  if ('children' in n) {
    result.children = n.children.map(auditNode);
  }
  return result;
}
return auditNode(node);
```
Check:
- [ ] Color fills are bound to variables (not raw hex)
- [ ] Text styles reference typography tokens where available
- [ ] Spacing values use spacing variables where available

**4. Visual quality check** [LLM] — analyze the screenshot for:
- [ ] Elements are visually centered and aligned
- [ ] Proportions look reasonable for the component type
- [ ] Text is readable (not clipped, not overflowing)
- [ ] All variants render correctly (if variant set)

**5. Prompt fidelity check** [LLM] — compare screenshot + properties against original prompt:
- [ ] All requested elements are present
- [ ] Interaction model matches intent (e.g. "dismissable" → has boolean property)
- [ ] No extraneous elements were added

### On failure:

Collect all issues into a `validationIssues[]` array:
```json
{
  "check": "structural|token|visual|fidelity",
  "issue": "description of what's wrong",
  "fix": "what to change"
}
```

Apply fixes using appropriate Figma tools (`figma_execute`, `figma_resize_node`, `figma_set_fills`, etc.), then re-run the loop.

### Loop exit:

- **All checks pass** → exit, record `validationReport` with pass status
- **Issues remain after max iterations** → exit, record remaining issues with `"severity": "human-intervention"` in the validation report. Present these to the user at the approval gate.

---

## Step 5 — STOP: Present to User

**If `autoAccept: true`:** Skip this step. Proceed directly to Step 6.

**If interactive mode:**

**Do not proceed to Step 6 without explicit user approval.**

Present:
1. Final screenshot of the created component
2. Component property summary (name, type, default for each property)
3. Validation report:
   - Iterations run
   - Checks passed / failed
   - Any `human-intervention` issues remaining
4. Token binding coverage (how many fills/strokes are variable-bound vs raw)
5. Figma node location (page, section)

Suggest follow-up:
> To bring this into code, run: `/design add-component <ComponentName>`

<!-- shared: _shared/approval-gate.md -->

---

## Step 6 — After Approval: Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

1. **Update `<registry.path>`:**

   Read the current registry JSON (create if absent with `{ "lastUpdated": "", "components": {}, "tokens": {}, "styles": {} }`).

   Add entry for `<ComponentName>`:
   ```json
   {
     "figmaComponentName": "<ComponentName>",
     "codePath": null,
     "figmaNodeId": "<nodeId>",
     "lastSyncedAt": "<current ISO timestamp>",
     "parityScore": null,
     "syncedBy": "generate-figma",
     "status": "generated",
     "source": "figma"
   }
   ```

   Update root `lastUpdated` to current ISO timestamp. Write the file back.

2. Stage and commit:
   ```
   src/design-system/design-gen.registry.json
   ```
   Commit message: `feat: generate <ComponentName> component in Figma`

---

## Error Handling

| Condition | Action |
|-----------|--------|
| Figma Console not connected | Fail at Step 0 with connection instructions |
| No variable collections found | Warn; use raw hex values; note limitation in output |
| Component name already exists in Figma | Ask user: overwrite, rename, or abort (Step 3b) |
| `figma_execute` fails | Retry once; if still failing, report error and stop |
| Variable binding fails | Fall back to raw hex fill; note in validation report |
| Visual validation fails after max iterations | Present best result with known issues list |
| Ambiguous prompt | Ask clarifying questions before Step 2 |
