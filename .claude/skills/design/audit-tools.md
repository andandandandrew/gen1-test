# Workflow: audit-tools

Detects changes in MCP tool schemas since last snapshot. Maps changes to affected skill files and shared fragments, then generates recommendations for skill tree updates.

**Direction:** Read-only (snapshot update requires approval)

## Checklist

```
[ ] Step 0 — [BASH] Check MCP server versions
[ ] Step 1 — [LLM]  Fetch current tool schemas
[ ] Step 2 — [LLM]  Load stored snapshot
[ ] Step 3 — [LLM]  Diff schemas
[ ] Step 4 — [LLM]  Map changes to skill files
[ ] Step 5 — [LLM]  Print report with recommendations
[ ] Step 6 — [GATE] Update snapshot (optional)
```

---

## Step 0 — Check MCP Server Versions

Check installed vs latest published versions for both MCP servers. Run these in parallel:

### 0a — figma-console-mcp

figma-console-mcp is installed via npx (on-demand, cached at `~/.npm/_npx/`).

```bash
# Installed version
cat ~/.npm/_npx/*/node_modules/figma-console-mcp/package.json 2>/dev/null | grep '"version"' | head -1

# Latest published version
npm view figma-console-mcp version
```

If the npx cache path doesn't exist, try:
```bash
npx figma-console-mcp --version 2>/dev/null
```

### 0b — Claude AI Figma plugin

The official Figma MCP plugin is managed by Claude Code's plugin system.

```bash
# Installed versions
ls ~/.claude/plugins/cache/claude-plugins-official/figma/ 2>/dev/null
```

The highest version directory is the active one.

There is no npm registry for this plugin — it's managed by Claude's plugin infrastructure. Version updates happen automatically when Claude Code updates plugins.

### 0c — Print version header

Include in the Step 5 report header:

```
MCP Server Versions
  figma-console-mcp:  installed {X.Y.Z}, latest {A.B.C} {✓ up to date | ⚠ update available}
  Claude AI Figma:    installed {X.Y.Z} (plugin-managed)
```

If an update is available, add to recommendations:
```
→ Run `npx figma-console-mcp@latest` or clear npx cache to update.
  Then re-run /design audit-tools to capture new tool schemas.
```

---

## Step 1 — Fetch Current Tool Schemas

### 1a — Fetch figma-console tools (deferred)

Use `ToolSearch` to enumerate all figma-console tools:

```
ToolSearch(query: "+figma", max_results: 100)
```

If the result count equals `max_results`, run additional queries to catch overflow:
- `ToolSearch(query: "+figjam", max_results: 20)`
- `ToolSearch(query: "+token_browser", max_results: 5)`
- `ToolSearch(query: "+ds_dashboard", max_results: 5)`

For each returned tool definition:
1. Extract the tool name, stripping `mcp__figma-console__` prefix
2. Extract `description` (full text)
3. Extract `parameters` object, removing the `$schema` key

### 1b — Fetch Claude AI Figma tools (loaded)

These tools are loaded directly via SKILL.md `allowed-tools` — they are NOT deferred and cannot be found via ToolSearch. Extract their schemas from your current conversation context.

Expected tools (8):
- `get_design_context`
- `get_variable_defs`
- `get_metadata`
- `get_screenshot`
- `get_code_connect_map`
- `get_code_connect_suggestions`
- `add_code_connect_map`
- `send_code_connect_mappings`

For each, strip `mcp__claude_ai_Figma__` prefix and record the same fields: name, description, parameters (without `$schema`).

If any expected tool is NOT available in the current context, record it as `{ "status": "unavailable" }` — this may indicate the tool was removed or the MCP server is not connected.

### 1c — Build current schema map

Organize into a structured object:

```json
{
  "version": 1,
  "createdAt": "<ISO timestamp>",
  "updatedAt": "<ISO timestamp>",
  "servers": {
    "figma-console": {
      "tools": { "<tool_name>": { "description": "...", "parameters": {...} }, ... }
    },
    "claude_ai_Figma": {
      "tools": { "<tool_name>": { "description": "...", "parameters": {...} }, ... }
    }
  }
}
```

---

## Step 2 — Load Stored Snapshot

Read `.claude/skills/design/_shared/tool-schema-snapshot.json`.

**First run (file does not exist):** Skip Steps 3–5. Print:

```
Tool Schema Audit — Initial Snapshot
═══════════════════════════════════════

No previous snapshot found. Creating baseline.

Captured: {N} figma-console tools, {M} Claude AI Figma tools
Written to: .claude/skills/design/_shared/tool-schema-snapshot.json

Run /design audit-tools again after MCP server updates to detect changes.
```

Then write the current schema map to the snapshot file and stop.

---

## Step 3 — Diff Schemas

Compare current (Step 1) vs stored (Step 2). Produce four change categories:

### 3a — New tools
Tools present in current that are absent from the snapshot. Record: server, tool name, full parameter list.

### 3b — Removed tools
Tools present in the snapshot that are absent from current. Record: server, tool name.

### 3c — Changed parameters
For each tool present in both current and snapshot, deep-compare the `parameters` object:

- **Added properties:** keys in current `properties` not in snapshot
- **Removed properties:** keys in snapshot `properties` not in current
- **Modified properties:** same key but different `type`, `description`, `enum` values, constraints (`minimum`, `maximum`, `minItems`, `maxItems`), `default`, or nested `items` schema
- **Required changes:** properties added to or removed from `required` array

Recurse into nested objects (e.g., `items.properties` for array parameters) up to depth 4. Flag deeper changes as "complex schema change — manual review recommended."

### 3d — Description changes
Compare tool descriptions using normalized text (trim whitespace, collapse multiple spaces to single). Flag tools where the normalized description differs — description changes often signal behavioral changes.

---

## Step 4 — Map Changes to Skill Files

For each changed or removed tool, find which skill files reference it:

1. `Grep` for the tool's short name (e.g., `figma_batch_create_variables`) across `.claude/skills/design/**/*.md`
2. Record: `{ tool, changeType, affectedFiles: [{ path, lineNumbers }] }`

Also perform an **allowed-tools gap analysis**:
- Parse SKILL.md `allowed-tools` list into a set of tool names (stripping MCP prefixes)
- **Allowed but unavailable:** tools in SKILL.md `allowed-tools` that are NOT in the current schema (Step 1)
- **Available but not allowed:** tools in current schema (Step 1) that are NOT in SKILL.md `allowed-tools`
- **Referenced but not allowed:** tools referenced in skill `.md` files (via Grep) that are NOT in SKILL.md `allowed-tools`

---

## Step 5 — Print Report

### Report structure

```
Tool Schema Audit
═══════════════════════════════════════

Snapshot: {stored.updatedAt} ({N} days ago)
Current:  {X} figma-console tools, {Y} Claude AI Figma tools
Stored:   {A} figma-console tools, {B} Claude AI Figma tools

───────────────────────────────────────
NEW TOOLS ({count})

  {server}:
    + {tool_name}
      Params: {param1} ({type}, {required?}), {param2} ...
      → {recommendation}

───────────────────────────────────────
REMOVED TOOLS ({count})

  {server}:
    - {tool_name}
      BREAKING — referenced in:
        - {file} (lines {N}, {M})
      → Remove references or find replacement

───────────────────────────────────────
CHANGED TOOLS ({count})

  {tool_name}:
    ~ Added params: {name} ({type}), ...
    ~ Removed params: {name}   ← BREAKING
    ~ Modified: {name}.type changed from {old} to {new}
    ~ Required: +{name}   ← BREAKING
    Affected files:
      - {file} (lines {N}, {M})
    → {recommendation}

───────────────────────────────────────
DESCRIPTION CHANGES ({count})

  {tool_name}:
    ~ Description updated ({summary of change})
    Affected files:
      - {file} (lines {N}, {M})
    → Review for behavioral assumptions

───────────────────────────────────────
ALLOWED-TOOLS GAPS

  Allowed but unavailable:
    {tool_name} — in SKILL.md but not found in MCP server
  Available but not allowed:
    {tool_name} — available from {server}, not in SKILL.md
  Referenced but not allowed:
    {tool_name} — referenced in {file}, not in SKILL.md

───────────────────────────────────────
Summary: {new} new, {removed} removed, {changed} changed, {desc} description-only
```

### Recommendation heuristics

Apply these rules to generate the `→` recommendation lines:

**New tools:**
- Name contains `component` → suggest relevant component skills (pull-components, add-component, push-components)
- Name contains `variable` or `token` → suggest variable/token skills
- Name contains `batch` or `bulk` → suggest replacing individual-call patterns in affected workflows
- Name contains `screenshot` or `capture` → suggest parity-loop fragment
- Name contains `lint` or `audit` → suggest audit skills
- Always append: "Add to SKILL.md allowed-tools if adopting"

**Removed tools:**
- Flag as BREAKING with all affected files
- If a tool with a similar name exists (e.g., `figma_capture_screenshot` vs `figma_take_screenshot`), suggest it as replacement

**Changed parameters — additions:**
- If param has a `default` value → "Non-breaking addition"
- If param is added to `required` → "BREAKING: existing calls will fail without this param"
- Suggest specific usage if the param is relevant to the workflow in the affected file

**Changed parameters — removals:**
- Always flag as BREAKING
- List all affected files with line numbers

**Description changes:**
- Flag as "behavioral change signal"
- Recommend reviewing assumptions in affected skill files and shared fragments

---

## Step 6 — Update Snapshot

<!-- shared: _shared/approval-gate.md -->

Ask the user:

> Update tool schema snapshot? This records the current tool schemas as the new baseline for future diffs.

If approved:
1. Set `updatedAt` to current ISO timestamp on the current schema map from Step 1
2. Preserve the original `createdAt` from the stored snapshot (or set to now if first run)
3. Write to `.claude/skills/design/_shared/tool-schema-snapshot.json`

If declined, print:
```
Snapshot not updated. Run /design audit-tools again to re-check.
```

---

## Error Handling

| Condition | Action |
|---|---|
| ToolSearch returns 0 results | Warn: "figma-console MCP server may not be connected. Connect and retry." |
| Snapshot file malformed JSON | Treat as first run: print warning, offer to overwrite |
| Claude AI Figma tools not in context | Record as unavailable; note in report header that Claude AI Figma MCP may not be connected |
| SKILL.md cannot be read | Skip allowed-tools gap analysis; note in report |
