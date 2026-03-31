<!-- distribution: exclude -->
<!-- This skill is for development iteration only. Do not include when packaging skills for distribution. -->

# Skill: /design development-remove-design-system

Tears down the design system that was bootstrapped by `/design init-figma-design-system`. Intended for development iteration — lets you wipe and re-init from a clean slate.

---

## Step 1 — Keep-config check

Ask the user:

> Keep `design-gen.config.json` (and `design-gen.config.schema.json`) for re-use on the next init run? This preserves your questionnaire answers so you don't have to re-enter them.
>
> Reply **yes** to keep config, **no** for a full clean slate.

- If yes → set `keepConfig = true`; note throughout the manifest that config files will be skipped
- If no → set `keepConfig = false`

---

## Step 2 — Locate config

Look for `design-gen.config.json` in these locations (in order):
1. `src/design-system/design-gen.config.json`
2. `design-gen.config.json` (project root fallback)

Use whichever exists. If neither is found: print "No `design-gen.config.json` found — nothing to remove." and exit.

Note the config location — use it to derive the path for `design-gen.config.schema.json` (same directory).

---

## Step 3 — Build manifest

Collect the following items. For each, check whether the path exists before adding to the list. Mark each as FILE or DIR.

**Config files (skip if `keepConfig = true`):**
- `[configDir]/design-gen.config.json` (FILE) — where `configDir` is the directory found in Step 2
- `[configDir]/design-gen.config.schema.json` (FILE)

**Registry:**
- `[config.registry.path]` — e.g. `src/design-system/design-gen.registry.json` (FILE)

**Token files:**
- `[config.paths.tokensSource]` — e.g. `src/design-system/tokens/source/figma-var-collection.json` (FILE)
- Sibling of tokensSource: `[tokensSourceDir]/figma-aliases.json` (FILE) — derive the dir from `config.paths.tokensSource`
- `[config.paths.tokensCSS]` — e.g. `src/design-system/tokens/build/css/design-tokens.css` (FILE)
- `[config.paths.tokensBuildScript]` — e.g. `src/design-system/tokens/build-tokens.mjs` (FILE)

**Style files:**
- `[config.paths.typographyCSS]` — e.g. `src/design-system/styles/typography/web.css` (FILE)
- `[config.paths.effectsTokensCSS]` — e.g. `src/design-system/styles/effects/effects-tokens.css` (FILE)
- `[config.paths.effectsCSS]` — e.g. `src/design-system/styles/effects/web.css` (FILE)
- `[config.paths.fontsCSS]` — e.g. `src/design-system/styles/fonts/fonts.css` (FILE)
- `[config.fonts.filesDir]` — e.g. `src/design-system/styles/fonts/files` (DIR)

**Migrations / docs:**
- `[config.paths.migrations]` — e.g. `src/design-system/docs/migrations` (DIR, if exists)
- `src/design-system/docs/` (DIR, if exists)

**Init state (project root — not in config):**
- `design-gen.init-state.json` (FILE, if exists)
- `init-component-status.json` (FILE, if exists)
- Any other file matching `init-*.json` at the project root (glob and include all matches)

**Storybook utilities:**
- `[outputDirectory]/storybook/` (DIR, if exists) — e.g. `src/design-system/storybook/`

**Styles index:**
- `[outputDirectory]/styles/index.ts` (FILE, if exists)

**Design system README:**
- `[outputDirectory]/README.md` (FILE, if exists)

**Validation helper:**
- `src/design-system/validate-config.mjs` (FILE, if exists — not in config but created by init)

**Components directory:**
- `[config.paths.components]/` — e.g. `src/design-system/components` (DIR)

**Code Connect (only if `config.codeConnect.enabled === true`):**
- `.figma/code-connect/` (DIR)
- `figma.config.json` (FILE, project root)

**Surgical edits (not deleted — listed separately):**
- `.storybook/preview.ts` — will have DS import lines removed
- `.storybook/preview-head.html` — will have DS font preload `<link>` tags removed
- Entry CSS file (e.g., `src/index.css`) — will have DS `@import` lines removed

**Manual (flagged only — not auto-removed):**
- `package.json` scripts: `tokens:build` and any DS-specific lint scripts

---

## Step 4 — Present manifest + GATE

Print the full manifest with existence-checked items only, grouped by category. Show:
- Count of files to delete
- Count of directories to delete
- Which files will be surgically edited vs deleted

Then print:

> **This will permanently remove [n] files and [n] directories. This action is irreversible.**
>
> Also prints a note about `package.json` scripts that will need to be removed manually.
>
> Type **confirm** to proceed, or anything else to cancel.

<!-- shared: _shared/approval-gate.md -->

Wait for explicit "confirm" before proceeding. Any other input cancels.

---

## Step 5 — Execute removal

Execute in this order:

### 5a — Delete files

For each FILE in the manifest (that exists), delete it. Log each deletion.

### 5b — Delete directories

For each DIR in the manifest (that exists), delete the entire directory recursively. Log each deletion.

### 5c — Surgical edit: `.storybook/preview.ts`

Read the current content of `.storybook/preview.ts`.

Remove the following lines (these are the DS-injected imports):
- Any line matching `import '..*/design-system/styles/fonts/fonts\.css'`
- Any line matching `import '..*/design-system/styles/typography/web\.css'`
- Any line matching `import '..*/design-system/tokens/build/css/design-tokens\.css'`

More generally: remove any `import '...` line whose path contains `/design-system/`. Do not remove imports from other paths (e.g. `../src/index.css`, `./theme-override.css`).

Write the edited content back. If no DS lines were found, note that no edits were needed.

### 5c2 — Surgical edit: entry CSS file

Read the entry CSS file (e.g., `src/index.css`).

Remove the following lines (DS-injected imports):
- Any `@import` line whose path contains `/design-system/`

Do NOT remove:
- `@import "tailwindcss"` or other package imports
- Imports from other paths (e.g., `./design-prototypes/`, `./theme-override.css`)

Write the edited content back. If no DS lines were found, note that no edits were needed.

### 5d — Surgical edit: `.storybook/preview-head.html`

Read the current content of `.storybook/preview-head.html`.

Remove `<link>` tags that reference `fonts.googleapis.com` or `fonts.gstatic.com` (these were injected by DS init for font loading). Leave any other `<link>` tags untouched.

Write the edited content back. If the file is empty or has no DS font links, note that no edits were needed.

### 5e — Remove output directory

**When `keepConfig = false`:**

After all file/dir deletions complete, forcibly remove `[outputDirectory]` entirely (this handles any files not explicitly tracked in the manifest — e.g. files added by future init phases):
```bash
rm -rf [outputDirectory]
```
Log: `Removed [outputDirectory] (force)`

**When `keepConfig = true`:**

Check these parent directories (in order, most-nested first). If a directory is now empty, remove it — stop short of deleting `[outputDirectory]` itself (config files live there):
- `src/design-system/tokens/source/`
- `src/design-system/tokens/build/css/`
- `src/design-system/tokens/build/`
- `src/design-system/tokens/`
- `src/design-system/styles/fonts/`
- `src/design-system/styles/effects/`
- `src/design-system/styles/typography/`
- `src/design-system/styles/`

Use a shell command to check if a directory is empty before removing it: `[ -z "$(ls -A <dir>)" ] && rmdir <dir>`

### 5f — Manual note

Print:

> **Manual cleanup needed:**
> The following `package.json` scripts were added by the design system init. Remove them manually if no longer needed:
> - `"tokens:build"` — runs `build-tokens.mjs`
> - Check `"lint"` — if it references DS-specific paths, update or remove

**Deps cleanup note (diff-driven):**

Read `design-gen.init-state.json` if it exists and check for `_preInitState.deps`.

- **If `_preInitState.deps` exists:** Read the current `package.json` and collect all keys from `dependencies` and `devDependencies` combined. Compute the diff: `(current keys) minus (_preInitState.deps)`. These are packages likely added by init. Print:
  > The following packages were likely added by init — remove with `npm uninstall <pkg>` if no longer needed:
  > `[list each diff package]`
  > (Verify before removing — some may have been added manually after init.)

- **If `_preInitState.deps` is absent:** Print the generic message:
  > Could not determine which packages init added (no pre-init snapshot). Review `package.json` dependencies manually and remove any that were added for the design system (e.g. `clsx`, icon libraries).

**`@ds` alias note (conditional):**

Read `design-gen.init-state.json` if it exists and check for `_preInitState.tsConfigAliasPresent`.

- **If `tsConfigAliasPresent === false`:** The `@ds` path alias in `tsconfig.app.json` was added by init. Remove it manually:
  > Remove the `@ds` path alias from `tsconfig.app.json` `compilerOptions.paths` and the matching `resolve.alias` from `vite.config.ts`.

- **If `tsConfigAliasPresent === true`:** The `@ds` alias existed before init — do NOT remove it. Print:
  > The `@ds` path alias in `tsconfig.app.json` was pre-existing — leave it in place.

- **If the field is absent (no snapshot):** Print:
  > Could not determine if the `@ds` alias was pre-existing (no snapshot in `design-gen.init-state.json`). Check `tsconfig.app.json` manually — only remove the `@ds` alias if init added it.

---

## Step 6 — Verify clean state

Check that these paths no longer exist:
- `design-gen.config.json` (or note "kept" if keepConfig was true)
- `[config.registry.path]`
- `[config.paths.components]/`
- `src/design-system/` (should be gone if all sub-paths were removed)

Print a summary:
```
Design system removed.
  Deleted: [n] files, [n] directories
  Edited:  .storybook/preview.ts, .storybook/preview-head.html
  Skipped: [list any items that didn't exist]

Run /design init-figma-design-system to start fresh.
```

---

## Step 7 — Git commit

Stage all deleted files and the edited Storybook files:
```
git add -A
```

Commit with message:
```
chore: remove design system (development teardown)
```

Print the commit hash when done.
