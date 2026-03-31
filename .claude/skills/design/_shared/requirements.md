# MCP Requirements by Command

| Command | Figma Console MCP | Notes |
|---------|-------------------|-------|
| `init-figma-design-system` | **Required** | Must be connected before Phase 0 |
| `add-component` | **Required** | Must be connected before Step 1 |
| `pull-components` / `update-component` | **Required** | Must be connected before Step 1 |
| `pull-variables` / `update-variables` | **Required** | Must be connected before Step 1 |
| `pull-styles` / `update-styles` | **Required** | Must be connected before Step 1 |
| `push-variables` | **Required** | Must be connected; uses write tools |
| `push-styles` | **Required** | Must be connected; uses `figma_execute` |
| `push-components` | **Required** | Must be connected; uses component property + visual write tools |
| `add-variables` | **Required** | Must be connected before Step 1 |
| `diff-variables` | **Required** | Must be connected before Step 1 |
| `diff-components` | **Required** | Must be connected before Step 1 |
| `audit-variables` | **Required** | Must be connected before Step 1 |
| `audit-component` | **Required** | Must be connected before Step 3 |
| `status-variables` | **Required** | Must be connected before Step 1 |
| `sync-status` | **Required** | Must be connected before Step 1 |
| `code-connect` | **Required** | Must be connected before Step 2 |
| `generate-figma` | **Required** | Must be connected before Step 0 |
| `generate-code` | Not required | Purely local file operation |
| `generate-docs` | **Required** | Must be connected before Step 1 |
| `update-docs` | **Required** | Must be connected before Step 1 |
| `detach-component` | Not required | Purely local file operation |
| `sync-fonts` | Optional | MCP used only for Figma cross-reference |
| `rename-component` | Not required | Purely local file operation |
| `deprecate-component` | Not required | Purely local file operation |
| `component-namespacing` | Not required | Purely local config + file operation |
| `swap-icon-library` | Not required | Purely local file operation |
| `development-remove-design-system` | Not required | Purely local file operation |
