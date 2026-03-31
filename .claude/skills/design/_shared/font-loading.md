# Shared Fragment: Font Loading Pattern

When writing text styles to Figma via `figma_execute`, fonts must be loaded before setting any font-related properties.

---

## Pattern

```javascript
await figma.loadFontAsync({ family: '<family>', style: '<style>' });
```

## Error Handling

Wrap font loading in a try/catch. Do not fail the entire batch if one font is unavailable:

```javascript
try {
  await figma.loadFontAsync({ family: fontFamily, style: fontStyle });
} catch (e) {
  console.warn(`Font not available: ${fontFamily} ${fontStyle}. Skipping this style.`);
  return { skipped: true, name: styleName, reason: `Font unavailable: ${fontFamily} ${fontStyle}` };
}
```

Use `timeout: 10000` for font loading operations.
