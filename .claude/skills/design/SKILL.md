---
name: design
description: "Design system workflows: pull/push/diff/audit/status/generate/rename/remove/deprecate/migrate for components, variables, and styles. Also: init, scan, extract, relocate, upgrade, swap, validate, help."
allowed-tools: mcp__figma-console__figma_get_status, mcp__figma-console__figma_search_components, mcp__figma-console__figma_get_component_for_development, mcp__figma-console__figma_get_component_details, mcp__figma-console__figma_get_token_values, mcp__figma-console__figma_check_design_parity, mcp__figma-console__figma_generate_component_doc, mcp__figma-console__figma_take_screenshot, mcp__figma-console__figma_get_variables, mcp__figma-console__figma_get_styles, mcp__figma-console__figma_get_design_system_kit, mcp__figma-console__figma_get_design_system_summary, mcp__figma-console__figma_post_comment, mcp__figma-console__figma_get_comments, mcp__figma-console__figma_delete_comment, mcp__figma-console__figma_execute, mcp__figma-console__figma_create_variable_collection, mcp__figma-console__figma_batch_create_variables, mcp__figma-console__figma_batch_update_variables, mcp__figma-console__figma_create_variable, mcp__figma-console__figma_update_variable, mcp__figma-console__figma_delete_variable, mcp__figma-console__figma_delete_variable_collection, mcp__figma-console__figma_setup_design_tokens, mcp__figma-console__figma_add_component_property, mcp__figma-console__figma_edit_component_property, mcp__figma-console__figma_delete_component_property, mcp__figma-console__figma_create_child, mcp__figma-console__figma_set_fills, mcp__figma-console__figma_set_text, mcp__figma-console__figma_resize_node, mcp__figma-console__figma_move_node, mcp__figma-console__figma_clone_node, mcp__figma-console__figma_rename_node, mcp__figma-console__figma_delete_node, mcp__claude_ai_Figma__get_code_connect_map, mcp__claude_ai_Figma__get_code_connect_suggestions, mcp__claude_ai_Figma__add_code_connect_map, mcp__claude_ai_Figma__send_code_connect_mappings, mcp__claude_ai_Figma__get_design_context, mcp__claude_ai_Figma__get_variable_defs, mcp__claude_ai_Figma__get_metadata, mcp__claude_ai_Figma__get_screenshot, Read, Write, Edit, Bash, Glob, Grep
---

# /design

Design system workflow router.

**Usage:** `/design <command> [args]`

If no subcommand is provided, read and follow `.claude/skills/design/help.md`. If the subcommand is unrecognized as an explicit command, read `.claude/skills/design/_shared/intent-routing.md` and apply its rules. If intent cannot be resolved, read and follow `.claude/skills/design/help.md`.

When a workflow file contains `<!-- shared: _shared/<name>.md -->`, read that fragment file from `.claude/skills/design/_shared/` and incorporate it inline.

When a workflow file contains `<!-- shared-if: <condition> : _shared/<name>.md -->`, evaluate the condition against the current config. If true, read and incorporate the fragment inline. If false, skip it entirely (saves context window). Example: `<!-- shared-if: RESOLVED_LIBRARY === "base-ui" : _shared/library-wrapper-rules-base-ui.md -->`

Library-specific `shared-if` uses `RESOLVED_LIBRARY` — the result of the resolution chain: `EFFECTIVE_CONFIG.componentLibrary.base → "none"`. In full/config-only modes, this resolves via `registry[component].libraryBase → config.componentLibrary.base`. In standalone/interactive modes, the registry lookup is skipped.

When a workflow file contains `<!-- profile: platform+styling -->`, resolve and load methodology profile(s) from `.claude/skills/design/_profiles/`. Profile resolution uses `EFFECTIVE_CONFIG` flags set during environment detection:

1. Determine the web profile from `config.styling.approach`:
   - `"tailwind-v4"` (or absent) → `_profiles/web-tailwind.md`
   - `"css-modules"` → `_profiles/web-css-modules.md`
   - `"vanilla-css"` → `_profiles/web-css-modules.md` (same structure, different naming — see Vanilla CSS section)
2. Determine the native profile from `config.styling.nativeApproach`:
   - `"stylesheet"` (or absent) → `_profiles/rn-stylesheet.md`
   - `"uniwind"` → `_profiles/rn-uniwind.md`
3. Load profiles based on platform flags:
   - `PLATFORM_INCLUDES_WEB && !PLATFORM_INCLUDES_NATIVE` → load web profile only
   - `PLATFORM_INCLUDES_NATIVE && !PLATFORM_INCLUDES_WEB` → load native profile only
   - `DUAL_PLATFORM` → load both web and native profiles
   - Default (no platform config) → load web profile only

Profiles are **flat** — they contain no `shared-if` tags. Each profile consolidates authoring rules, token access patterns, element mapping, file naming, and accessibility into a single document. This replaces the previous chain of conditional fragment loading for platform+styling rules.

Library wrapper rules (`base-ui`, `shadcn-ui`) remain as `shared-if` gates — they are orthogonal to the platform+styling profile.

**Runtime reference:** Use `CONTEXT.md` for all runtime reference needs. Do NOT read `README.md` during skill execution — it is a user-facing guide (1400+ lines) that is not needed at runtime. `CONTEXT.md` contains all constraints, rules, and reference data needed during execution.

Based on the subcommand, attempt to read `src/design-system/design-gen.config.json` for config values. If the file does not exist, the workflow's environment detection step (see `_shared/environment-mode-detection.md`) will handle configuration resolution via codebase inference or `design-gen.codebase.json`. Then read the corresponding workflow file and follow it completely:

### Unified Add
- `add` / `add <Name>` → read `.claude/skills/design/add.md`
- `add-component` / `add-component <Name>` → read `.claude/skills/design/add-component.md`
- `add-component <Name> --target <path>` → read `.claude/skills/design/add-component.md` (standalone mode — infers config from target directory)
- `add-variables` → read `.claude/skills/design/add-variables.md`
- `add-styles` → read `.claude/skills/design/add-styles.md`

### Pull (Figma → Code)
- `pull-variables` → read `.claude/skills/design/pull-variables.md`
- `pull-styles` → read `.claude/skills/design/pull-styles.md`
- `pull-components` → read `.claude/skills/design/pull-components.md`

### Push (Code → Figma)
- `push-variables` → read `.claude/skills/design/push-variables.md`
- `push-styles` → read `.claude/skills/design/push-styles.md`
- `push-components` → read `.claude/skills/design/push-components.md`

### Comparison (Read-Only)
- `diff-variables` → read `.claude/skills/design/diff-variables.md`
- `diff-styles` → read `.claude/skills/design/diff-styles.md`
- `diff-components` → read `.claude/skills/design/diff-components.md`
- `audit-variables` → read `.claude/skills/design/audit-variables.md`
- `audit-styles` → read `.claude/skills/design/audit-styles.md`
- `audit-component` → read `.claude/skills/design/audit-component.md`
- `audit-components` → read `.claude/skills/design/audit-components.md`
- `status-variables` → read `.claude/skills/design/status-variables.md`
- `status-styles` → read `.claude/skills/design/status-styles.md`
- `status-components` → read `.claude/skills/design/status-components.md`
- `sync-status` → read `.claude/skills/design/sync-status.md`
- `audit-tools` → read `.claude/skills/design/audit-tools.md`

### Local Mutations (Code-Only)
- `rename-component` → read `.claude/skills/design/rename-component.md`
- `rename-variables` → read `.claude/skills/design/rename-variables.md`
- `rename-styles` → read `.claude/skills/design/rename-styles.md`
- `remove-component` → read `.claude/skills/design/remove-component.md`
- `remove-variables` → read `.claude/skills/design/remove-variables.md`
- `remove-styles` → read `.claude/skills/design/remove-styles.md`
- `deprecate-component` → read `.claude/skills/design/deprecate-component.md`
- `detach-component` → read `.claude/skills/design/detach-component.md`

### Generation & Configuration
- `generate-figma` → read `.claude/skills/design/generate-figma.md`
- `generate-code` → read `.claude/skills/design/generate-code.md`
- `generate-docs` → read `.claude/skills/design/generate-docs.md`
- `update-docs` → read `.claude/skills/design/update-docs.md`
- `sync-fonts` → read `.claude/skills/design/sync-fonts.md`
- `code-connect` → read `.claude/skills/design/code-connect.md`
- `component-namespacing` → read `.claude/skills/design/component-namespacing.md`
- `swap-icon-library` → read `.claude/skills/design/swap-icon-library.md`

### Bootstrap
- `init-figma-design-system` / `init --from figma` → read `.claude/skills/design/init-figma-design-system.md`
- `init --from code` → read `.claude/skills/design/init-from-code.md`

### Utility
- `validate` → read `.claude/skills/design/validate.md`
- `help` → read `.claude/skills/design/help.md`

### Development
- `development-remove-design-system` → read `.claude/skills/design/development-remove-design-system.md`

### Migration
- `scan-components` → read `.claude/skills/design/scan-components.md`
- `extract-component` → read `.claude/skills/design/extract-component.md`
- `relocate-component` → read `.claude/skills/design/relocate-component.md`
- `upgrade-component` → read `.claude/skills/design/upgrade-component.md`
- `swap-instances` → read `.claude/skills/design/swap-instances.md`
- `audit-conformance` → read `.claude/skills/design/audit-conformance.md`
- `migrate-component` → read `.claude/skills/design/migrate-component.md`
- `migrate-to-design-system` → read `.claude/skills/design/migrate-to-design-system.md`

### Deprecated Aliases (route to new names — print warning before routing)

When any deprecated alias is used, print the following warning **before** loading the workflow file:
> **Deprecation notice:** `<old-command>` is deprecated. Use `<new-command>` instead. This alias will be removed in a future version.

- `update-variables` → print deprecation notice for `pull-variables`, then read `.claude/skills/design/pull-variables.md`
- `update-styles` → print deprecation notice for `pull-styles`, then read `.claude/skills/design/pull-styles.md`
- `update-component` → print deprecation notice for `pull-components`, then read `.claude/skills/design/pull-components.md`
