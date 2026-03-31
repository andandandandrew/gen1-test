# Workflow: audit-components

Runs parity checks on one or more components. Supports single, multi, or `--all`.

**Direction:** Read-only (updates parity data in story files + registry)

## Usage

```
/design audit-components Button            # single component
/design audit-components Button,Card,Tag   # multiple
/design audit-components --all             # all registered
```

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Parse arguments + resolve component list
[ ] Step 1 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 2 — [LLM]   Execute per-component audit
[ ] Step 3 — [LLM]   Summary report
```

---

## Step 0 — [SCRIPT] Parse Arguments + Resolve Component List

Same parsing as `pull-components`:
- Single name, comma-separated list, or `--all` (from registry)

---

## Step 1 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design audit-components <Names>` -->

---

## Step 2 — [LLM] Execute Per-Component Audit

### Single component mode

If only one component, read and follow `.claude/skills/design/audit-component.md` directly.

### Bulk-Fetch Optimization (multi-component only)

Before spawning subagents, fetch shared data once:

1. Call `figma_search_components({ query: "*" })` — extract each component's `nodeId`
2. Call `figma_get_token_values()` — get all token values

Pass `figmaNodeId` and `tokenValues` as part of each subagent's context. This eliminates (N-1) redundant search and token-value calls.

### Multi-component mode

For each component, **sequentially** spawn a subagent:

```json
{
  "componentName": "<Name>",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

The subagent reads `.claude/skills/design/audit-component.md` and executes the full workflow.

Collect return payloads.

---

## Step 3 — [LLM] Summary Report

```
Audit Components Summary
═══════════════════════════════════════

                    Previous    New     Delta    Discrepancies
Button                  85      88      +3       3 (1 critical)
Card                    88      88       0       2
Tag                     78      83      +5       4
───────────────────────────────────────
Average                 84      86      +2

Stories updated: 3
Registry updated: 3
```

---

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| Component not found | Skip with warning |
| `--all` but registry empty | Stop with message |
| Parity check fails for one | Log error, continue |

### Backward Compatibility

`/design audit-component <Name>` (singular) still routes to `audit-component.md` for single-component mode. `audit-components` (plural) is the new multi-component version.
