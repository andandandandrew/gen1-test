# Shared Fragment: Figma Console MCP Preflight Check

This workflow requires the **Figma Console MCP** server (`figma-console`).

Verify that `mcp__figma-console__figma_get_status` is available in your tool list. If it is not present, stop immediately and print:

> **Figma Console MCP not installed.**
> Install from: https://docs.figma-console-mcp.southleft.com/
> After installing, restart Claude Code and re-run `<skill-command>`.

Once confirmed available, call:
```
figma_get_status()
```

If the Desktop Bridge plugin is not connected, stop and print:

> **Figma Desktop Bridge not connected.**
> 1. Open **Figma Desktop** (not browser Figma)
> 2. Go to **Plugins → Development → Figma Desktop Bridge**
> 3. Confirm the plugin shows **"Connected"**
> 4. Re-run `<skill-command>`
>
> If the plugin is not listed, install it from the Figma community: search "Figma Desktop Bridge" in Plugins.

If the file cannot be found (e.g. wrong fileKey), stop and print:

**In full/config-only mode:**
> **Figma file not found.**
> Check `figma.fileKey` in `src/design-system/design-gen.config.json`.
> Current value: `<config.figma.fileKey>`
> The file may have been moved, renamed, or your access may have been revoked.

**In standalone/interactive mode:**
> **Figma file not detected.**
> Open the target Figma file in Figma Desktop, then re-run `<skill-command>`.
> The standalone workflow detects the currently open file via `figma_get_status()`.

Replace `<skill-command>` with the specific skill invocation for this workflow (e.g. `/design add-component <ComponentName>`).
