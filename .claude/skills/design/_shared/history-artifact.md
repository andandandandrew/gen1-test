# Shared Fragment: History Artifact

Format for archiving a component's pre-upgrade state. Creates a permanent record before destructive changes.

---

## When to Create

Before `upgrade-component` modifies a component, archive its current state. This gives designers and engineers a reference point for what changed and why.

## Format

### Heuristic: File vs Directory

- **3 or fewer source files** → single markdown file: `<migration.historyDir>/<Name>-<date>.md`
- **More than 3 source files** → directory: `<migration.historyDir>/<Name>-<date>/` with `index.md` + original files copied

Date format: `YYYY-MM-DD` (e.g. `Button-2026-03-19.md`).

### Single-File Format

```markdown
# <Name> — Pre-Upgrade Archive

**Archived:** <ISO timestamp>
**Version before:** <parityScore from registry, or "unscored">
**Reason:** <brief description of why upgrade is happening>

## Props Interface

\`\`\`typescript
<full interface definition>
\`\`\`

## Component Source

\`\`\`tsx
<full TSX file contents>
\`\`\`

## Styles

\`\`\`css
<full CSS module or vanilla CSS contents>
\`\`\`

## Token Usage

| Token | Value | Usage |
|-------|-------|-------|
<list all design tokens referenced by the component>

## Changelog

<bullet list of changes that prompted this upgrade — from the user's description or inferred from the diff>
```

### Directory Format

```
<Name>-<date>/
  index.md          # Summary + changelog (same header as single-file)
  <Name>.tsx        # Original component source
  <Name>.module.css # Original styles
  <Name>.stories.tsx # Original stories (if present)
  index.ts          # Original barrel export
```

`index.md` in directory format contains the Summary, Props Interface, Token Usage, and Changelog sections — but references the sibling files instead of inlining them.

## Reading Back

The history artifact is a snapshot, not a restore point. It documents what existed before the upgrade for:
1. Designer review (Gate 1 in upgrade-component)
2. Rollback reference if the upgrade causes issues
3. Changelog documentation
