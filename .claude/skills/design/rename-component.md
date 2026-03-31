# Workflow: rename-component

Renames a component everywhere it appears — files, folder, exports, stories, and registry. No Figma MCP calls required.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 1 — Validate arguments
[ ] Step 2 — Enumerate all affected locations
[ ] Step 3 — STOP: wait for user confirmation
[ ] Step 4 — Rename files and folder
[ ] Step 5 — Update file contents
[ ] Step 6 — Update parityReport in stories
[ ] Step 7 — Update design-gen.registry.json
[ ] Step 8 — Commit + print summary
```

---

## Step 1 — Validate Arguments

- Confirm `<OldName>` and `<NewName>` are provided. If not, stop and print:
  > Usage: `/design rename-component <OldName> <NewName>`
- Confirm `<paths.components>/<OldName>/` exists. If not, stop:
  > Component `<OldName>` not found at `<paths.components>/<OldName>/`. Use `/design diff-components` to see available components.
- Confirm `<paths.components>/<NewName>/` does **not** already exist. If it does, stop:
  > A component named `<NewName>` already exists. Choose a different name or remove it first.

---

## Step 2 — Enumerate All Affected Locations

Before making any changes, scan and print a full list of every location that will be modified.

Scan for files in `<paths.components>/<OldName>/` using Glob. Also grep the codebase for occurrences of `<OldName>` within the component directory only — do not perform a global repo search.

<!-- shared: _shared/file-naming.md -->

Use the file map from the fragment above to determine the complete set of files. Print the plan:

```
rename-component: OldName → NewName

Folder to rename:
  <paths.components>/OldName/  →  <paths.components>/NewName/

Files to rename inside folder:
  OldName.tsx         →  NewName.tsx
  OldName.stories.tsx →  NewName.stories.tsx
  OldName.module.css  →  NewName.module.css   (if present)
  index.ts            →  index.ts             (no rename needed)

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
Native/dual-platform files (if present):
  OldName.native.tsx         →  NewName.native.tsx         (DUAL_PLATFORM only — NATIVE_ONLY uses plain .tsx)
  OldName.types.ts           →  NewName.types.ts           (DUAL_PLATFORM only)
  OldName.native.stories.tsx →  NewName.native.stories.tsx
<!-- /shared-if -->

String replacements in renamed files:
  NewName/NewName.tsx            (N occurrences of "OldName")
  NewName/NewName.stories.tsx    (N occurrences of "OldName")
  NewName/index.ts               (N occurrences of "OldName")

Registry update:
  src/design-system/design-gen.registry.json  (key rename + codePath update)

Proceed? (yes/no)
```

<!-- shared: _shared/approval-gate.md -->

---

## Step 3 — STOP: Wait for User Confirmation

Do not modify any files until the user confirms. If the user declines, stop cleanly and print:
> Rename cancelled. No files were modified.

---

## Step 4 — Rename Files and Folder

1. Create the new directory `<paths.components>/<NewName>/`
2. For each file in `<paths.components>/<OldName>/`:
   - If the filename contains `<OldName>`, copy it to `<paths.components>/<NewName>/<NewName><suffix>` (replacing the `<OldName>` prefix in the filename)
   - If the filename does not contain `<OldName>` (e.g. `index.ts`), copy it unchanged
3. After all files are copied, remove the original `<paths.components>/<OldName>/` directory

---

## Step 5 — Update File Contents

Perform string replacement of `<OldName>` → `<NewName>` within the newly renamed files only:

- `<paths.components>/<NewName>/<NewName>.tsx` — component function name, props interface name, display name, any internal references
- `<paths.components>/<NewName>/<NewName>.stories.tsx` — story `title` field (`Components/OldName` → `Components/NewName`), `meta.component` reference, all identifier names
- `<paths.components>/<NewName>/index.ts` — export statements

<!-- shared-if: PLATFORM_INCLUDES_NATIVE -->
Also replace `<OldName>` → `<NewName>` in these files **if they exist**:
- `<paths.components>/<NewName>/<NewName>.native.tsx` — component function name, props interface, display name (DUAL_PLATFORM only — NATIVE_ONLY uses plain .tsx which is already covered above)
- `<paths.components>/<NewName>/<NewName>.types.ts` — type/interface names, exports (DUAL_PLATFORM only)
- `<paths.components>/<NewName>/<NewName>.native.stories.tsx` — story title, meta.component, identifiers
<!-- /shared-if -->

Do **not** perform a global find-and-replace across the entire repo for the bare string `<OldName>` — scope replacements to these known files only to avoid false positives.

---

## Step 6 — Update `parityReport` in Stories

In `<paths.components>/<NewName>/<NewName>.stories.tsx`, update the `parityReport` const:

- Update `figmaNodeId` if known (keep the existing value — the Figma node has not changed)
- Update the `design` parameter URL to reflect the new story identity if the URL referenced the old name in any text param (the `node-id` query param itself is unchanged)
- Update the story `title` from `'Components/<OldName>'` to `'Components/<NewName>'`

Do **not** export `parityReport` — it must remain a plain `const` (no `export` keyword).

---

## Step 7 — Update `design-gen.registry.json`

Read `<registry.path>`. In the `components` section:

1. Copy the entry from key `<OldName>` to key `<NewName>`
2. In the copied entry, update:
   - `codePath`: replace `<OldName>` with `<NewName>`
   - `figmaComponentName`: leave unchanged (Figma name has not changed)
3. Delete the old `<OldName>` key
4. If the entry has a `children` array, check each child entry in registry — update their `parent` field from `<OldName>` to `<NewName>`
5. Update the top-level `lastUpdated` field to the current ISO timestamp
6. Write the file back

---

## Step 8 — Commit + Print Summary

<!-- shared: _shared/registry-update.md -->

Commit all modified files:
```
<paths.components>/<NewName>/
src/design-system/design-gen.registry.json
```
Commit message: `refactor: rename <OldName> to <NewName>`

Print a final summary:
```
rename-component complete: OldName → NewName
  Renamed:  <paths.components>/OldName/ → <paths.components>/NewName/
  Modified: NewName.tsx, NewName.stories.tsx, index.ts (string replacements)
  Registry: key renamed, codePath updated
```

---

## Error Handling

<!-- shared: _shared/error-table-common.md -->

| Condition | Action |
|---|---|
| `<OldName>` not found | Stop with error. Show available component names from `design-gen.registry.json` `components` section. |
| `<NewName>` already exists | Stop with conflict error. Do not partially apply changes. |
| User declines confirmation | Stop cleanly. No files modified. |
| A file in the component folder has an unexpected name pattern | Copy it unchanged with a note in the summary. |
