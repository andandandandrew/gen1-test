# Workflow: code-connect

Registers Figma Code Connect mappings after component generation, linking each Figma component to its generated code so designers see real prop-aware examples in Dev Mode rather than raw CSS output.

---

## Subagent Mode

This workflow can be invoked as a subagent by `init-figma-design-system` (Phase 5.3) or `add-component` (Step 10b).

When invoked as a subagent, the prompt context will include:
```json
{
  "componentName": "Button",
  "figmaNodeId": "<session nodeId from parent agent>",
  "configPath": "src/design-system/design-gen.config.json",
  "autoAccept": true
}
```

- Read `configPath` to populate all `<paths.*>` values and `codeConnect` config.
- `autoAccept: true` → skip Step 1 (preference already set in config). Read `codeConnect` values from config directly.
- `autoAccept: false` or absent → normal interactive mode; run Step 1 if config key is absent.

**Return payload** — when running as a subagent, print this JSON block at the very end:
```json
{
  "componentName": "<ComponentName>",
  "status": "new" | "updated",
  "variantsLinked": 3,
  "storyUrlSet": true
}
```

---

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 1 — Establish preference (skip if autoAccept or config present)
[ ] Step 2 — Check existing mappings (idempotent)
[ ] Step 3 — Get prop mapping suggestions
[ ] Step 4 — Build and register the mapping
[ ] Step 5 — Send all mappings
[ ] Step 5b — Post-registration verification
[ ] Step 6 — Post parity comment (if enabled)
[ ] Step 7 — Status log
```

---

## When This Skill Runs

### During `init-figma-design-system`
Runs as **Phase 5.3** after each component is generated. Before Phase 5 begins, the agent establishes a Code Connect preference (Step 1). If enabled, Step 2–7 execute after every component agent returns.

### During `add-component` or `update-component`
If `design-gen.config.json` has `"codeConnect": { "enabled": true }`, applies automatically after generation — do not prompt. If the key is absent or `enabled` is false, skip silently.

### Invoked directly
`/design code-connect <ComponentName>` — register or re-sync a single component.
`/design code-connect --all` — re-sync all components in `<paths.components>/`.

---

## Step 1 — Establish Preference (init and first-run only)

**Skip this step if:**
- `autoAccept: true` is in the subagent context, OR
- `design-gen.config.json` already has a `codeConnect` key

Otherwise present this to the user once, before component generation begins:

> "Would you like to enable Figma Code Connect? When enabled, each generated component is registered in Figma's Dev Mode so designers see real usage code when inspecting components.
>
> **Options:**
> - **Yes — enable for this project**
> - **No — skip Code Connect**"

If yes, ask for an optional Storybook base URL:

> "Do you have a Storybook deployment URL? If provided, each variant in Dev Mode will deep-link to its story. (Leave blank to skip.)"

Then ask about parity comments:

> "Should parity scores be posted as Figma comments pinned to each component node after generation?"

Then ask to save:

> "Save these settings to `design-gen.config.json` so future `add-component` and `update-component` runs apply them automatically?"

If saved, write config (see Config Schema). If not saved, apply for this run only.

---

## Step 2 — Check Existing Mappings (idempotent)

Before registering, check whether a mapping already exists:

```ts
mcp__claude_ai_Figma__get_code_connect_map({ nodeId: "<component figma node id>" })
```

- If a mapping exists: this is an **update** run — proceed to overwrite.
- If no mapping exists: this is a **new** registration.

Log `[new]` or `[updated]` per component in the status output.

---

## Step 3 — Get Prop Mapping Suggestions

```ts
mcp__claude_ai_Figma__get_code_connect_suggestions({ nodeId: "<component figma node id>" })
```

Use the returned suggestions to map Figma variant property values to TypeScript prop values. Do not guess mappings — use what the tool returns. If suggestions are empty, build the mapping from the component's props interface directly (string match on variant names).

Example mapping:
```ts
// Figma: variant="Primary" → prop: variant="primary"
// Figma: variant="Destructive" → prop: variant="destructive"
// Figma: size="Large" → prop: size="lg"
```

---

## Step 4 — Build and Register the Mapping

Read `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx` to build examples. For each exported story object:

```ts
{
  title: "<Story export name>",  // e.g. "Primary", "Destructive", "WithIcon"
  code: `<ComponentName ${propsFromStoryArgs} />`,
  // If storybookUrl is set in config:
  storyUrl: `${storybookUrl}/?path=/story/${storyId}`
}
```

Construct the Code Connect map:

```ts
mcp__claude_ai_Figma__add_code_connect_map({
  nodeId: "<component figma node id>",
  codeConnectData: {
    importPath: "@ds/components",
    component: "<ComponentName>",
    props: {
      // Mapped from Step 3 suggestions
      variant: figma.enum("Variant", {
        primary: "primary",
        destructive: "destructive",
        // ...all variants
      }),
      size: figma.enum("Size", {
        sm: "sm",
        md: "md",
        lg: "lg",
      }),
      // boolean props
      disabled: figma.boolean("Disabled"),
      // text props
      label: figma.string("Label"),
    },
    examples: [
      // One example per major story variant, sourced from .stories.tsx above
    ]
  }
})
```

---

## Step 5 — Send All Mappings

After building mappings for all components (during init) or the target component (single run):

```ts
mcp__claude_ai_Figma__send_code_connect_mappings({
  mappings: [ /* all built in Step 4 */ ]
})
```

Batch where possible rather than sending one at a time.

---

## Step 5b — Post-Registration Verification

After `send_code_connect_mappings` returns, call `get_code_connect_map` again to confirm the mapping was received:

```ts
mcp__claude_ai_Figma__get_code_connect_map({ nodeId: "<component figma node id>" })
```

- If the mapping is present and matches → proceed.
- If the result is empty or mismatched → retry `send_code_connect_mappings` once.
- If still failing after one retry → log as `[error]` in the status log. Do not abort remaining components.

---

## Step 6 — Post Parity Comment (if enabled)

If `codeConnect.parityComments` is `true` in config:

1. Fetch existing comments on the node: `mcp__figma-console__figma_get_comments({ nodeId })`
2. Delete any prior parity comment (identify by prefix `[Parity]`): `mcp__figma-console__figma_delete_comment`
3. Post fresh comment pinned to the component node:

```ts
mcp__figma-console__figma_post_comment({
  nodeId: "<component figma node id>",
  message: `[Parity] ${ComponentName}: ${score}/100 — checked ${checkedAt}\n${discrepancies.length} discrepancies`
})
```

Read `score` and `checkedAt` from the current `parityReport` in `<paths.components>/<ComponentName>/<ComponentName>.stories.tsx`.

If `figma_post_comment` is unavailable, skip silently — do not abort the registration.

---

## Step 7 — Status Log

After all registrations complete, print a per-component summary:

```
Code Connect Registration Complete
───────────────────────────────────
✅ Button          [new]     3 variants linked  → storyUrl set
✅ Badge           [updated] 4 variants linked  → storyUrl set
⚠️  Avatar          [updated] 1 variant linked   → no storyUrl (storybookUrl not configured)
❌ Checkbox        [error]   send_code_connect_mappings failed: <msg>
───────────────────────────────────
Registered: 3 | Failed: 1 | Skipped: 0
```

---

## Config Schema

```json
// design-gen.config.json
{
  "codeConnect": {
    "enabled": true,
    "storybookUrl": "https://your-storybook.example.com",
    "parityComments": true
  }
}
```

If `design-gen.config.json` does not exist, create it with only the `codeConnect` key. Do not overwrite other keys.

---

## Error Handling

| Condition | Action |
|---|---|
| `get_code_connect_suggestions` returns empty | Build prop mappings directly from the TSX props interface. Note in log. |
| `add_code_connect_map` fails for one component | Log as `[error]`, continue with remaining components. Report at end. |
| `send_code_connect_mappings` fails | Retry once (Step 5b). If still failing, log all failed components and instruct user to re-run `/design code-connect --all`. |
| `figma_post_comment` unavailable | Skip parity comments silently. Do not abort. |
| No stories file found for a component | Register mapping without examples. Note in log. |
| `storybookUrl` not set but user referenced story links | Omit `storyUrl` from examples. Do not error. |
| Component has no variants | Register a single `Default` example from the component's default props. |
