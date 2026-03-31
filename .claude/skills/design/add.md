# Workflow: add

Unified add command. Auto-detects which side has the asset and routes to the appropriate skill.

**Usage:**
```
/design add Button              # component (default target)
/design add --variables ColorScale   # variables
/design add --styles Heading         # styles
```

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Parse target + name
[ ] Step 1 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 2 — [LLM]   Detect existence on both sides
[ ] Step 3 — [LLM]   Route to appropriate skill
```

---

## Step 0 — [SCRIPT] Parse Target + Name

Parse the command arguments:

| Input | Target | Name |
|-------|--------|------|
| `add Button` | `components` (default) | `Button` |
| `add --variables ColorScale` | `variables` | `ColorScale` |
| `add --styles Heading` | `styles` | `Heading` |
| `add --components Dialog` | `components` | `Dialog` |

If no target flag is provided, default to `components`.

---

## Step 1 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design add <Name>` -->

---

## Step 2 — [LLM] Detect Existence on Both Sides

### For components:
- **Figma:** `figma_search_components(query: "<Name>")` — does a matching component exist?
- **Code:** `Glob("<paths.components>/<Name>/")` — does a directory exist?

### For variables:
- **Figma:** `figma_get_variables` filtered by name pattern — do matching variables exist?
- **Code:** `Grep` in `<paths.tokensCSS>` for `--*<name>*` pattern

### For styles:
- **Figma:** `figma_get_styles` and check for matching style names
- **Code:** `Grep` in style CSS files for matching class/var names

---

## Step 3 — [LLM] Route to Appropriate Skill

Based on detection results:

### Case 1: Figma-only (exists in Figma, not in code)
Route to the Figma→Code add skill:
- Components: read and follow `.claude/skills/design/add-component.md`
- Variables: read and follow `.claude/skills/design/add-variables.md`
- Styles: read and follow `.claude/skills/design/add-styles.md`

### Case 2: Code-only (exists in code, not in Figma)
Route to the Code→Figma push skill:
- Components: read and follow `.claude/skills/design/push-components.md`
- Variables: read and follow `.claude/skills/design/push-variables.md`
- Styles: read and follow `.claude/skills/design/push-styles.md`

### Case 3: Both sides have it
Print:
```
"<Name>" already exists on both sides.
  Use /design pull-<target> to sync Figma → code
  Use /design push-<target> to sync code → Figma
  Use /design diff-<target> to see differences
```
Stop.

### Case 4: Neither side has it
Print:
```
"<Name>" was not found in Figma or in code.
  Check the name and try again.
```
Stop.

---

## Error Handling

| Condition | Action |
|---|---|
| No arguments | Print usage and stop |
| Figma search returns multiple matches | List matches; ask user to specify |
| Target flag unrecognized | Print: "Unknown target. Use --components, --variables, or --styles" |
