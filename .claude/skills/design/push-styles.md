# Workflow: push-styles

Syncs CSS style classes from code into Figma styles via `figma_execute`. Highest-risk push operation — uses targeted small scripts with read-back verification after each batch.

**Direction:** Code → Figma

## Checklist

Print this checklist at the start and update each item as you complete it:

```
[ ] Step 0 — [SCRIPT] Verify Figma Console MCP + connection
[ ] Step 1 — [SCRIPT] Parse code style files
[ ] Step 2 — [SCRIPT] Fetch existing Figma styles
[ ] Step 3 — [SCRIPT] Compute diff
[ ] Step 4 — [LLM]   GATE: Present changeset
[ ] Step 5 — [SCRIPT] Execute style writes (text styles)
[ ] Step 6 — [SCRIPT] Execute style writes (effect styles)
[ ] Step 7 — [SCRIPT] Read-back verification
[ ] Step 8 — [SCRIPT] Update registry + commit
```

---

## Step 0 — [SCRIPT] Verify Figma Console MCP + Connection

<!-- shared: _shared/figma-preflight.md -->
<!-- skill-command: `/design push-styles` -->

---

## Step 1 — [SCRIPT] Parse Code Style Files

Read and parse:
1. `styles/typography/web.css` — extract class names + CSS property values
2. `styles/effects/effects-tokens.css` — extract CSS custom properties + values
3. `styles/effects/web.css` — extract utility class definitions

For text styles, extract:
- `font-family`, `font-size`, `font-weight`, `line-height`, `letter-spacing`, `text-transform`

For effect styles, extract:
- Shadow values (box-shadow → DROP_SHADOW/INNER_SHADOW)
- Blur values (filter/backdrop-filter → LAYER_BLUR/BACKGROUND_BLUR)

---

## Step 2 — [SCRIPT] Fetch Existing Figma Styles

Use `figma_execute` to get all local styles:

```javascript
const textStyles = await figma.getLocalTextStylesAsync();
const effectStyles = await figma.getLocalEffectStylesAsync();
return {
  text: textStyles.map(s => ({ id: s.id, name: s.name, fontSize: s.fontSize, fontName: s.fontName })),
  effect: effectStyles.map(s => ({ id: s.id, name: s.name, effects: s.effects }))
};
```

---

## Step 3 — [SCRIPT] Compute Diff

Compare code styles against Figma styles:
- **Additions** — code styles with no matching Figma style
- **Updates** — styles where property values differ
- **Deletions** — Figma styles with no matching code style (flagged only)
- **Unchanged**

---

## Step 4 — [LLM] GATE: Present Changeset

<!-- shared: _shared/figma-write-preflight.md -->

```
Push Styles Changeset:

Text Styles:
  + 2 to create    (.heading-xl, .body-xs)
  ~ 1 to update    (.body-md: fontSize 14px → 16px)
  = 12 unchanged

Effect Styles:
  + 1 to create    (shadow-dialog)
  = 4 unchanged

Proceed? (approve / cancel)
```

---

## Step 5 — [SCRIPT] Execute Text Style Writes (Batched)

**Important constraints (from Gate 0 validation):**
- Must load fonts before setting font properties
- Must use async API variants

<!-- shared: _shared/font-loading.md -->

Execute ALL text style creates and updates in a **single** `figma_execute` call. Build a script that loops over the changeset:

```javascript
const results = [];
const changeset = [
  // Array of { action: 'create'|'update', name: '...', properties: {...} }
];

for (const item of changeset) {
  try {
    await figma.loadFontAsync({ family: item.properties.fontFamily, style: item.properties.fontStyle || 'Regular' });

    let style;
    if (item.action === 'create') {
      style = figma.createTextStyle();
      style.name = item.name;
    } else {
      const styles = await figma.getLocalTextStylesAsync();
      style = styles.find(s => s.name === item.name);
      if (!style) { results.push({ name: item.name, error: 'not found' }); continue; }
      await figma.loadFontAsync(style.fontName);
    }

    if (item.properties.fontName) style.fontName = item.properties.fontName;
    if (item.properties.fontSize) style.fontSize = item.properties.fontSize;
    if (item.properties.lineHeight) style.lineHeight = item.properties.lineHeight;
    if (item.properties.letterSpacing) style.letterSpacing = item.properties.letterSpacing;

    results.push({ name: item.name, id: style.id, action: item.action, ok: true });
  } catch (e) {
    results.push({ name: item.name, error: e.message });
  }
}
return results;
```

Use `timeout: 30000` for the batched call (font loading may be slow for many styles).

**Impact:** All text style writes execute in 1 MCP round-trip instead of N.

---

## Step 6 — [SCRIPT] Execute Effect Style Writes (Batched)

Execute ALL effect style creates and updates in a **single** `figma_execute` call:

```javascript
const results = [];
const changeset = [
  // Array of { action: 'create'|'update', name: '...', effects: [...] }
];

for (const item of changeset) {
  try {
    let style;
    if (item.action === 'create') {
      style = figma.createEffectStyle();
      style.name = item.name;
    } else {
      const styles = await figma.getLocalEffectStylesAsync();
      style = styles.find(s => s.name === item.name);
      if (!style) { results.push({ name: item.name, error: 'not found' }); continue; }
    }

    style.effects = item.effects;
    results.push({ name: item.name, id: style.id, action: item.action, ok: true });
  } catch (e) {
    results.push({ name: item.name, error: e.message });
  }
}
return results;
```

**Impact:** All effect style writes execute in 1 MCP round-trip instead of N.

---

## Step 7 — [SCRIPT] Read-Back Verification

After all writes, read back all modified styles and verify:

```javascript
const textStyles = await figma.getLocalTextStylesAsync();
const effectStyles = await figma.getLocalEffectStylesAsync();
// Compare each modified style against expected values
```

Report mismatches. Retry failed writes once.

---

## Step 8 — [SCRIPT] Update Registry + Commit

<!-- shared: _shared/registry-update.md -->

Update `styles` section:
```json
{
  "lastPushedAt": "<ISO timestamp>",
  "syncedBy": "push-styles"
}
```

Commit message: `chore: push styles to Figma (<N> text, <M> effect)`

---

## Error Handling

| Condition | Action |
|---|---|
| Style CSS files not found | Stop: "No style files found" |
| Font not available in Figma | Warn; skip that text style |
| `figma_execute` timeout | Retry with longer timeout (up to 30s) |
| Partial write failure | Report which styles succeeded/failed |
| Read-back mismatch on text style fontSize | Known constraint from Gate 0: TextStyle fontSize may not persist as expected. Document in notes. |
| User cancels | Stop cleanly. No Figma changes made. |
