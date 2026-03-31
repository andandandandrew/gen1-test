# Workflow: migrate-to-design-system

Codebase-wide orchestrator. Scans, plans, and executes component migration in dependency order with resume support.

**Direction:** Code mutation (multi-component, phased)

## Input

- `[--resume]` — continue from where a previous run left off
- `[--scan-only]` — stop after Phase 0 (just produce scan report)
- `[--dry-run]` — generate plan but don't execute

## Phases

### Phase 0 — Scan

Run `scan-components` (or load the most recent scan report if one exists and is <24h old):

1. Read `<migration.statePath>`. Check `codebaseMigration.lastScanAt`.
2. If recent scan exists and `--resume` flag: load existing report from `codebaseMigration.scanReportPath`
3. Otherwise: invoke `scan-components` (read `.claude/skills/design/scan-components.md` and execute it)
4. Parse the scan report to get the candidate list — now split into **replacement candidates** (Section 1) and **intake candidates** (Section 2)

If `--scan-only`, print report summary and stop.

Update `migration-state.json`:
```json
{
  "codebaseMigration": {
    "phase": 0,
    "lastScanAt": "<ISO>",
    "scanReportPath": "<path>",
    "candidates": [...],
    "approved": false
  }
}
```

### Phase 1 — Curate Candidates

**Gate:** Present the candidate list to the user for curation, bifurcated by type.

Display replacement candidates first, then inline element candidates, then intake candidates:

```
REPLACEMENT CANDIDATES (DS equivalent exists):
  [x] CustomButton → DS Button
      Risk: MEDIUM | 2 breaking props (ghost, size) | 1 consumer
      Action: (a) swap + remove  (b) keep both  (c) skip

  [x] SettingsInput → DS Input
      Risk: MEDIUM | 1 breaking prop (errorMessage→error) | 1 consumer
      Action: (a) swap + remove  (b) keep both  (c) skip

  [x] SettingsSelect → DS Select
      Risk: MEDIUM | 4 mappable props | 1 consumer
      Action: (a) swap + remove  (b) keep both  (c) skip

INLINE ELEMENT CANDIDATES (native elements → DS components):
  High confidence:
    [x] <button> in LoginForm.tsx → DS Button (1 instance)
    [x] <input> in LoginForm.tsx → DS Input (2 instances)
  Medium confidence:
    (none)
  Low confidence:
    [ ] <button> in app.tsx → DS Button (1 instance, in .map())

INTAKE CANDIDATES (no DS equivalent):
  Tier 1:
    [x] StatsCard → extract
  Tier 2:
    (none)
  Tier 3:
    [ ] ChartContainer → skip

Edit the list above. Reply with your selections to proceed.
```

User choices per replacement candidate:
- **(a) swap + remove** — routes to `swap-instances` (default for LOW/MEDIUM risk)
- **(b) keep both** — routes to `relocate-component` (keeps local version, brings into DS as separate component)
- **(c) skip** — exclude from migration

The user can also:
- Include/exclude candidates
- Change the action type
- Reorder priorities
- Add components not in the scan

### Phase 2 — Generate Ordered Plan

`[LLM]` From the curated list, generate a dependency-aware execution order:

**Replacement candidates execute FIRST** — they're simpler (swap + remove) and reduce the local component count before intake begins. Within replacements, order by risk: LOW first, then MEDIUM, then HIGH.

**Inline element swaps execute SECOND** — after replacements but before intake. They swap native `<button>`, `<input>`, `<select>` elements to DS components. Order by confidence: high first, then medium, then low. These use the element-to-component mode of `swap-instances` (source format: `<tag> in <file>`).

Then intake candidates ordered by tier and dependency:

1. For each selected candidate, check if it imports other candidates
2. Sort: dependencies first (if A uses B, migrate B before A)
3. Within the same dependency level, order by tier (Tier 1 first)

Present the ordered plan:

```
Migration Plan
==============

REPLACEMENTS:
  Step 1: CustomButton → DS Button (swap + remove, MEDIUM risk)
  Step 2: SettingsInput → DS Input (swap + remove, MEDIUM risk)
  Step 3: SettingsSelect → DS Select (swap + remove, MEDIUM risk)

INLINE ELEMENT SWAPS:
  Step 4: <button> in LoginForm.tsx → DS Button (element swap, high confidence)
  Step 5: <input> in LoginForm.tsx → DS Input (element swap, high confidence)

INTAKE:
  Step 6: StatsCard (extract) — no dependencies
  ...

Total: <n> components
Actions: <n> swap+remove, <n> relocate, <n> extract
```

### Phase 3 — Approve Plan

**Gate:** User approves the ordered plan.

<!-- shared: _shared/approval-gate.md -->

If `--dry-run`, print the plan and stop.

Update state:
```json
{
  "codebaseMigration": {
    "phase": 3,
    "approved": true,
    "plan": [
      { "order": 1, "name": "CustomButton", "action": "swap", "target": "Button", "risk": "MEDIUM", "status": "pending" },
      { "order": 2, "name": "SettingsInput", "action": "swap", "target": "Input", "risk": "MEDIUM", "status": "pending" },
      { "order": 3, "name": "StatsCard", "action": "extract", "status": "pending" },
      ...
    ]
  }
}
```

### Phase 4 — Execute Per-Component

Execute each component migration sequentially, following the init Phase 5 pattern:

```
for each component in plan (ordered):
  1. Update state: component status → "in-progress"
  2. Spawn Agent with appropriate /design command:
     - swap          → "/design swap-instances <Old> with <New>"
     - element-swap  → "/design swap-instances <tag> in <file> with <DSComponent>" (element-to-component mode)
     - relocate      → "/design relocate-component <path>"
     - extract       → "/design extract-component <selector> from <path>"
     - upgrade       → "/design upgrade-component <Name>"
  3. Wait for agent to complete
  4. Update state: component status → "completed" or "failed"
  5. If failed: log error, continue to next component
```

**Resume support:** On `--resume`, read `codebaseMigration.plan` from state. Skip components with `status: "completed"`. Resume from the first `"pending"` or `"failed"` component.

After each component, print progress:
```
[1/5] CustomButton → DS Button swapped ✓ (source removed)
[2/5] SettingsInput → DS Input swapped ✓ (source removed)
[3/5] SettingsSelect → DS Select swapped ✓ (TODOs remain, source kept)
[4/5] StatsCard extracting...
```

### Phase 5 — Reconcile

After all components are processed:

1. Run `migrate-component reconcile` to check for outstanding TODOs
2. Optionally run `audit-conformance --all` on migrated components:
   ```
   Run conformance audit on migrated components? (y/n)
   ```
3. Print final summary:
   ```
   Migration Complete
   ==================
   Components migrated: <n>/<total>
   Failed: <n>
   Sources removed: <n>
   Outstanding TODOs: <n>

   Audit scores:
     CustomButton → Button: swapped + removed
     StatsCard: <n>/100
     ...
   ```

### Phase 6 — Final Approval

**Gate:** User approves the complete migration.

<!-- shared: _shared/approval-gate.md -->

Present:
- Full diff summary across all migrated components
- Registry changes
- TODO count
- Sources removed vs. kept
- Next steps (resolve TODOs, run full test suite, push to Figma if needed)

Update state:
```json
{
  "codebaseMigration": {
    "phase": 6,
    "completedAt": "<ISO>",
    "results": {
      "completed": <n>,
      "failed": <n>,
      "todos": <n>,
      "sourcesRemoved": <n>
    }
  }
}
```
