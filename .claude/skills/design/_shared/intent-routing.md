# Intent Routing

When user input after `/design` does not match any explicit command above, treat it as a **natural language intent** and route to the best-matching command using these signals and rules.

## Intent Signals

| Pattern | Example phrases |
|---------|----------------|
| `pull-*` | "sync from figma", "update my css variables", "get latest tokens/styles" |
| `add-component <Name>` | "import Badge from figma", "add the Modal component" |
| `push-*` | "send to figma", "push my css vars/styles/props to figma" |
| `diff-*` | "what changed in tokens/styles/components", "show differences", "compare" |
| `audit-*` | "score the tokens/Button", "check parity", "grade", "how healthy" |
| `status-*` | "list all tokens/styles/components", "show inventory", "what exists" |
| `sync-status` | "overall sync report", "system health", "how synced are we" |
| `remove-*` | "delete Badge", "remove the Card component/tokens/style" |
| `rename-*` | "rename Button to PrimaryButton" |
| `deprecate-component` | "deprecate Badge", "mark Alert as deprecated" |
| `generate-figma` | "create a toggle in figma", "design a card in figma" |
| `generate-code` | "create a toggle component", "build me a sidebar" |
| `generate-docs` / `update-docs` | "write stories for Button", "refresh parity report for Card" |
| `validate` | "check config health", "is everything configured right" |
| `help` | "what commands are available", "how do I use this" |

Use **Routing Rules** below to resolve `*` → the correct target (`variables`, `styles`, or `components`).

## Routing Rules

1. **Exact match first.** If input matches an explicit command name (with or without args), use it. Zero ambiguity, zero regression risk.
2. **Extract arguments from natural language.** If intent includes a component name or target, extract it. E.g., "remove the Card component" → `remove-component Card`. "rename Button to PrimaryButton" → `rename-component Button PrimaryButton`.
3. **Target inference keywords:**
   - "tokens" / "variables" / "vars" / "css variables" → `*-variables` commands
   - "styles" / "typography" / "effects" / "fonts" → `*-styles` commands
   - A specific component name (capitalized) or "components" → `*-components` commands
4. **Verb inference keywords:**
   - "what changed" / "differences" / "compare" → `diff-*`
   - "list" / "show" / "inventory" / "what exists" → `status-*`
   - "check" / "score" / "grade" / "parity" / "audit" / "health" → `audit-*`
   - "sync from figma" / "pull" / "update from figma" / "get latest" → `pull-*`
   - "send to figma" / "push" / "update figma" → `push-*`
   - "delete" / "remove" / "drop" → `remove-*`
   - "rename" → `rename-*`
   - "deprecate" / "mark deprecated" → `deprecate-component`
   - "create" / "generate" / "build" / "design" (with "in figma") → `generate-figma`
   - "create" / "generate" / "build" (without "in figma") → `generate-code`
   - "import" / "add" (from figma) → `add-component` or `add-variables`
5. **Ambiguous intent → ask.** If the verb is clear but the target is unclear (e.g., "check the tokens" could be status, diff, or audit), present the top 2-3 candidate commands with one-line descriptions and ask the user to pick.
6. **Unresolvable intent → fall back to help.** If no verb or target can be inferred, read and follow `.claude/skills/design/help.md`.
7. **Single action only.** Do not chain multiple commands from one intent. Execute the first resolved action; suggest follow-ups if appropriate.

For MCP requirements by command, see `_shared/requirements.md`.
