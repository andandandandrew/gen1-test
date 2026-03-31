# Init Phase 6 — Documentation

**Dry-run check:** If `questionnaireAnswers.dryRun` is true (or `design-gen.init-state.json` has `dryRunCompleted: true`), skip Phase 6 entirely and proceed to Final Summary.

Generate the following docs in `<root>/docs/`:

### `architecture.md`
- Repo structure overview
- Token pipeline: Figma variables → `figma-var-collection.json` → `npm run tokens:build` → `design-tokens.css` → Tailwind utilities
- Parity tracking workflow
- Component authoring conventions

### `tokens.md`
- Table of all variable collections (name, modes, variable count, examples)
- How to update: re-export from Figma, run `<commands.tokensBuild>`

### `components.md`
- Component table with parity scores from `<registry.path>`
- Links to Figma nodes

### `theming.md`
- How light/dark theming works with `data-theme="dark"`
- How to extend themes

### Root `README.md`

Generate a root `README.md` for the design system:
- Quick start
- Token pipeline ASCII diagram
- Links to all docs
- Parity score summary

Write `design-gen.init-state.json` with `phaseComplete: 6`.

---

## Final Summary

Print:
- Total files created
- Token count
- Components generated with scores
- Any deferred/human-intervention items
- Next steps: "Run `npm run storybook` to preview. Use `/design add-component <Name>` to add more components."

**Do not auto-commit.** Present the full changeset and wait for user approval before committing.
