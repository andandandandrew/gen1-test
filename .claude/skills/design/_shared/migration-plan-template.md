# Shared Fragment: Migration Plan Template

Standard sections for all migration plan documents. Every migration skill that generates a plan MUST include these sections.

---

## Plan Document Structure

Generate a markdown document with these sections in order:

### 1. Summary

- **Migration type:** (relocate | extract | upgrade | swap)
- **Source:** file path(s) or component name
- **Target:** DS component name and target path
- **Estimated complexity:** (low | medium | high)
- Brief 1-2 sentence description of what will happen

### 2. Prop Mapping

Table with columns: | Source Prop | Target Prop | Transform | Notes |

Transform values:
- `identical` — same name and type, no change needed
- `renamed` — name changed, type compatible (e.g. `errorMessage` → `error`)
- `type-changed` — same concept, different type signature
- `removed` — source prop has no target equivalent
- `added` — target requires a prop not present in source
- `split` — one source prop maps to multiple target props
- `merged` — multiple source props collapse into one target prop

### 3. Token Candidates

List hardcoded values in the source that should be replaced with design token references:

| Hardcoded Value | Suggested Token | Location (file:line) |
|----------------|----------------|---------------------|

Reference `design-tokens.css` for available tokens. Match by value (hex color, spacing value) not by name.

### 4. Breaking Changes

Enumerate any changes that will break existing consumers:
- API changes (prop removals, type changes)
- Behavioral changes (event handler signatures, default values)
- Import path changes
- CSS class name changes

If no breaking changes: state "None — this migration is backward-compatible."

### 5. Ambiguous Cases

Items requiring human judgment. Each entry:
- **File:** path
- **Line:** number
- **Issue:** description of what's ambiguous
- **Options:** 2-3 possible resolutions

These will become TODO comments if the user approves automatic migration.

### 6. Files Affected

Two groups:

**Files to create/modify in design system:**
- Component TSX, CSS module, barrel export, story file, registry entry

**Consumer files to update:**
- List every file that imports or references the source, with the specific change needed

---

## Usage

The calling workflow populates these sections from its analysis. Sections with no entries should say "None" rather than being omitted — the reviewer needs to see that the section was considered.
