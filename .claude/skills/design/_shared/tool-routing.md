# Shared Fragment: Tool Routing

Two MCP servers provide Figma data: **figma-console** (Plugin API, read+write) and **Claude AI Figma** (REST API, read-only). Use both for component reads; only figma-console for writes.

---

## Hybrid Strategy (validated 2026-03-22)

For component context-gathering, call BOTH tool sources in parallel:

### Structural scaffold: `get_design_context` (Claude AI Figma)

Call: `mcp__claude_ai_Figma__get_design_context(nodeId, fileKey, clientFrameworks: "react", clientLanguages: "typescript")`

Use for:
- Component shape and JSX hierarchy
- Prop identification and naming
- Sub-component decomposition hints
- Tailwind class patterns and structural layout

**Do NOT trust** its token values, layout measurements, disabled/focus handling, or icon rendering. These are known to be inaccurate (see Known Limitations below).

If `get_design_context` is unavailable or errors, fall back to the figma-console-only pipeline (the 4-call pattern without it). Do not block the workflow.

### Authoritative data: figma-console tools (override `get_design_context`)

- `figma_get_component_for_development(nodeId)` → exact layout values, fills with `boundVariables`, typography specs
- `figma_get_component_details(componentKey)` → authoritative property schema, variant axes, defaults
- `figma_take_screenshot(nodeId)` → live screenshot for parity verification

### How to synthesize

1. Start from `get_design_context` code structure (component shape, prop names, JSX hierarchy)
2. **Override ALL token references** with values from `figma_get_component_for_development` `boundVariables`
3. **Override ALL layout values** (height, padding, gap, border-radius) with figma-console measurements
4. **Override ALL prop types/defaults** with `figma_get_component_details` property schema
5. Replace `<img>` icon tags with `lucide-react` components
6. Remove all Figma node IDs (`data-node-id`, `data-name`, `id="node-..."`)
7. Convert Figma slash-notation variables to project CSS custom property names (e.g., `status\/info\/700` → `--color-status-info-700`)

### Child component check

Before generating code, check the component registry for existing children:
- If a child component exists with `status: "synced"`, import it from the design system — do not generate an inline replacement
- If a child component does not exist in the registry, flag it to the user:
  > Child component `<Name>` not found in registry. Generate it first with `/design add-component <Name>`, or proceed with an inline sub-component?

---

## Token / Variable Data

- **Primary:** `figma_get_token_values()` — all collections, all modes
- **Supplementary:** `get_variable_defs(nodeId, fileKey)` — scopes which tokens a specific node uses (optional, not critical path)
- **For guaranteed-fresh data:** Use `figma_execute` with async Plugin API (see `_shared/variable-freshness.md`)

---

## Screenshots

- **Parity verification:** Always use `figma_take_screenshot` (plugin, live state) — required for the parity loop
- `get_design_context` includes a screenshot — use for initial visual reference only

---

## Write Operations — HARD CONSTRAINT

All writes MUST use figma-console tools. Claude AI Figma tools are read-only REST API. Push workflows, parity loop, write preflight, and CSS-to-Figma visual map are unchanged.

---

## Known Limitations

| Tool | Issue |
|------|-------|
| `get_design_context` | Hallucinates token levels (e.g., `success-700` instead of `success-500`) |
| `get_design_context` | Hallucinates sizes (e.g., `h-9` instead of `h-10` for 40px) |
| `get_design_context` | Uses generic disabled styling (`opacity-50`) instead of token-based |
| `get_design_context` | Exposes `state` (hover/focus/pressed) as a prop instead of CSS pseudo-classes |
| `get_design_context` | Renders icons as `<img>` with expiring remote asset URLs |
| `get_design_context` | Uses Figma slash-notation variables (`var(--status\/info\/700)`) |
| `get_variable_defs` | Returns resolved hex only — no alias chain data, no mode differentiation |
| `figma_get_variables` | `refreshCache: true` does NOT reliably invalidate the MCP cache |

---

## Last Validated: 2026-03-22

## Update Protocol

- Re-validate after MCP server updates, or quarterly
- Test: run one medium-complexity component through the hybrid pipeline, verify token accuracy against `figma_get_component_for_development` `boundVariables`
- Update **this fragment only** — skill files reference it via `<!-- shared: -->`, they do not hardcode tool choices
