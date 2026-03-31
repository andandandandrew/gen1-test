# Workflow: init-figma-design-system

Bootstrap a complete Figma-to-React design system in a project that does not yet have one.

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Phase 0 — Figma connection + detection
[ ] Phase 1 — Questionnaire + seed doc + config
[ ] Phase 2 — Scaffold directory tree + tooling
[ ] Phase 3 — Token extraction
[ ] Phase 4 — Typography, styles, and fonts
[ ] Phase 5 — Component selection + generation
[ ] Phase 6 — Documentation
```

---

## Resume Support

Before starting, check for `design-gen.init-state.json` in the project root.

If it exists, read it and resume from the first incomplete phase:
```json
{
  "phaseComplete": 3,
  "detectionComplete": true,
  "questionnaireComplete": true,
  "configWriteComplete": true,
  "seedDocApproved": true,
  "setupMode": "basic",
  "currentQuestion": null,
  "partialAnswers": null,
  "questionnaireAnswers": {
    "dsName": "Acme Design System",
    "packageNamespace": "@ds",
    "outputDirectory": "src/design-system",
    "repoStructure": "standalone",
    "platform": "react",
    "reactVersion": "19.0.0",
    "iconPackageName": "lucide-react",
    "iconImportPath": "lucide-react",
    "iconType": "LucideIcon",
    "iconDocsUrl": "",
    "componentLibraryBase": "[_detection.codebase.componentLibraryBase ?? 'none']",
    "stylingApproach": "tailwind-v4",
    "conditionalClassUtil": "clsx",
    "applyUsage": false,
    "tokenClassUsage": "token-classes",
    "selectorNesting": null,
    "localCSSVars": null,
    "classNaming": null,
    "layerOrganization": null,
    "tokenSource": "figma-variables",
    "darkModeStrategy": "data-theme",
    "tokenNamespacePrefix": "collection-based",
    "directoryStructure": "flat",
    "exportNamespace": "flat",
    "propsNaming": "suffixed",
    "exportStyle": "named-only",
    "initMode": "validate-first",
    "referenceComponent": null,
    "skipParity": false,
    "dryRun": false,
    "codeConnectEnabled": false,
    "codeConnectStorybookUrl": ""
  },
  "configPath": "src/design-system/design-gen.config.json",
  "tokenCount": 147,
  "selectedComponents": ["Button", "TextInput"],
  "componentStatus": { "Button": "approved", "TextInput": "in-progress" },
  "startedAt": "2026-03-12T00:00:00Z",
  "lastResumedAt": "2026-03-12T00:00:00Z"
}
```

**Resume rules:**
- If `phaseComplete >= 1` and `seedDocApproved: true`: skip Phase 0 and Phase 1 entirely, proceed directly to Phase 2 (using saved `configPath` and `questionnaireAnswers`).
- If `detectionComplete: true` AND `questionnaireComplete: false` AND `currentQuestion != null`: skip detection, resume mid-questionnaire at `currentQuestion`, pre-fill already-answered questions from `partialAnswers`, show progress indicator reflecting current position.
- If `detectionComplete: true` but `questionnaireComplete` is false (and `currentQuestion` is null): skip detection (Step 0.2–0.4), re-present questionnaire from the beginning using any `partialAnswers` as defaults.
- If `phaseComplete: 0`: re-run detection summary, proceed to Phase 1 questionnaire.
- If `phaseComplete: 0` with no `detectionComplete`: start from the beginning.
- If `setupMode` is already set (`"basic"` or `"advanced"`): skip Step 1.1 (setup mode selector) and use the saved value.

---

## Context Window Management

After each phase completes and the init state is saved, assess context consumption. If this conversation has been running for 30+ messages, or if tool outputs have been truncated, or if context feels constrained, proactively suggest a handoff:

```
Good checkpoint — Phase [N] complete. You can continue in a fresh conversation and run `/design init` — it will automatically resume from Phase [N+1].
Key decisions so far: [brief summary of platform, styling, component selections if applicable]
```

Phase 3 (token extraction) and Phase 5 (component generation) are the heaviest context consumers. Consider suggesting a handoff after these phases even if context isn't visibly constrained.

---

## Phase 0 — Figma Connection + Detection
Read and follow `.claude/skills/design/_init/phase-0-detection.md`.

---

## Phase 1 — Questionnaire + Seed Doc + Config

Read and follow `.claude/skills/design/_init/phase-1-questionnaire.md`. The questionnaire routes to one of three platform-specific variant files based on the user's platform selection:
- `_init/phase-1-questionnaire-web.md` — web-only targets
- `_init/phase-1-questionnaire-rn.md` — native-only targets
- `_init/phase-1-questionnaire-dual.md` — dual-platform targets

After questionnaire completion, read and follow `.claude/skills/design/_init/phase-1-config-write.md`.

---

## Phase 2 — Scaffold (auto, no gate)
Read and follow `.claude/skills/design/_init/phase-2-scaffold.md`.

---

## Phase 3 — Token Extraction
Read and follow `.claude/skills/design/_init/phase-3-tokens.md`.
Contains Gate 2 — user must confirm token output before proceeding.

---

## Phase 4 — Typography, Styles, and Fonts (auto, no gate)
Read and follow `.claude/skills/design/_init/phase-4-styles.md`.

---

## Phase 5 — Component Selection + Generation
Read and follow `.claude/skills/design/_init/phase-5-components.md`.
Contains Gate 3 (component selection) and Gate 4 (results acceptance).

---

## Phase 6 — Documentation (auto, no gate)
Read and follow `.claude/skills/design/_init/phase-6-docs.md`.
