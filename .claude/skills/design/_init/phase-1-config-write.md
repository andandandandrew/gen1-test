# Init Phase 1 — Config Write

### 1.3 Generate seed doc

After all sections are answered, generate the seed document in memory (do not write to disk yet):

```markdown
# Design System Seed Configuration
Generated: [ISO timestamp]
Figma source: "[fileName]" ([fileKey])

## Detected values (auto-populated)
| Setting | Value | Source |
|---------|-------|--------|
| Figma file | [fileName] | Figma MCP |
| Dark mode | [yes/no] | Figma MCP |
| [Icon set if detected] | [packageName] | [Figma MCP / package.json] |
| React version | [version] | Codebase scan |
| Tailwind version | [version] | Codebase scan |
| Conditional class util | [util] | Codebase scan |
| Export style | [style] | Codebase scan |
| Props naming | [style] | Codebase scan |
| [... any other detected values] | | |

## Your answers
| Setting | Value |
|---------|-------|
| Design system name | [dsName] |
| Package namespace | [packageNamespace] |
| Output directory | [outputDirectory] |
| Repo structure | [repoStructure] |
| Platform targets | [targets array, e.g. "web" or "web, native"] |
| Icon library | [iconPackageName or none] |
| Component library | [componentLibraryBase] |
| Styling approach | [stylingApproach] |
| Token source | [tokenSource] |
| Dark mode strategy | [darkModeStrategy] |
| Directory structure | [directoryStructure] |
| Export namespace | [exportNamespace] |
| Props naming | [propsNaming] |
| Export style | [exportStyle] |
| Code Connect | [yes/no] |

## Defaults applied
| Setting | Default | Note |
|---------|---------|------|
| [Any deferrable values not explicitly asked] | [value] | Editable in design-gen.config.json |

<!-- BASIC MODE ONLY — insert this section between "Your answers" and "Generation plan" when setupMode === "basic" -->
## Defaults applied silently (basic mode)
The following settings were not asked — edit `design-gen.config.json` to change them.

| Setting | Value |
|---------|-------|
| Design system name | [dsName] |
| Package namespace | [packageNamespace] |
| Output directory | [outputDirectory] |
| Repo structure | [repoStructure] |
| React version | [reactVersion] |
| Conditional class util | [conditionalClassUtil] |
| @apply usage | [applyUsage] |
| Token class usage | [tokenClassUsage] |
| Selector nesting | [selectorNesting] |
| Local CSS vars | [localCSSVars] |
| Class naming | [classNaming] |
| @layer organization | [layerOrganization] |
| Token source | [tokenSource] |
| Dark mode strategy | [darkModeStrategy] |
| Token namespace prefix | [tokenNamespacePrefix] |
| Directory structure | [directoryStructure] |
| Export namespace | [exportNamespace] |
| Props naming | [propsNaming] |
| Export style | [exportStyle] |
| Init mode | [initMode] |
| Skip parity | [skipParity] |
| Dry run | [dryRun] |
<!-- END BASIC MODE ONLY -->

## Workflow mode
- Init mode: [validate-first / auto-accept]
- Reference component: [name or "first alphabetically"]
- Parity checks: [enabled / skipped]
- Dry run: [yes / no]

## Generation plan
Based on these settings, the following will be created:
- [ ] Directory scaffold at [outputDirectory]
- [ ] Token pipeline: [n] variable collections → design-tokens.css
- [ ] Typography styles: [n] text styles → web.css
- [ ] Font loading: [font families] → fonts.css
- [ ] Components: to be selected in Phase 5
- [ ] Storybook stories for each component
- [ ] Registry.json
[If dry run: "⚠ DRY RUN — no component files will be written. The above is the generation plan."]
```

### 1.4 Seed doc approval — GATE 1

Print the seed doc.

Then print:

> Review the configuration above. Type **approve** to proceed with these settings.
> Or describe any changes you'd like to make before we begin.

<!-- shared: _shared/approval-gate.md -->

Wait for explicit "approve" before proceeding. If the user requests changes, update the relevant `questionnaireAnswers` fields, regenerate the affected seed doc section, and re-present.

### 1.5 Write config

After approval, write `<outputDirectory>/design-gen.config.json`:

```json
{
  "$schema": "./design-gen.config.schema.json",

  "figma": {
    "fileKey": "[fileKey from detection]",
    "fileUrl": "https://www.figma.com/design/[fileKey]"
  },

  "project": {
    "name": "[dsName]",
    "packageNamespace": "[packageNamespace]",
    "outputDirectory": "[outputDirectory]",
    "repoStructure": "[repoStructure]"
  },

  "platform": {
    "target": "react",
    "targets": [targets array, e.g. ["web"] or ["web", "native"]],
    "reactVersion": "[reactVersion or null]",
    "reactNativeVersion": "[reactNativeVersion or null]",
    "navigation": "[from detection, null if not detected]"
  },

  "styling": {
    "approach": "[stylingApproach]",
    "conditionalClassUtil": "[conditionalClassUtil or null]",
    "applyUsage": [applyUsage],
    "tokenClassUsage": "[tokenClassUsage or token-classes]",
    "selectorNesting": [selectorNesting or null],
    "localCSSVars": [localCSSVars or null],
    "classNaming": "[classNaming or null]",
    "layerOrganization": [layerOrganization or null],
    "nativeApproach": "[from B1.6 answer, default "stylesheet"]"
  },

  "componentLibrary": {
    "base": "[componentLibraryBase]",
    "package": null
  },

  "tokens": {
    "source": "[tokenSource]",
    "darkModeStrategy": "[darkModeStrategy]",
    "additionalModes": [],
    "namespacePrefix": "[tokenNamespacePrefix]"
  },

  "paths": {
    "components": "[outputDirectory]/components",
    "tokensCSS": "[outputDirectory]/tokens/build/css/design-tokens.css",
    "tokensSource": "[outputDirectory]/tokens/source/figma-var-collection.json",
    "tokensBuildScript": "[outputDirectory]/tokens/build-tokens.mjs",
    "parityBadgeImport": "[packageNamespace]/storybook/parityBadge",
    "componentDocsImport": "[packageNamespace]/storybook/ComponentDocs",
    "migrations": "[outputDirectory]/docs/migrations",
    "fontsCSS": "[outputDirectory]/styles/fonts/fonts.css",
    "stylesDir": "[outputDirectory]/styles",
    "effectsTokensCSS": "[outputDirectory]/styles/effects/effects-tokens.css",
    "effectsCSS": "[outputDirectory]/styles/effects/web.css",
    "typographyCSS": "[outputDirectory]/styles/typography/web.css",
    "tokensNative": "[if targets includes native: [outputDirectory]/tokens/build/native/design-tokens.ts, else omit]",
    "tokensNativeTheme": "[if nativeApproach === "uniwind": [outputDirectory]/tokens/build/native/uniwind-theme.ts, else null]"
  },

  "commands": {
    "tokensBuild": "npm run tokens:build",
    "lint": "npm run lint"
  },

  "parity": {
    "passingScore": 90,
    "maxIterations": 3,
    "cssVarLimitationNote": "The parity tool cannot resolve CSS custom properties to hex values. Scores are deflated; document the adjusted estimate and rationale in discrepancies."
  },

  "component": {
    "autoGeneratedHeader": "/* Generated from Figma. */",
    "storiesMinimumCoverage": ["Default", "AllVariants", "Disabled"]
  },

  "registry": {
    "path": "[outputDirectory]/registry.json"
  },

  "fonts": {
    "source": "google",
    "filesDir": "[outputDirectory]/styles/fonts/files",
    "storybookPreviewTs": ".storybook/preview.ts",
    "storybookPreviewHead": ".storybook/preview-head.html"
  },

  "icons": {
    "packageName": "[iconPackageName or empty string]",
    "importPath": "[iconImportPath or empty string]",
    "iconType": "[iconType or ReactNode]",
    "docsUrl": "[iconDocsUrl or empty string]"
  },

  "codeConnect": {
    "enabled": [codeConnectEnabled],
    "storybookUrl": "[codeConnectStorybookUrl or empty string]",
    "parityComments": false
  },

  "namespacing": {
    "directoryStructure": "[directoryStructure]",
    "exportNamespace": "[exportNamespace]"
  },

  "init": {
    "mode": "[initMode]",
    "referenceComponent": [referenceComponent or null],
    "skipParity": [skipParity],
    "dryRun": [dryRun],
    "lastRunAt": "[current ISO timestamp]",
    "seedFile": "[path provided by user in Phase 1.0, or null if skipped]"
  },

  "detection": {
    "figma": {
      "fileName": "[figmaDetection.fileName]",
      "fileKey": "[figmaDetection.fileKey]",
      "lastModified": "[figmaDetection.lastModified]",
      "variableCollections": [figmaDetection.variableCollections],
      "modesDetected": [figmaDetection.modesDetected],
      "darkModeExists": [figmaDetection.darkModeExists],
      "componentSets": [figmaDetection.componentSets],
      "textStyleCount": [figmaDetection.textStyleCount],
      "effectStyleCount": [figmaDetection.effectStyleCount],
      "iconSetDetected": [figmaDetection.iconSetDetected or null]
    },
    "codebase": {
      "outputDirExists": [codetectionDetection.outputDirExists],
      "reactVersion": "[codetectionDetection.reactVersion or null]",
      "tailwindInstalled": [codetectionDetection.tailwindInstalled],
      "tailwindVersion": "[codetectionDetection.tailwindVersion or null]",
      "stylingMethod": "[codetectionDetection.stylingMethod or null]",
      "conditionalClassUtil": "[codetectionDetection.conditionalClassUtil or null]",
      "monorepoConfig": "[codetectionDetection.monorepoConfig or null]",
      "existingDeps": [codetectionDetection.existingDeps],
      "componentLibraryBase": "[codetectionDetection.componentLibraryBase]"
    },
    "detectedAt": "[current ISO timestamp]"
  }
}
```

**New sections are optional and backward-compatible.** Skills written before Phase 3 do not read `project`, `platform`, `styling`, `componentLibrary`, `tokens`, `init`, or `detection`. When future skills read these sections, they MUST use a nullish-coalescing fallback pattern:

```js
// Example fallback pattern — use this in any skill reading new config sections:
const styling = config.styling ?? { approach: 'tailwind-v4', conditionalClassUtil: 'clsx', applyUsage: false, tokenClassUsage: 'token-classes' };
const platform = config.platform ?? { target: 'react', reactVersion: null };
const initConfig = config.init ?? { mode: 'validate-first', skipParity: false, dryRun: false };
```

This ensures POC1 configs (which lack these sections) continue to work without errors.

### 1.6 Write schema

Write `<outputDirectory>/design-gen.config.schema.json` with the following JSON Schema. All new top-level sections are optional (`required` array omits them). Use `additionalProperties: false` on all object definitions.

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "Design System Config",
  "type": "object",
  "additionalProperties": false,
  "required": ["figma", "paths", "commands", "parity", "component", "registry", "fonts", "icons"],
  "properties": {
    "$schema": { "type": "string" },

    "figma": {
      "type": "object", "additionalProperties": false,
      "required": ["fileKey", "fileUrl"],
      "properties": {
        "fileKey": { "type": "string" },
        "fileUrl": { "type": "string" }
      }
    },

    "project": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "name": { "type": "string" },
        "packageNamespace": { "type": "string" },
        "outputDirectory": { "type": "string" },
        "repoStructure": { "type": "string", "enum": ["standalone", "monorepo"] }
      }
    },

    "platform": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "target": { "type": "string", "enum": ["react"], "description": "Deprecated — use targets array instead" },
        "targets": { "type": "array", "items": { "type": "string", "enum": ["web", "native"] }, "default": ["web"] },
        "reactVersion": { "type": ["string", "null"] },
        "reactNativeVersion": { "type": ["string", "null"] },
        "navigation": { "type": ["object", "null"], "properties": { "library": { "type": "string" }, "version": { "type": "string" }, "subPackages": { "type": "array", "items": { "type": "string" } } } }
      }
    },

    "styling": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "approach": { "type": "string", "enum": ["tailwind-v4", "tailwind-v3", "css-modules", "vanilla-css"] },
        "conditionalClassUtil": { "type": ["string", "null"] },
        "applyUsage": { "type": ["boolean", "null"] },
        "tokenClassUsage": { "type": "string", "enum": ["token-classes", "arbitrary-values"] },
        "selectorNesting": { "type": ["boolean", "null"] },
        "localCSSVars": { "type": ["boolean", "null"] },
        "classNaming": { "type": ["string", "null"], "enum": ["flat", "BEM", null] },
        "layerOrganization": { "type": ["boolean", "null"] },
        "nativeApproach": { "type": "string", "enum": ["stylesheet", "uniwind"], "default": "stylesheet" }
      }
    },

    "componentLibrary": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "base": { "type": "string", "enum": ["none", "base-ui", "shadcn-ui", "radix"] },
        "package": { "type": ["string", "null"] }
      }
    },

    "tokens": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "source": { "type": "string", "enum": ["figma-variables", "figma-styles"] },
        "darkModeStrategy": { "type": "string", "enum": ["data-theme", "prefers-color-scheme", "class", "none"] },
        "additionalModes": { "type": "array", "items": { "type": "string" } },
        "namespacePrefix": { "type": "string" }
      }
    },

    "paths": {
      "type": "object", "additionalProperties": false,
      "required": ["components", "tokensCSS", "tokensSource", "tokensBuildScript"],
      "properties": {
        "components":         { "type": "string" },
        "tokensCSS":          { "type": "string" },
        "tokensSource":       { "type": "string" },
        "tokensBuildScript":  { "type": "string" },
        "parityBadgeImport":  { "type": "string" },
        "componentDocsImport":{ "type": "string" },
        "migrations":         { "type": "string" },
        "fontsCSS":           { "type": "string" },
        "stylesDir":          { "type": "string" },
        "effectsTokensCSS":   { "type": "string" },
        "effectsCSS":         { "type": "string" },
        "typographyCSS":      { "type": "string" },
        "tokensNative":       { "type": "string" },
        "tokensNativeTheme":  { "type": ["string", "null"] }
      }
    },

    "commands": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "tokensBuild": { "type": "string" },
        "lint":        { "type": "string" }
      }
    },

    "parity": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "passingScore":       { "type": "number" },
        "maxIterations":      { "type": "number" },
        "cssVarLimitationNote": { "type": "string" }
      }
    },

    "component": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "autoGeneratedHeader":    { "type": "string" },
        "storiesMinimumCoverage": { "type": "array", "items": { "type": "string" } }
      }
    },

    "registry": {
      "type": "object", "additionalProperties": false,
      "required": ["path"],
      "properties": {
        "path": { "type": "string" }
      }
    },

    "fonts": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "source":              { "type": "string", "enum": ["google", "local"] },
        "filesDir":            { "type": "string" },
        "storybookPreviewTs":  { "type": "string" },
        "storybookPreviewHead":{ "type": "string" }
      }
    },

    "icons": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "packageName": { "type": "string" },
        "importPath":  { "type": "string" },
        "iconType":    { "type": "string" },
        "docsUrl":     { "type": "string" }
      }
    },

    "codeConnect": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "enabled":          { "type": "boolean" },
        "storybookUrl":     { "type": "string" },
        "parityComments":   { "type": "boolean" }
      }
    },

    "namespacing": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "directoryStructure": { "type": "string", "enum": ["flat", "grouped"] },
        "exportNamespace":    { "type": "string", "enum": ["flat", "namespaced"] }
      }
    },

    "init": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "mode":               { "type": "string", "enum": ["validate-first", "auto-accept"] },
        "referenceComponent": { "type": ["string", "null"] },
        "skipParity":         { "type": "boolean" },
        "dryRun":             { "type": "boolean" },
        "lastRunAt":          { "type": ["string", "null"] },
        "seedFile":           { "type": ["string", "null"] }
      }
    },

    "detection": {
      "type": "object", "additionalProperties": false,
      "properties": {
        "figma":       { "type": "object" },
        "codebase":    { "type": "object" },
        "detectedAt":  { "type": ["string", "null"] }
      }
    }
  }
}
```

**Icon library installation check:** If `iconPackageName` is set and not present in `package.json` dependencies or devDependencies, print:
> "Icon library `[iconPackageName]` is not installed. Run `npm install [iconPackageName]` before generating components."

Write `design-gen.init-state.json` with:
```json
{
  "phaseComplete": 1,
  "detectionComplete": true,
  "questionnaireComplete": true,
  "seedDocApproved": true,
  "currentQuestion": null,
  "partialAnswers": null,
  "questionnaireAnswers": { /* all answers */ },
  "configPath": "[outputDirectory]/design-gen.config.json",
  "startedAt": "[ISO timestamp]",
  "lastResumedAt": "[ISO timestamp]"
}
```
