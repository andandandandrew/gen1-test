# Shared Fragment: Common Error Conditions

These error conditions apply to most skills. Include them in addition to skill-specific errors.

| Condition | Action |
|---|---|
| Config file not found (`design-gen.config.json`) | If `--target` provided or `design-gen.codebase.json` exists: continue in standalone mode (see `_shared/environment-mode-detection.md`). If neither: enter interactive mode. Only stop if the user declines to proceed without config. |
| Registry file not found | Continue with empty registry; warn if registry data was expected |
| Figma Console MCP timeout (>30s) | Retry once. If still failing: "Figma Console MCP is not responding. Check Desktop Bridge connection." |
| User cancels at any gate | Stop cleanly. Print what was not modified. No partial writes. |
